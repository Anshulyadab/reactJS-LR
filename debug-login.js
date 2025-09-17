import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function debugLogin() {
  try {
    const email = 'fixuser@test.com';
    const password = 'Strong@1234';

    console.log('Testing login for:', email);
    console.log('Password:', password);

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('✅ User found:', {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      passwordHash: user.password,
      createdAt: user.createdAt
    });

    // Test password comparison with exact same logic as login route
    console.log('\n--- Password Comparison Test ---');
    console.log('Input password:', password);
    console.log('Stored hash:', user.password);
    
    const passwordMatch = await bcrypt.compare(password, user.password);
    console.log('bcrypt.compare result:', passwordMatch);

    if (passwordMatch) {
      console.log('✅ Password matches - login should succeed');
    } else {
      console.log('❌ Password does not match - login will fail');
      
      // Additional debugging
      console.log('\n--- Additional Debug Info ---');
      console.log('Password length:', password.length);
      console.log('Hash length:', user.password.length);
      console.log('Hash starts with $2a$:', user.password.startsWith('$2a$'));
      console.log('Hash starts with $2b$:', user.password.startsWith('$2b$'));
      
      // Test with manual hash generation
      const newHash = await bcrypt.hash(password, 10);
      console.log('New hash for same password:', newHash);
      const newHashMatch = await bcrypt.compare(password, newHash);
      console.log('New hash comparison:', newHashMatch);
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugLogin();