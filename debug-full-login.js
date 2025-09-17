import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const prisma = new PrismaClient();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  twoFactorToken: z.string().optional(),
  backupCode: z.string().optional()
});

async function debugFullLogin() {
  try {
    console.log('=== FULL LOGIN DEBUG ===\n');

    // Step 1: Parse request body
    const body = {
      email: "fixuser@test.com",
      password: "Strong@1234"
    };
    
    console.log('1. Request Body:', body);
    
    const { email, password, twoFactorToken, backupCode } = loginSchema.parse(body);
    console.log('✅ Request validation passed');
    console.log('   Email:', email);
    console.log('   Password:', password);
    console.log('   Password length:', password.length);

    // Step 2: Find user
    console.log('\n2. Finding user...');
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        backupCodes: {
          where: { used: false }
        }
      }
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('✅ User found');
    console.log('   ID:', user.id);
    console.log('   Username:', user.username);
    console.log('   Email:', user.email);
    console.log('   Role:', user.role);
    console.log('   2FA Enabled:', user.isTwoFAEnabled);
    console.log('   Password Hash:', user.password);

    // Step 3: Password comparison
    console.log('\n3. Password comparison...');
    console.log('   Input password:', password);
    console.log('   Stored hash:', user.password);
    
    const passwordMatch = await bcrypt.compare(password, user.password);
    console.log('   bcrypt.compare result:', passwordMatch);

    if (!passwordMatch) {
      console.log('❌ Password does not match - LOGIN FAILED');
      return;
    }

    console.log('✅ Password matches');

    // Step 4: Check 2FA
    console.log('\n4. Checking 2FA...');
    if (user.isTwoFAEnabled) {
      console.log('   2FA is enabled');
      console.log('   2FA Token provided:', !!twoFactorToken);
      console.log('   Backup Code provided:', !!backupCode);
      
      if (!twoFactorToken && !backupCode) {
        console.log('❌ 2FA required but no token/backup code provided');
        return;
      }
    } else {
      console.log('   2FA is disabled - proceeding');
    }

    console.log('\n✅ LOGIN SHOULD SUCCEED');

  } catch (error) {
    console.error('❌ Error during login debug:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugFullLogin();