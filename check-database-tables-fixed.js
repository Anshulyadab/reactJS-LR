const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkDatabaseTables() {
  try {
    console.log('🔍 Checking database tables...\n');
    
    // Check each table with correct Prisma model names
    const tableChecks = [
      { name: 'User', model: 'user' },
      { name: 'Session', model: 'session' },
      { name: 'RefreshToken', model: 'refreshToken' },
      { name: 'Profile', model: 'profile' },
      { name: 'BackupCode', model: 'backupCode' },
      { name: 'PasswordHistory', model: 'passwordHistory' },
      { name: 'AuditLog', model: 'auditLog' }
    ];
    
    console.log('=== Database Table Verification ===');
    
    for (const table of tableChecks) {
      try {
        const count = await prisma[table.model].count();
        console.log(`✅ ${table.name}: ${count} records`);
      } catch (error) {
        console.log(`❌ ${table.name}: Error - ${error.message}`);
      }
    }
    
    console.log('\n=== Sample Data Check ===');
    
    // Check for our test user
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true
      }
    });
    
    console.log(`Users in database: ${users.length}`);
    users.forEach(user => {
      console.log(`  - ${user.email} (${user.username}) - ${user.role}`);
    });
    
    // Check sessions
    const sessions = await prisma.session.count();
    console.log(`Active sessions: ${sessions}`);
    
    // Check refresh tokens
    const refreshTokens = await prisma.refreshToken.count();
    console.log(`Refresh tokens: ${refreshTokens}`);
    
    // Check audit logs
    const auditLogs = await prisma.auditLog.count();
    console.log(`Audit logs: ${auditLogs}`);
    
    console.log('\n=== Database Schema Verification ===');
    
    // Test a simple query on each table to verify structure
    try {
      await prisma.user.findFirst();
      console.log('✅ User table structure: OK');
    } catch (e) {
      console.log('❌ User table structure: Error');
    }
    
    try {
      await prisma.session.findFirst();
      console.log('✅ Session table structure: OK');
    } catch (e) {
      console.log('❌ Session table structure: Error');
    }
    
    try {
      await prisma.refreshToken.findFirst();
      console.log('✅ RefreshToken table structure: OK');
    } catch (e) {
      console.log('❌ RefreshToken table structure: Error');
    }
    
    try {
      await prisma.profile.findFirst();
      console.log('✅ Profile table structure: OK');
    } catch (e) {
      console.log('❌ Profile table structure: Error');
    }
    
    try {
      await prisma.backupCode.findFirst();
      console.log('✅ BackupCode table structure: OK');
    } catch (e) {
      console.log('❌ BackupCode table structure: Error');
    }
    
    try {
      await prisma.passwordHistory.findFirst();
      console.log('✅ PasswordHistory table structure: OK');
    } catch (e) {
      console.log('❌ PasswordHistory table structure: Error');
    }
    
    try {
      await prisma.auditLog.findFirst();
      console.log('✅ AuditLog table structure: OK');
    } catch (e) {
      console.log('❌ AuditLog table structure: Error');
    }
    
    console.log('\n✅ Database sanity check completed!');
    
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabaseTables();