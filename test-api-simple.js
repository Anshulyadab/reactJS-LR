// Simple API endpoint testing script
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Test configuration
const BASE_URL = 'http://localhost:3000/api';

// Helper function to make HTTP requests using Node.js fetch
async function testEndpoint(endpoint, method = 'GET', body = null, headers = {}) {
  const url = `${BASE_URL}${endpoint}`;
  
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    console.log(`\n🔍 Testing ${method} ${endpoint}`);
    
    const response = await fetch(url, options);
    const responseText = await response.text();
    
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = responseText;
    }

    const result = {
      status: response.status,
      statusText: response.statusText,
      data: responseData
    };

    console.log(`   Status: ${result.status} ${result.statusText}`);
    console.log(`   Response:`, typeof result.data === 'string' ? result.data.substring(0, 200) + '...' : result.data);
    
    return result;
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
    return { error: error.message, status: 0 };
  }
}

async function testDatabaseConnection() {
  console.log('\n=== Testing Database Connection ===');
  
  try {
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    // Test basic operations
    const userCount = await prisma.user.count();
    console.log(`📊 Current user count: ${userCount}`);
    
    await prisma.$disconnect();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

async function runBasicTests() {
  console.log('🚀 Starting Basic API Tests');
  console.log('='.repeat(50));
  
  // Test database first
  const dbConnected = await testDatabaseConnection();
  
  console.log('\n=== Testing API Endpoints ===');
  
  // Test basic endpoints
  await testEndpoint('/health');
  await testEndpoint('/metrics');
  
  // Test auth endpoints
  console.log('\n--- Authentication Endpoints ---');
  
  // Test signup
  const signupData = {
    email: `test${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Test User'
  };
  
  const signupResult = await testEndpoint('/auth/signup', 'POST', signupData);
  
  // Test login
  const loginResult = await testEndpoint('/auth/login', 'POST', {
    email: signupData.email,
    password: signupData.password
  });
  
  // Test other endpoints without auth (they should return 401)
  console.log('\n--- Protected Endpoints (should return 401) ---');
  await testEndpoint('/v1/user/me');
  await testEndpoint('/sessions');
  await testEndpoint('/admin/stats');
  
  console.log('\n=== Test Summary ===');
  console.log(`Database Connection: ${dbConnected ? '✅ Connected' : '❌ Failed'}`);
  console.log('API endpoints tested - check individual results above');
  console.log('='.repeat(50));
}

// Run the tests
runBasicTests().catch(console.error);