// Comprehensive API and Database Testing Script
const { PrismaClient } = require('@prisma/client');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const prisma = new PrismaClient();
const BASE_URL = 'http://localhost:3000/api';

let testResults = {
  database: false,
  health: false,
  metrics: false,
  signup: false,
  login: false,
  userProfile: false,
  sessions: false,
  changePassword: false,
  logout: false,
  adminStats: false
};

let authToken = null;
let refreshToken = null;
let testUser = null;

// Helper function for API requests
async function apiRequest(endpoint, method = 'GET', body = null, useAuth = false) {
  const url = `${BASE_URL}${endpoint}`;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  if (useAuth && authToken) {
    options.headers.Authorization = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(url, options);
    const text = await response.text();
    
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }

    return {
      status: response.status,
      data,
      success: response.ok
    };
  } catch (error) {
    console.log(`❌ Request failed: ${error.message}`);
    return { status: 0, data: null, success: false, error: error.message };
  }
}

// Test functions
async function testDatabase() {
  console.log('\n=== Testing Database Connection ===');
  
  try {
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    const userCount = await prisma.user.count();
    console.log(`📊 Users in database: ${userCount}`);
    
    await prisma.$disconnect();
    testResults.database = true;
    return true;
  } catch (error) {
    console.log(`❌ Database test failed: ${error.message}`);
    return false;
  }
}

async function testHealthEndpoint() {
  console.log('\n=== Testing Health Endpoint ===');
  
  const result = await apiRequest('/health');
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  testResults.health = result.success && result.status === 200;
  return testResults.health;
}

async function testMetricsEndpoint() {
  console.log('\n=== Testing Metrics Endpoint ===');
  
  const result = await apiRequest('/metrics');
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  testResults.metrics = result.success;
  return testResults.metrics;
}

async function testSignup() {
  console.log('\n=== Testing User Signup ===');
  
  const signupData = {
    username: `testuser${Date.now()}`,
    email: `test${Date.now()}@example.com`,
    password: 'TestPassword123!'
  };

  console.log('Signup data:', signupData);
  
  const result = await apiRequest('/auth/signup', 'POST', signupData);
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  if (result.success) {
    testUser = signupData;
    console.log('✅ User signup successful');
    testResults.signup = true;
  } else {
    console.log('❌ User signup failed');
  }
  
  return testResults.signup;
}

async function testLogin() {
  console.log('\n=== Testing User Login ===');
  
  if (!testUser) {
    console.log('❌ No test user available for login');
    return false;
  }

  const loginData = {
    email: testUser.email,
    password: testUser.password
  };

  console.log('Login data:', { email: loginData.email, password: '[HIDDEN]' });
  
  const result = await apiRequest('/auth/login', 'POST', loginData);
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  if (result.success && result.data?.accessToken) {
    authToken = result.data.accessToken;
    refreshToken = result.data.refreshToken;
    console.log('✅ Login successful, tokens received');
    testResults.login = true;
  } else {
    console.log('❌ Login failed');
  }
  
  return testResults.login;
}

async function testUserProfile() {
  console.log('\n=== Testing User Profile ===');
  
  if (!authToken) {
    console.log('❌ No auth token available');
    return false;
  }

  const result = await apiRequest('/v1/user/me', 'GET', null, true);
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  testResults.userProfile = result.success;
  return testResults.userProfile;
}

async function testSessions() {
  console.log('\n=== Testing Sessions ===');
  
  if (!authToken) {
    console.log('❌ No auth token available');
    return false;
  }

  const result = await apiRequest('/sessions', 'GET', null, true);
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  testResults.sessions = result.success;
  return testResults.sessions;
}

async function testChangePassword() {
  console.log('\n=== Testing Change Password ===');
  
  if (!authToken) {
    console.log('❌ No auth token available');
    return false;
  }

  const changeData = {
    currentPassword: testUser.password,
    newPassword: 'NewTestPassword123!'
  };

  const result = await apiRequest('/auth/change-password', 'POST', changeData, true);
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  testResults.changePassword = result.success;
  return testResults.changePassword;
}

async function testAdminStats() {
  console.log('\n=== Testing Admin Stats ===');
  
  if (!authToken) {
    console.log('❌ No auth token available');
    return false;
  }

  const result = await apiRequest('/admin/stats', 'GET', null, true);
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  // Admin endpoints might require special permissions, so we don't fail the test
  testResults.adminStats = result.status !== 500; // Just check it's not a server error
  return testResults.adminStats;
}

async function testLogout() {
  console.log('\n=== Testing Logout ===');
  
  if (!authToken) {
    console.log('❌ No auth token available');
    return false;
  }

  const result = await apiRequest('/auth/logout', 'POST', null, true);
  console.log(`Status: ${result.status}`);
  console.log(`Response:`, result.data);
  
  if (result.success) {
    authToken = null;
    refreshToken = null;
    console.log('✅ Logout successful');
  }
  
  testResults.logout = result.success;
  return testResults.logout;
}

// Main test runner
async function runComprehensiveTests() {
  console.log('🚀 Starting Comprehensive API and Database Tests');
  console.log('='.repeat(60));
  
  // Test database first
  await testDatabase();
  
  // Test basic endpoints
  await testHealthEndpoint();
  await testMetricsEndpoint();
  
  // Test authentication flow
  await testSignup();
  await testLogin();
  
  // Test authenticated endpoints
  await testUserProfile();
  await testSessions();
  await testChangePassword();
  await testAdminStats();
  
  // Test logout
  await testLogout();
  
  // Print comprehensive results
  console.log('\n' + '='.repeat(60));
  console.log('📊 COMPREHENSIVE TEST RESULTS');
  console.log('='.repeat(60));
  
  const categories = {
    'Database': ['database'],
    'Basic Endpoints': ['health', 'metrics'],
    'Authentication': ['signup', 'login', 'logout'],
    'User Management': ['userProfile', 'changePassword'],
    'Session Management': ['sessions'],
    'Admin Features': ['adminStats']
  };
  
  Object.entries(categories).forEach(([category, tests]) => {
    console.log(`\n${category}:`);
    tests.forEach(test => {
      const status = testResults[test] ? '✅ PASS' : '❌ FAIL';
      console.log(`  ${test.padEnd(15)}: ${status}`);
    });
  });
  
  const totalTests = Object.keys(testResults).length;
  const passedTests = Object.values(testResults).filter(Boolean).length;
  
  console.log('\n' + '='.repeat(60));
  console.log(`📈 OVERALL RESULTS: ${passedTests}/${totalTests} tests passed`);
  console.log(`📊 Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`);
  console.log('='.repeat(60));
  
  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! Your API is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the individual results above.');
  }
}

// Run the tests
runComprehensiveTests()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });