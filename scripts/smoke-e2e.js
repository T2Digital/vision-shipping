// Automated Smoke E2E Verification Runner for VISION SHIPPING v10.0
// Usage: node scripts/smoke-e2e.js [http://localhost:3000]

const BASE = process.argv[2] || 'http://localhost:3000';

const CHECKS = [
  { path: '/api/health', expectStatus: 200, name: 'Health Endpoint' },
  { path: '/api/products', expectStatus: 200, name: 'Products Catalog API' },
  { path: '/api/suppliers', expectStatus: 200, name: 'Suppliers API' },
  { path: '/api/tariff', expectStatus: 200, name: 'Live CBM Tariff API' },
  { path: '/api/couriers/track', expectStatus: 200, name: 'Courier Adapter Matrix API' },
  { path: '/api/shipments/status/ais', expectStatus: 200, name: 'AIS Telemetry Status API' },
  { path: '/api/products/VS-PRD-1001', expectStatus: 200, name: 'Product Detail API' },
  { path: '/api/suppliers/SUP-CN-101', expectStatus: 200, name: 'Supplier Profile API' },
  { path: '/api/admin/backup', method: 'POST', expectStatus: 401, name: 'Backup Auth Guard (must reject unauth)' },
  { path: '/', expectStatus: 200, name: 'Home Page SSR' },
  { path: '/market', expectStatus: 200, name: 'Marketplace Page SSR' },
  { path: '/about', expectStatus: 200, name: 'About Page SSR' },
  { path: '/sitemap.xml', expectStatus: 200, name: 'SEO Sitemap' },
  { path: '/robots.txt', expectStatus: 200, name: 'SEO Robots' },
];

async function run() {
  let failed = 0;
  console.log(`\n🚢 Running VISION SHIPPING v10.0 Smoke E2E against ${BASE}\n`);
  for (const c of CHECKS) {
    try {
      const res = await fetch(`${BASE}${c.path}`, { method: c.method || 'GET' });
      const ok = res.status === c.expectStatus;
      if (!ok) failed++;
      console.log(`${ok ? '✅' : '❌'} [${res.status}] ${c.name} (${c.path})`);
    } catch (err) {
      failed++;
      console.log(`❌ [ERR] ${c.name}: ${err.message}`);
    }
  }
  console.log(`\nResult: ${CHECKS.length - failed}/${CHECKS.length} passed.\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
