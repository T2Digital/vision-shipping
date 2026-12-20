import { prisma } from '@/lib/prisma';
import { uploadToR2, isR2Configured } from '@/lib/r2';

export async function generateDatabaseBackupPayload() {
  const [
    users,
    quotes,
    shipments,
    stages,
    containers,
    suppliers,
    products,
    orders,
    couriers,
    settings,
  ] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        countryCode: true,
        shippingMark: true,
        isBlocked: true,
        createdAt: true,
      },
    }),
    prisma.quoteRequest.findMany(),
    prisma.shipment.findMany(),
    prisma.shipmentStage.findMany(),
    prisma.masterContainer.findMany(),
    prisma.supplier.findMany(),
    prisma.product.findMany(),
    prisma.productOrder.findMany({ include: { items: true } }),
    prisma.domesticCourier.findMany(),
    prisma.systemSetting.findMany(),
  ]);

  return {
    meta: {
      app: 'VISION SHIPPING & TRADE',
      version: 'v10.0',
      exportedAt: new Date().toISOString(),
      counts: {
        users: users.length,
        quotes: quotes.length,
        shipments: shipments.length,
        stages: stages.length,
        containers: containers.length,
        suppliers: suppliers.length,
        products: products.length,
        orders: orders.length,
        couriers: couriers.length,
        settings: settings.length,
      },
    },
    data: {
      users,
      quotes,
      shipments,
      stages,
      containers,
      suppliers,
      products,
      orders,
      couriers,
      settings,
    },
  };
}

export async function backupDatabaseToR2IfConfigured(payload: any): Promise<{
  uploadedToR2: boolean;
  fileUrl?: string;
  fileName: string;
}> {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `vision-db-backup-${stamp}.json`;

  if (!isR2Configured()) {
    return { uploadedToR2: false, fileName };
  }

  const buffer = Buffer.from(JSON.stringify(payload, null, 2), 'utf-8');
  const res = await uploadToR2(buffer, `backups-${fileName}`, 'application/json');
  return {
    uploadedToR2: Boolean(res?.success && res?.url),
    fileUrl: res?.url,
    fileName,
  };
}
