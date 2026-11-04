import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startTime = Date.now();
  let dbStatus = 'HEALTHY';
  let latencyMs = 0;

  try {
    // Quick query to verify database connectivity
    await prisma.user.count();
    latencyMs = Date.now() - startTime;
  } catch (err: any) {
    dbStatus = 'UNHEALTHY';
  }

  const memoryUsage = process.memoryUsage();

  return NextResponse.json({
    status: dbStatus === 'HEALTHY' ? 'OK' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    service: 'vision-shipping-backend',
    version: '1.2.0',
    environment: process.env.NODE_ENV || 'development',
    database: {
      status: dbStatus,
      latency: `${latencyMs}ms`,
    },
    system: {
      uptimeSeconds: Math.floor(process.uptime()),
      memoryRssMB: Math.round(memoryUsage.rss / (1024 * 1024)),
      memoryHeapMB: Math.round(memoryUsage.heapUsed / (1024 * 1024)),
    },
  });
}
