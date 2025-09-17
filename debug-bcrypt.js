import bcrypt from 'bcryptjs';

async function debugBcrypt() {
  console.log('=== BCRYPT DEBUG ===');
  
  const storedHash = '$2a$10$Nlg5eDM8RiUL1w8UWWqgZ.q5nAGSZHzX9MhlOGNXDyFyB1Ic0v84e';
  const testPasswords = [
    'testpassword123',
    'TestPassword123',
    'testPassword123',
    'TESTPASSWORD123',
    'testpassword',
    '123testpassword',
    'password123'
  ];
  
  console.log('Stored hash:', storedHash);
  console.log('Hash length:', storedHash.length);
  
  for (const password of testPasswords) {
    try {
      const result = await bcrypt.compare(password, storedHash);
      console.log(`Password "${password}": ${result}`);
    } catch (error) {
      console.log(`Password "${password}": ERROR - ${error.message}`);
    }
  }
  
  // Test creating a new hash with the expected password
  console.log('\n=== CREATING NEW HASH ===');
  const newHash = await bcrypt.hash('testpassword123', 10);
  console.log('New hash:', newHash);
  const newHashTest = await bcrypt.compare('testpassword123', newHash);
  console.log('New hash test:', newHashTest);
}

debugBcrypt();