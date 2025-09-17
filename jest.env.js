// Jest environment setup for testing
require('dotenv').config({ path: '.env.local' });

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-testing-only';
process.env.REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'test-refresh-secret-key-for-testing-only';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./test.db';
process.env.LOG_LEVEL = 'error'; // Reduce log noise during tests

// Disable external services during testing
process.env.DISABLE_METRICS = 'true';
process.env.DISABLE_ALERTS = 'true';