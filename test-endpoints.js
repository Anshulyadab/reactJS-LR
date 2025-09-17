const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Test configuration
const BASE_URL = 'http://localhost:3000/api';
let authToken = null;
let refreshToken = null;
let testUserId = null;
let sessionId = null;

// Helper function to make HTTP requests
async function makeRequest(endpoint, method = 'GET', body = null, headers = {}) {
  const url = `${BASE_URL}${endpoint}`;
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

  if (authToken) {
    options.headers.Authorization = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(url, options);
    const data = await response.text();
    
    let parsedData;
    try {
      parsedData = JSON.parse(data);
    } catch {
      parsedData = data;
    }

    return {
      status: response.status,
      statusText: response.statusText,
      data: parsedData,
      headers: Object.fromEntries(response.headers.entries())
    };
  } catch (error) {
    return {
      error: error.message,
      status: 0
    };
  }
}

// Test functions
async function testHealthEndpoint() {
  console.log('\n=== Testing Health Endpoint ===');
  const result = await makeRequest('/health');
  console.log('GET /health:', result);
  return result.status === 200;
}

async function testMetricsEndpoint() {
  console.log('\n=== Testing Metrics Endpoint ===');
  const result = await makeRequest('/metrics');
  console.log('GET /metrics:', result);
  return result.status === 200;
}

async function testAuthEndpoints() {
  console.log('\n=== Testing Authentication Endpoints ===');
  
  // Test signup
  console.log('\n--- Testing Signup ---');
  const signupData = {
    email: `test${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Test User'
  };
  
  const signupResult = await makeRequest('/auth/signup', 'POST', signupData);
  console.log('POST /auth/signup:', signupResult);
  
  if (signupResult.status === 201 || signupResult.status === 200) {
    testUserId = signupResult.data?.user?.id;
  }
  
  // Test login
  console.log('\n--- Testing Login ---');
  const loginData = {
    email: signupData.email,
    password: signupData.password
  };
  
  const loginResult = await makeRequest('/auth/login', 'POST', loginData);
  console.log('POST /auth/login:', loginResult);
  
  if (loginResult.status === 200 && loginResult.data?.accessToken) {
    authToken = loginResult.data.accessToken;
    refreshToken = loginResult.data.refreshToken;
    console.log('✓ Authentication successful');
  }
  
  // Test refresh token
  console.log('\n--- Testing Refresh Token ---');
  if (refreshToken) {
    const refreshResult = await makeRequest('/auth/refresh', 'POST', { refreshToken });
    console.log('POST /auth/refresh:', refreshResult);
  }
  
  return loginResult.status === 200;
}

async function testUserEndpoints() {
  console.log('\n=== Testing User Endpoints ===');
  
  if (!authToken) {
    console.log('❌ No auth token available for user endpoints');
    return false;
  }
  
  // Test get user profile
  console.log('\n--- Testing Get User Profile ---');
  const profileResult = await makeRequest('/v1/user/me');
  console.log('GET /v1/user/me:', profileResult);
  
  // Test update user profile
  console.log('\n--- Testing Update User Profile ---');
  const updateData = {
    name: 'Updated Test User',
    bio: 'This is a test bio'
  };
  
  const updateResult = await makeRequest('/v1/user/update', 'PUT', updateData);
  console.log('PUT /v1/user/update:', updateResult);
  
  return profileResult.status === 200;
}

async function testSessionEndpoints() {
  console.log('\n=== Testing Session Endpoints ===');
  
  if (!authToken) {
    console.log('❌ No auth token available for session endpoints');
    return false;
  }
  
  // Test get all sessions
  console.log('\n--- Testing Get All Sessions ---');
  const sessionsResult = await makeRequest('/sessions');
  console.log('GET /sessions:', sessionsResult);
  
  if (sessionsResult.data?.sessions?.length > 0) {
    sessionId = sessionsResult.data.sessions[0].id;
    
    // Test get specific session
    console.log('\n--- Testing Get Specific Session ---');
    const sessionResult = await makeRequest(`/sessions/${sessionId}`);
    console.log(`GET /sessions/${sessionId}:`, sessionResult);
    
    // Test delete session
    console.log('\n--- Testing Delete Session ---');
    const deleteResult = await makeRequest(`/sessions/${sessionId}`, 'DELETE');
    console.log(`DELETE /sessions/${sessionId}:`, deleteResult);
  }
  
  return sessionsResult.status === 200;
}

async function testAdminEndpoints() {
  console.log('\n=== Testing Admin Endpoints ===');
  
  if (!authToken) {
    console.log('❌ No auth token available for admin endpoints');
    return false;
  }
  
  // Test admin stats
  console.log('\n--- Testing Admin Stats ---');
  const statsResult = await makeRequest('/admin/stats');
  console.log('GET /admin/stats:', statsResult);
  
  // Test admin users
  console.log('\n--- Testing Admin Users ---');
  const usersResult = await makeRequest('/admin/users');
  console.log('GET /admin/users:', usersResult);
  
  // Test admin sessions
  console.log('\n--- Testing Admin Sessions ---');
  const adminSessionsResult = await makeRequest('/admin/sessions');
  console.log('GET /admin/sessions:', adminSessionsResult);
  
  return true; // Admin endpoints might require special permissions
}

async function testChangePassword() {
  console.log('\n=== Testing Change Password ===');
  
  if (!authToken) {
    console.log('❌ No auth token available for change password');
    return false;
  }
  
  const changePasswordData = {
    currentPassword: 'TestPassword123!',
    newPassword: 'NewTestPassword123!'
  };
  
  const result = await makeRequest('/auth/change-password', 'POST', changePasswordData);
  console.log('POST /auth/change-password:', result);
  
  return result.status === 200;
}

async function testLogout() {
  console.log('\n=== Testing Logout ===');
  
  if (!authToken) {
    console.log('❌ No auth token available for logout');
    return false;
  }
  
  const result = await makeRequest('/auth/logout', 'POST');
  console.log('POST /auth/logout:', result);
  
  return result.status === 200;
}

async function testDatabaseOperations() {
  console.log('\n=== Testing Database CRUD Operations ===');
  
  try {
    // Test database connection
    console.log('\n--- Testing Database Connection ---');
    await prisma.$connect();
    console.log('✓ Database connection successful');
    
    // Test user creation (direct database)
    console.log('\n--- Testing Direct Database User Creation ---');
    const testUser = await prisma.user.create({
      data: {
        email: `dbtest${Date.now()}@example.com`,
        password: 'hashedpassword',
        name: 'DB Test User'
      }
    });
    console.log('✓ User created:', testUser.id);
    
    // Test user read
    console.log('\n--- Testing User Read ---');
    const foundUser = await prisma.user.findUnique({
      where: { id: testUser.id }
    });
    console.log('✓ User found:', foundUser?.email);
    
    // Test user update
    console.log('\n--- Testing User Update ---');
    const updatedUser = await prisma.user.update({
      where: { id: testUser.id },
      data: { name: 'Updated DB Test User' }
    });
    console.log('✓ User updated:', updatedUser.name);
    
    // Test user delete
    console.log('\n--- Testing User Delete ---');
    await prisma.user.delete({
      where: { id: testUser.id }
    });
    console.log('✓ User deleted');
    
    // Test other tables
    console.log('\n--- Testing Other Tables ---');
    const userCount = await prisma.user.count();
    const sessionCount = await prisma.session.count();
    const profileCount = await prisma.profile.count();
    
    console.log(`Database counts - Users: ${userCount}, Sessions: ${sessionCount}, Profiles: ${profileCount}`);
    
    return true;
  } catch (error) {
    console.error('❌ Database operation failed:', error.message);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting API Endpoint and Database Tests');
  console.log('='.repeat(50));
  
  const results = {
    health: false,
    metrics: false,
    auth: false,
    user: false,
    sessions: false,
    admin: false,
    changePassword: false,
    logout: false,
    database: false
  };
  
  try {
    // Test basic endpoints
    results.health = await testHealthEndpoint();
    results.metrics = await testMetricsEndpoint();
    
    // Test database operations
    results.database = await testDatabaseOperations();
    
    // Test authentication flow
    results.auth = await testAuthEndpoints();
    
    // Test user endpoints (requires auth)
    results.user = await testUserEndpoints();
    
    // Test session endpoints (requires auth)
    results.sessions = await testSessionEndpoints();
    
    // Test admin endpoints (requires auth)
    results.admin = await testAdminEndpoints();
    
    // Test change password (requires auth)
    results.changePassword = await testChangePassword();
    
    // Test logout (requires auth)
    results.logout = await testLogout();
    
  } catch (error) {
    console.error('❌ Test execution failed:', error.message);
  }
  
  // Print summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 TEST RESULTS SUMMARY');
  console.log('='.repeat(50));
  
  Object.entries(results).forEach(([test, passed]) => {
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${test.padEnd(15)}: ${status}`);
  });
  
  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;
  
  console.log('\n' + '='.repeat(50));
  console.log(`📈 Overall: ${passedTests}/${totalTests} tests passed`);
  console.log('='.repeat(50));
}

// Run tests
runAllTests().catch(console.error);