import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

async function checkDatabasePath() {
  try {
    console.log('=== DATABASE PATH CHECK ===\n');
    
    // Check environment variables
    console.log('Environment variables:');
    console.log('DATABASE_URL:', process.env.DATABASE_URL);
    console.log('NODE_ENV:', process.env.NODE_ENV);
    
    // Check current working directory
    console.log('\nCurrent working directory:', process.cwd());
    
    // Check if database files exist
    const dbPaths = [
      './prisma/dev.db',
      './prisma/prisma/dev.db',
      'prisma/dev.db',
      'prisma/prisma/dev.db'
    ];
    
    console.log('\nDatabase file existence check:');
    for (const dbPath of dbPaths) {
      const exists = fs.existsSync(dbPath);
      const fullPath = path.resolve(dbPath);
      console.log(`${dbPath}: ${exists ? '✅ EXISTS' : '❌ NOT FOUND'} (${fullPath})`);
      
      if (exists) {
        const stats = fs.statSync(dbPath);
        console.log(`  Size: ${stats.size} bytes, Modified: ${stats.mtime}`);
      }
    }
    
    // Try to query the database to see which one is being used
    console.log('\nTesting database connection...');
    const userCount = await prisma.user.count();
    console.log('Total users in database:', userCount);
    
    if (userCount > 0) {
      const users = await prisma.user.findMany({
        select: { id: true, email: true, createdAt: true }
      });
      console.log('Users found:');
      users.forEach(user => {
        console.log(`  - ID: ${user.id}, Email: ${user.email}, Created: ${user.createdAt}`);
      });
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabasePath();