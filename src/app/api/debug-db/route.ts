import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    console.log('=== NEXT.JS DATABASE DEBUG ===');
    console.log('DATABASE_URL:', process.env.DATABASE_URL);
    console.log('NODE_ENV:', process.env.NODE_ENV);
    console.log('Current working directory:', process.cwd());
    
    const userCount = await prisma.user.count();
    console.log('Total users in Next.js database:', userCount);
    
    if (userCount > 0) {
      const users = await prisma.user.findMany({
        select: { id: true, email: true, createdAt: true }
      });
      console.log('Users found in Next.js database:');
      users.forEach(user => {
        console.log(`  - ID: ${user.id}, Email: ${user.email}, Created: ${user.createdAt}`);
      });
    }
    
    return NextResponse.json({
      databaseUrl: process.env.DATABASE_URL,
      nodeEnv: process.env.NODE_ENV,
      cwd: process.cwd(),
      userCount,
      users: userCount > 0 ? await prisma.user.findMany({
        select: { id: true, email: true, createdAt: true }
      }) : []
    });
    
  } catch (error) {
    console.error('Database debug error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}