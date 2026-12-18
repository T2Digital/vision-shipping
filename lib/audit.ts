import { prisma } from '@/lib/prisma';

export interface AuditLogInput {
  actorId?: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: 'QUOTE' | 'SHIPMENT' | 'ORDER' | 'PRODUCT' | 'SUPPLIER' | 'COURIER' | 'CONTAINER' | 'PAYMENT' | 'SETTING' | 'USER' | 'WHATSAPP';
  entityId?: string | null;
  summaryAr: string;
  details?: Record<string, any>;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId || null,
        actorName: input.actorName || 'النظام',
        actorRole: input.actorRole || 'SYSTEM',
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId || null,
        summaryAr: input.summaryAr,
        detailsJson: input.details ? JSON.stringify(input.details) : null,
      },
    });
  } catch (err) {
    // Non-blocking audit log recording
    console.error('AuditLog write warning:', err);
  }
}
