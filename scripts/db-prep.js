const fs = require('fs');
const path = require('path');

try {
  const schemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
  if (fs.existsSync(schemaPath)) {
    let schema = fs.readFileSync(schemaPath, 'utf8');
    const dbUrl = (process.env.DATABASE_URL || '').trim();

    if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) {
      schema = schema.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');
      schema = schema.replace(/url\s*=\s*"file:\.\/dev\.db"/, 'url      = env("DATABASE_URL")');
      fs.writeFileSync(schemaPath, schema, 'utf8');
      console.log('✅ Auto-detected PostgreSQL DATABASE_URL. Configured Prisma provider=postgresql & url=env("DATABASE_URL").');
    } else {
      console.log('ℹ️ Local development mode: Prisma configured for SQLite (file:./dev.db).');
    }
  }
} catch (err) {
  console.error('Database preparation notice:', err.message);
}
