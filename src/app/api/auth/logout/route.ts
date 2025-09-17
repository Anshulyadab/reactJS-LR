import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { tryRoute } from '@/lib/tryRoute';

export const POST = tryRoute(async function(req: NextRequest) {
  try {
    // Try to get refresh token from Authorization header first
    const authHeader = req.headers.get('Authorization');
    let refreshToken = null;
    
    if (authHeader?.startsWith('Bearer ')) {
      refreshToken = authHeader.split(' ')[1];
    } else {
      // Fallback to cookie if Authorization header is not present
      const raw = req.headers.get('cookie') || "";
      const fallback = raw.split(";").map(s=>s.trim()).find(s=>s.startsWith("refreshToken="));
      refreshToken = req.cookies.get('refreshToken')?.value || (fallback ? fallback.split("=")[1] : null);
    }
    
    if (!refreshToken) {
      return NextResponse.json(
        { error: 'No refresh token provided' },
        { status: 401 }
      );
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken }
    });

    if (storedToken) {
      await prisma.refreshToken.delete({
        where: { id: storedToken.id }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
});
