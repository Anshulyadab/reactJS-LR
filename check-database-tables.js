const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkDatabaseTables() {
  try {
    console.log('🔍 Checking database tables...\n');
    
    // Check each table by trying to count records
    const tables = [
      'User',
      'Session', 
      'RefreshToken',
      'Profile',
      'BackupCode',
      'PasswordHistory',
      'AuditLog'
    ];
    
    console.log('=== Database Table Verification ===');
    
    for (const table of tables) {
      try {
        const count = await prisma[table.toLowerCase()].count();
        console.log(`✅ ${table}: ${count} records`);
      } catch (error) {
        console.log(`❌ ${table}: Error - ${error.message}`);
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
    
    console.log('\n✅ Database sanity check completed!');
    
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabaseTables();
