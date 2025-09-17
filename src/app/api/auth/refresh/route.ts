import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { generateCSRFToken } from '@/lib/security';
import { sendRefreshCookie } from '@/lib/http';
import { recordRefresh, measureRefreshTime } from '@/lib/metrics';
import { tryRoute } from '@/lib/tryRoute';

export const POST = tryRoute(async function(req: NextRequest) {
  const endTimer = measureRefreshTime();
  
  try {
    // Get refresh token from cookie instead of Authorization header
    // Add fallback for cases where req.cookies isn't populated (tests, custom server)
    const raw = req.headers.get('cookie') || "";
    const fallback = raw.split(";").map(s=>s.trim()).find(s=>s.startsWith("refreshToken="));
    const refreshToken = req.cookies.get('refreshToken')?.value || (fallback ? fallback.split("=")[1] : null);
    
    if (!refreshToken) {
      recordRefresh(false);
      endTimer();
      return NextResponse.json(
        { error: 'No refresh token provided' },
        { status: 401 }
      );
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true }
    });

    if (!storedToken) {
      return NextResponse.json(
        { error: 'Invalid refresh token' },
        { status: 401 }
      );
    }

    let payload;
    try {
      payload = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET!) as jwt.JwtPayload;
    } catch (error) {
      await prisma.refreshToken.delete({
        where: { id: storedToken.id }
      });
      return NextResponse.json(
        { error: 'Invalid refresh token' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.id }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 401 }
      );
    }

    const accessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' }
    );

    const newRefreshToken = jwt.sign(
      { id: user.id },
      process.env.REFRESH_SECRET!,
      { expiresIn: '7d' }
    );

    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { token: newRefreshToken }
    });

    // Generate CSRF token
    const csrfToken = generateCSRFToken();

    // Record successful refresh
    recordRefresh(true);
    endTimer();

    const response = NextResponse.json({
      accessToken,
      csrfToken
    });
    
    sendRefreshCookie(response, newRefreshToken);
    
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
});
