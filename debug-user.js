import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function debugUser() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'fixuser@test.com' }
    });

    if (!user) {
      console.log('User not found');
      return;
    }

    console.log('User found:', {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      passwordHash: user.password.substring(0, 20) + '...',
      createdAt: user.createdAt
    });

    // Test password comparison
    const testPassword = 'Strong@1234';
    const isMatch = await bcrypt.compare(testPassword, user.password);
    console.log('Password match test:', isMatch);

    // Test with different password
    const wrongPassword = 'password123';
    const wrongMatch = await bcrypt.compare(wrongPassword, user.password);
    console.log('Wrong password test:', wrongMatch);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugUser();