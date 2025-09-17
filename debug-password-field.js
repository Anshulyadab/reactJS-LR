import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function debugPasswordField() {
  try {
    console.log('=== PASSWORD FIELD DEBUG ===');
    
    // Get the user with all fields
    const user = await prisma.user.findUnique({
      where: { email: 'fixuser@test.com' }
    });
    
    if (!user) {
      console.log('User not found');
      return;
    }
    
    console.log('User object keys:', Object.keys(user));
    console.log('User password field:', user.password);
    console.log('User password type:', typeof user.password);
    console.log('User password length:', user.password?.length);
    
    // Test password comparison with the actual field
    const testPassword = 'testpassword123';
    const passwordMatch = await bcrypt.compare(testPassword, user.password);
    console.log('Password comparison result:', passwordMatch);
    
    // Check if there's a passwordHash field (in case of field name mismatch)
    console.log('User passwordHash field (if exists):', user.passwordHash);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugPasswordField();