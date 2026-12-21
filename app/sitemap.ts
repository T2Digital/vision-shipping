import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vision-shipping.com';
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    '',
    '/schedules',
    '/market',
    '/quote',
    '/track',
    '/about',
    '/contact',
    '/faq',
    '/terms',
    '/privacy',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === '' || route === '/market' ? 'daily' : 'monthly',
    priority: route === '' ? 1 : route === '/market' ? 0.9 : 0.7,
  }));

  try {
    const [products, suppliers] = await Promise.all([
      prisma.product.findMany({ where: { isActive: true }, select: { sku: true, updatedAt: true } }),
      prisma.supplier.findMany({ where: { isActive: true }, select: { code: true, updatedAt: true } }),
    ]);

    const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
      url: `${baseUrl}/market/${encodeURIComponent(p.sku)}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    const supplierRoutes: MetadataRoute.Sitemap = suppliers.map((s) => ({
      url: `${baseUrl}/market/supplier/${encodeURIComponent(s.code)}`,
      lastModified: s.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.75,
    }));

    return [...staticRoutes, ...productRoutes, ...supplierRoutes];
  } catch {
    return staticRoutes;
  }
}
