// Jest setup file for global test configuration

// Increase timeout for integration tests
jest.setTimeout(60000);

// Mock console methods to reduce noise during tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;
const originalConsoleLog = console.log;

beforeAll(() => {
  // Suppress console output during tests unless explicitly needed
  console.error = jest.fn();
  console.warn = jest.fn();
  console.log = jest.fn();
});

afterAll(() => {
  // Restore original console methods
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
  console.log = originalConsoleLog;
});

// Global test utilities
global.testUtils = {
  // Helper to generate unique test data
  generateTestData: (prefix = 'test') => ({
    username: `${prefix}${Date.now()}`,
    email: `${prefix}${Date.now()}@example.com`,
    password: 'TestPassword123!'
  }),
  
  // Helper to wait for async operations
  wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
  
  // Helper to extract cookies from response
  extractCookie: (response, cookieName) => {
    const cookies = response.headers['set-cookie'];
    if (!cookies) return null;
    
    const cookie = cookies.find(c => c.startsWith(`${cookieName}=`));
    if (!cookie) return null;
    
    return cookie.split('=')[1].split(';')[0];
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});