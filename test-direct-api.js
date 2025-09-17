// Direct API testing with better error handling
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testDatabaseDirectly() {
  console.log('=== Testing Database Directly ===');
  
  try {
    await prisma.$connect();
    console.log('✅ Database connected successfully');
    
    // Test basic operations
    const userCount = await prisma.user.count();
    console.log(`📊 Current users in database: ${userCount}`);
    
    // Test creating a user directly in database
    const testUser = await prisma.user.create({
      data: {
        username: `directtest${Date.now()}`,
        password: 'hashedpassword123'
      }
    });
    console.log(`✅ Created test user with ID: ${testUser.id}`);
    
    // Clean up
    await prisma.user.delete({
      where: { id: testUser.id }
    });
    console.log('✅ Cleaned up test user');
    
    await prisma.$disconnect();
    return true;
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
    return false;
  }
}

async function testHealthEndpoint() {
  console.log('\n=== Testing Health Endpoint ===');
  
  try {
    const response = await fetch('http://localhost:3000/api/health');
    const text = await response.text();
    
    console.log(`Status: ${response.status}`);
    console.log(`Response: ${text.substring(0, 200)}${text.length > 200 ? '...' : ''}`);
    
    return response.status === 200;
  } catch (error) {
    console.error('❌ Health endpoint failed:', error.message);
    return false;
  }
}

async function testSignupEndpoint() {
  console.log('\n=== Testing Signup Endpoint ===');
  
  try {
    const signupData = {
      username: `apitest${Date.now()}`,
      email: `apitest${Date.now()}@example.com`,
      password: 'TestPassword123!'
    };
    
    console.log('Sending signup request with data:', signupData);
    
    const response = await fetch('http://localhost:3000/api/auth/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(signupData)
    });
    
    const text = await response.text();
    console.log(`Status: ${response.status}`);
    console.log(`Response: ${text.substring(0, 500)}${text.length > 500 ? '...' : ''}`);
    
    // Try to parse as JSON
    try {
      const json = JSON.parse(text);
      console.log('Parsed JSON:', json);
    } catch {
      console.log('Response is not valid JSON');
    }
    
    return response.status === 201 || response.status === 200;
  } catch (error) {
    console.error('❌ Signup endpoint failed:', error.message);
    return false;
  }
}

async function runDirectTests() {
  console.log('🚀 Starting Direct API Tests');
  console.log('='.repeat(60));
  
  const results = {
    database: await testDatabaseDirectly(),
    health: await testHealthEndpoint(),
    signup: await testSignupEndpoint()
  };
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST RESULTS');
  console.log('='.repeat(60));
  
  Object.entries(results).forEach(([test, passed]) => {
    console.log(`${test.padEnd(15)}: ${passed ? '✅ PASS' : '❌ FAIL'}`);
  });
  
  const passedTests = Object.values(results).filter(Boolean).length;
  console.log(`\n📈 Overall: ${passedTests}/${Object.keys(results).length} tests passed`);
}

runDirectTests().catch(console.error);