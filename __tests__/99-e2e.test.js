import request from 'supertest';
import { createServer } from 'http';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../src/lib/prisma';
import speakeasy from 'speakeasy';

// Import API route handlers directly
import { POST as signupHandler } from '../src/app/api/auth/signup/route';
import { POST as loginHandler } from '../src/app/api/auth/login/route';
import { POST as refreshHandler } from '../src/app/api/auth/refresh/route';
import { POST as logoutHandler } from '../src/app/api/auth/logout/route';
import { GET as meHandler } from '../src/app/api/v1/user/me/route';
import { PUT as updateHandler } from '../src/app/api/v1/user/update/route';
import { GET as sessionsHandler } from '../src/app/api/sessions/route';
import { POST as setup2FAHandler } from '../src/app/api/auth/2fa/setup/route';
import { POST as verify2FAHandler } from '../src/app/api/auth/2fa/verify/route';
import { GET as metricsHandler } from '../src/app/api/metrics/route';
import { GET as healthHandler } from '../src/app/api/health/route';

// Helper to convert Next.js API route to Express-like handler
function createRouteHandler(handler, method = 'POST') {
  return async (req, res) => {
    try {
      // Create NextRequest from Express request
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const nextReq = new NextRequest(url, {
        method: req.method || method,
        headers: req.headers,
        body: req.method !== 'GET' && req.body ? JSON.stringify(req.body) : undefined,
      });

      // Call the Next.js handler
      const nextRes = await handler(nextReq);
      
      // Convert NextResponse to Express response
      const body = await nextRes.text();
      const headers = Object.fromEntries(nextRes.headers.entries());
      
      // Set headers
      Object.entries(headers).forEach(([key, value]) => {
        res.setHeader(key, value);
      });
      
      // Set status and send response
      res.status(nextRes.status).send(body);
    } catch (error) {
      console.error('Route handler error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

// Helper function to create a test server
function createTestServer() {
  const express = require('express');
  const app = express();
  
  app.use(express.json());
  
  // Register API routes
  app.post('/api/auth/signup', createRouteHandler(signupHandler, 'POST'));
  app.post('/api/auth/login', createRouteHandler(loginHandler, 'POST'));
  app.post('/api/auth/refresh', createRouteHandler(refreshHandler, 'POST'));
  app.post('/api/auth/logout', createRouteHandler(logoutHandler, 'POST'));
  app.get('/api/v1/user/me', createRouteHandler(meHandler, 'GET'));
  app.put('/api/v1/user/update', createRouteHandler(updateHandler, 'PUT'));
  app.get('/api/sessions', createRouteHandler(sessionsHandler, 'GET'));
  app.post('/api/auth/2fa/setup', createRouteHandler(setup2FAHandler, 'POST'));
  app.post('/api/auth/2fa/verify', createRouteHandler(verify2FAHandler, 'POST'));
  app.get('/api/metrics', createRouteHandler(metricsHandler, 'GET'));
  app.get('/api/health', createRouteHandler(healthHandler, 'GET'));
  
  return app;
}

describe('Full System Integration Test (E2E)', () => {
  let server;
  let testUser = {
    username: `e2etest${Date.now()}`,
    email: `e2etest${Date.now()}@example.com`,
    password: 'TestPassword123!'
  };
  let accessToken, refreshToken, secret;

  beforeAll(async () => {
    // Create test server
    server = createTestServer();
    
    // Skip database cleanup for now - just proceed with test
    console.log('Test server created, proceeding with E2E test...');
  });

  afterAll(async () => {
    try {
      await prisma.$disconnect();
    } catch (error) {
      console.log('Prisma disconnect error (expected in test):', error.message);
    }
  });

  it('should complete full authentication flow end-to-end', async () => {
    console.log('Starting E2E authentication flow test...');
    
    // 1. Signup
    console.log('Testing signup...');
    const signupRes = await request(server)
      .post('/api/auth/signup')
      .send(testUser)
      .expect(201);
    
    expect(signupRes.body).toHaveProperty('user');
    expect(signupRes.body.user).toHaveProperty('id');
    expect(signupRes.body.user).toHaveProperty('username', testUser.username);
    console.log('✓ Signup successful');

    // 2. Login
    console.log('Testing login...');
    const loginRes = await request(server)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password
      })
      .expect(200);
    
    expect(loginRes.body).toHaveProperty('accessToken');
    accessToken = loginRes.body.accessToken;
    
    // Extract refresh token from cookies
    const cookies = loginRes.headers['set-cookie'];
    if (cookies) {
      const refreshCookie = cookies.find(c => c.startsWith('refresh_token='));
      if (refreshCookie) {
        refreshToken = refreshCookie.split('=')[1].split(';')[0];
      }
    }
    
    expect(accessToken).toBeDefined();
    console.log('✓ Login successful');

    // 3. Get Profile
    console.log('Testing profile retrieval...');
    const profileRes = await request(server)
      .get('/api/v1/user/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    
    expect(profileRes.body).toHaveProperty('username', testUser.username);
    console.log('✓ Profile retrieval successful');

    // 4. Update Profile
    console.log('Testing profile update...');
    const updateRes = await request(server)
      .put('/api/v1/user/update')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        displayName: 'E2E Test User',
        bio: 'Integration test user'
      })
      .expect(200);
    
    expect(updateRes.body.profile).toHaveProperty('displayName', 'E2E Test User');
    console.log('✓ Profile update successful');

    // 5. Sessions
    console.log('Testing sessions...');
    const sessionsRes = await request(server)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    
    expect(Array.isArray(sessionsRes.body.sessions)).toBe(true);
    console.log('✓ Sessions retrieval successful');

    console.log('🎉 Full E2E authentication flow completed successfully!');
  });

  it('should handle health check endpoint', async () => {
    console.log('Testing health check endpoint...');
    const healthRes = await request(server)
      .get('/api/health')
      .expect(200);
    
    expect(healthRes.body).toHaveProperty('status', 'ok');
    console.log('✓ Health check successful');
  });

});