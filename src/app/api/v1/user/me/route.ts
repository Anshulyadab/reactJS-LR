import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, AuthRequest } from '@/middleware/auth';
import { tryRoute } from '@/lib/tryRoute';

export const GET = tryRoute(async function(req: NextRequest) {
  const authReq = req as AuthRequest;
  const authError = await authenticate(authReq);
  if (authError) return authError;

  try {
    console.log('🔍 ME DEBUG: User ID from auth:', authReq.user!.id);
    console.log('🔍 ME DEBUG: User object from auth:', authReq.user);
    
    const user = await prisma.user.findUnique({
      where: { id: authReq.user!.id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    console.log('🔍 ME DEBUG: User found:', user);

    return new Response(JSON.stringify(user), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('🔍 ME DEBUG: Error occurred:', error);
    return new Response(JSON.stringify({ error: 'Internal Server Error', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});
