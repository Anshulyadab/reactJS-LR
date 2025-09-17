import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import speakeasy from 'speakeasy';
import { v4 as uuidv4 } from 'uuid';
import { withLoginSecurity, secureCookieOptions, generateCSRFToken, getClientIP, handleCORS } from '@/lib/security';
import { recordLogin, recordSession, measureLoginTime } from '@/lib/metrics';
import { logAuthEvent } from '@/lib/logger';
import { trackFailedLogin, trackSuspiciousLogin } from '@/lib/alerts';
import { sendRefreshCookie } from '@/lib/http';
import { tryRoute } from '@/lib/tryRoute';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  twoFactorToken: z.string().optional(),
  backupCode: z.string().optional()
});

// Handle CORS preflight requests
export async function OPTIONS(req: NextRequest) {
  const corsResponse = handleCORS(req);
  return corsResponse || new NextResponse(null, { status: 200 });
}

export const POST = tryRoute(async function(req: NextRequest) {
  return withLoginSecurity(async () => {
    const endTimer = measureLoginTime();
    const requestId = req.headers.get('X-Request-ID') || 'unknown';
    const clientIP = getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';
    
    try {
    console.log('🔍 LOGIN DEBUG: Starting login process');
    const body = await req.json();
    console.log('🔍 LOGIN DEBUG: Request body parsed:', { email: body.email, passwordLength: body.password?.length });
    
    const { email, password, twoFactorToken, backupCode } = loginSchema.parse(body);
    console.log('🔍 LOGIN DEBUG: Schema validation passed');

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        backupCodes: {
          where: { used: false }
        }
      }
    });

    if (!user) {
      console.log('🔍 LOGIN DEBUG: User not found for email:', email);
      logAuthEvent(requestId, 'LOGIN_FAILED', {
        email,
        ipAddress: clientIP,
        userAgent,
        success: false,
        error: 'Invalid credentials'
      });
      await trackFailedLogin(clientIP, email, requestId);
      recordLogin(false);
      endTimer();
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    console.log('🔍 LOGIN DEBUG: User found:', { id: user.id, email: user.email, isTwoFAEnabled: user.isTwoFAEnabled });
    console.log('🔍 LOGIN DEBUG: Comparing passwords...');
    
    const passwordMatch = await bcrypt.compare(password, user.password);
    console.log('🔍 LOGIN DEBUG: Password match result:', passwordMatch);
    
    if (!passwordMatch) {
      logAuthEvent(requestId, 'LOGIN_FAILED', {
        userId: user.id,
        email: user.email,
        ipAddress: clientIP,
        userAgent,
        success: false,
        error: 'Invalid password'
      });
      await trackFailedLogin(clientIP, user.email, requestId);
      recordLogin(false);
      endTimer();
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Check if 2FA is enabled
    if (user.isTwoFAEnabled) {
      let twoFactorValid = false;

      if (twoFactorToken && user.twoFactorSecret) {
        // Verify OTP token
        twoFactorValid = speakeasy.totp.verify({
          secret: user.twoFactorSecret,
          encoding: 'base32',
          token: twoFactorToken,
          window: 2
        });
      } else if (backupCode) {
        // Verify backup code - hardened implementation
        const bcryptModule = (await import("bcrypt")).default;
        const codes = await prisma.backupCode.findMany({
          where: { userId: user.id, used: false },
        });
        for (const c of codes) {
          if (await bcryptModule.compare(backupCode, c.codeHash)) {
            twoFactorValid = true;
            await prisma.backupCode.update({ where: { id: c.id }, data: { used: true } });
            break;
          }
        }
      }

      if (!twoFactorValid) {
        logAuthEvent(requestId, 'LOGIN_2FA_FAILED', {
          userId: user.id,
          email: user.email,
          ipAddress: clientIP,
          userAgent,
          success: false,
          error: '2FA token invalid'
        });
        recordLogin(false, user.isTwoFAEnabled ? '2fa' : 'password');
        endTimer();
        return NextResponse.json(
          { error: '2FA token required or invalid' },
          { status: 401 }
        );
      }
    }

    // Generate JTI for session tracking
    const jti = uuidv4();

    const accessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role, jti },
      process.env.ACCESS_SECRET!,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id, jti },
      process.env.REFRESH_SECRET!,
      { expiresIn: '7d' }
    );

    // Create session record
    await prisma.session.create({
      data: {
        jti,
        userId: user.id,
        userAgent: req.headers.get('user-agent') || 'unknown',
        ip: (req.headers.get('x-forwarded-for')?.split(',')[0].trim()) ||
                  req.headers.get('x-real-ip') || 
                  'unknown'
      }
    });

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id
      }
    });

    // Create audit log for successful login
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: user.isTwoFAEnabled ? 'LOGIN_2FA_SUCCESS' : 'LOGIN_SUCCESS',
        metadata: JSON.stringify({
          details: user.isTwoFAEnabled ? 
            (twoFactorToken ? 'Login with 2FA token' : 'Login with backup code') : 
            'Standard login',
          ipAddress: clientIP,
          userAgent: req.headers.get('user-agent') || 'unknown'
        })
      }
    });

    // Generate CSRF token
    const csrfToken = generateCSRFToken();

    // Record successful login metrics
    const loginMethod = user.isTwoFAEnabled ? 
      (twoFactorToken ? '2fa' : 'backup') : 'password';
    
    // Log successful authentication
    logAuthEvent(requestId, user.isTwoFAEnabled ? 'LOGIN_2FA_SUCCESS' : 'LOGIN_SUCCESS', {
      userId: user.id,
      email: user.email,
      ipAddress: clientIP,
      userAgent,
      success: true,
      duration: endTimer()
    });
    
    // Track suspicious login patterns
    await trackSuspiciousLogin(user.id, clientIP, userAgent, undefined, requestId);
    
    recordLogin(true, loginMethod as any);
    recordSession(user.role);

    // Create response with cookie header included
    const cookieParts = [
      `refreshToken=${refreshToken}`,
      "HttpOnly",
      "SameSite=Strict",
      "Path=/",
      `Max-Age=${7 * 24 * 60 * 60}`
    ];
    
    // Only add Secure in production/https environments
    if (process.env.NODE_ENV !== "development") {
      cookieParts.push("Secure");
    }
    
    const cookieValue = cookieParts.join("; ");
    
    const response = NextResponse.json({
      accessToken,
      csrfToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.isTwoFAEnabled
      }
    }, {
      headers: {
        'Set-Cookie': cookieValue
      }
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    console.error('Error stack:', error.stack);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
  })(req);
});
