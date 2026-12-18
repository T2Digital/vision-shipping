const { execSync, spawn } = require('child_process');
const { PrismaClient } = require('@prisma/client');

async function bootstrap() {
  console.log('🚀 [VISION SHIPPING PROD] Preparing database schema...');
  try {
    execSync('node scripts/db-prep.js', { stdio: 'inherit' });
    execSync('node node_modules/prisma/build/index.js db push --skip-generate --accept-data-loss', {
      stdio: 'inherit',
    });
  } catch (err) {
    console.warn('⚠️ Schema push warning:', err.message);
  }

  // Auto-seed initial Admin & Regional Catalog if database is brand new
  const prisma = new PrismaClient();
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('🌱 Empty production database detected — seeding initial Admin, Suppliers, and Couriers...');
      await prisma.$disconnect();
      execSync('node prisma/seed.js', { stdio: 'inherit' });
    } else {
      console.log(`✅ Database healthy (${userCount} accounts registered).`);
      await prisma.$disconnect();
    }
  } catch (err) {
    console.warn('⚠️ Seed check warning:', err.message);
    await prisma.$disconnect().catch(() => {});
  }

  const port = process.env.PORT || '3000';
  console.log(`🌐 Starting VISION SHIPPING & TRADE server on port ${port}...`);
  const child = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
    stdio: 'inherit',
    env: process.env,
  });

  child.on('exit', (code) => process.exit(code || 0));
}

bootstrap();
