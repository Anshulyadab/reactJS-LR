import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  twoFactorToken: z.string().optional(),
  backupCode: z.string().optional()
});

// Test the exact request body that we're sending
const testBody = {
  email: "fixuser@test.com",
  password: "Strong@1234"
};

console.log('Testing request body validation:');
console.log('Input body:', testBody);

try {
  const parsed = loginSchema.parse(testBody);
  console.log('✅ Validation passed');
  console.log('Parsed data:', parsed);
  console.log('Email:', parsed.email);
  console.log('Password:', parsed.password);
  console.log('Password length:', parsed.password.length);
} catch (error) {
  console.log('❌ Validation failed:', error.message);
}