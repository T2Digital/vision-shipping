const fs = require('fs');
const path = require('path');

try {
  const schemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
  if (fs.existsSync(schemaPath)) {
    let schema = fs.readFileSync(schemaPath, 'utf8');
    const dbUrl = process.env.DATABASE_URL || '';

    if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) {
      schema = schema.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');
      fs.writeFileSync(schemaPath, schema);
      console.log('✅ Auto-detected PostgreSQL DATABASE_URL. Configured Prisma for PostgreSQL.');
    } else {
      console.log('ℹ️ Local development mode: Prisma configured for SQLite.');
    }
  }
} catch (err) {
  console.error('Database preparation notice:', err.message);
}
