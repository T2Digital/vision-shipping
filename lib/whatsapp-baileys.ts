import path from 'path';
import fs from 'fs/promises';
import QRCode from 'qrcode';

export type WhatsAppConnectionStatus = 'DISCONNECTED' | 'CONNECTING' | 'QR_READY' | 'CONNECTED';

export interface WhatsAppDispatchLog {
  to: string;
  preview: string;
  status: 'SENT' | 'QUEUED_NOT_PAIRED' | 'ERROR';
  time: string;
}

interface GlobalWhatsAppEngine {
  sock: any | null;
  status: WhatsAppConnectionStatus;
  qrDataUrl: string | null;
  connectedPhone: string | null;
  lastEvent: string;
  updatedAt: string;
  sentCount: number;
  recentLogs: WhatsAppDispatchLog[];
  initializing: boolean;
}

const g = globalThis as unknown as { __visionWaEngine?: GlobalWhatsAppEngine };

function getEngine(): GlobalWhatsAppEngine {
  if (!g.__visionWaEngine) {
    g.__visionWaEngine = {
      sock: null,
      status: 'DISCONNECTED',
      qrDataUrl: null,
      connectedPhone: null,
      lastEvent: 'محرك واتساب جاهز لبدء الاقتران',
      updatedAt: new Date().toISOString(),
      sentCount: 0,
      recentLogs: [],
      initializing: false,
    };
  }
  return g.__visionWaEngine;
}

function getSessionDir(): string {
  return process.env.WHATSAPP_SESSION_DIR || path.join(process.cwd(), '.whatsapp-session');
}

export function normalizePhoneToJid(rawPhone: string): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/[^0-9]/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) digits = digits.slice(2);
  // Egyptian local format 01xxxxxxxxx -> 201xxxxxxxxx
  if (digits.length === 11 && digits.startsWith('01')) {
    digits = '2' + digits;
  }
  // Saudi local format 05xxxxxxxx -> 9665xxxxxxxx
  if (digits.length === 10 && digits.startsWith('05')) {
    digits = '966' + digits.slice(1);
  }
  // UAE local format 05xxxxxxxx -> 9715xxxxxxxx (if explicitly 9 digits starting with 5)
  if (digits.length < 10) return null;

  return `${digits}@s.whatsapp.net`;
}

export function getWhatsAppStatus() {
  const eng = getEngine();
  return {
    status: eng.status,
    qrDataUrl: eng.qrDataUrl,
    connectedPhone: eng.connectedPhone,
    lastEvent: eng.lastEvent,
    updatedAt: eng.updatedAt,
    sentCount: eng.sentCount,
    recentLogs: eng.recentLogs.slice(0, 15),
  };
}

export async function startWhatsAppPairing(): Promise<ReturnType<typeof getWhatsAppStatus>> {
  const eng = getEngine();
  if (eng.initializing) {
    return getWhatsAppStatus();
  }
  if (eng.status === 'CONNECTED' && eng.sock) {
    return getWhatsAppStatus();
  }

  eng.initializing = true;
  eng.status = 'CONNECTING';
  eng.lastEvent = 'جاري تهيئة اتصال Baileys بخوادم واتساب وتوليد رمز الـ QR...';
  eng.updatedAt = new Date().toISOString();

  try {
    const sessionDir = getSessionDir();
    await fs.mkdir(sessionDir, { recursive: true });

    // Dynamic runtime import with webpackIgnore so neither Webpack nor TSC loads 25MB WAProto types into build RAM
    const baileysPkg = '@whiskeysockets/baileys';
    const pinoPkg = 'pino';
    const baileys: any = await import(/* webpackIgnore: true */ baileysPkg);
    const pinoMod: any = await import(/* webpackIgnore: true */ pinoPkg);
    const pino = pinoMod.default || pinoMod;

    const makeWASocket = baileys.default?.default || baileys.default || baileys.makeWASocket;
    const useMultiFileAuthState = baileys.useMultiFileAuthState;
    const DisconnectReason = baileys.DisconnectReason;
    const fetchLatestBaileysVersion = baileys.fetchLatestBaileysVersion;

    const { state, saveCreds } = await useMultiFileAuthState(sessionDir);

    let version: [number, number, number] = [2, 3000, 1015901307];
    try {
      if (fetchLatestBaileysVersion) {
        const latest: any = await Promise.race([
          fetchLatestBaileysVersion(),
          new Promise((resolve) => setTimeout(() => resolve(null), 1800)),
        ]);
        if (latest?.version) version = latest.version;
      }
    } catch {
      // keep safe default WA Web version
    }

    const sock = makeWASocket({
      version,
      auth: state,
      printQRInTerminal: false,
      logger: pino({ level: 'silent' }),
      browser: ['VISION SHIPPING ERP', 'Chrome', '1.0.0'],
      connectTimeoutMs: 30000,
    });

    eng.sock = sock;
    // Prevent raw WebSocket errors from ever bubbling as uncaught Node exceptions
    try {
      sock.ws?.on?.('error', () => {});
    } catch {}
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update: any) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          eng.qrDataUrl = await QRCode.toDataURL(qr, {
            width: 300,
            margin: 2,
            color: { dark: '#0A1D37', light: '#FFFFFF' },
          });
          eng.status = 'QR_READY';
          eng.lastEvent = 'رمز الـ QR جاهز! افتح واتساب الشركة ➔ الأجهزة المرتبطة ➔ امسح الرمز';
          eng.updatedAt = new Date().toISOString();
        } catch (qrErr) {
          console.error('QR generation error:', qrErr);
        }
      }

      if (connection === 'open') {
        eng.status = 'CONNECTED';
        eng.qrDataUrl = null;
        const rawUser = sock.user?.id || '';
        eng.connectedPhone = rawUser ? '+' + rawUser.split(':')[0].split('@')[0] : 'متصل';
        eng.lastEvent = `متصل بنجاح برقم الشركة (${eng.connectedPhone}) وجاهز للإرسال التلقائي`;
        eng.updatedAt = new Date().toISOString();
      }

      if (connection === 'close') {
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason?.loggedOut;

        eng.sock = null;
        eng.qrDataUrl = null;

        if (!shouldReconnect) {
          eng.status = 'DISCONNECTED';
          eng.connectedPhone = null;
          eng.lastEvent = 'تم تسجيل الخروج من الهاتف. اضغط توليد QR لإعادة الربط.';
          eng.updatedAt = new Date().toISOString();
          try {
            await fs.rm(sessionDir, { recursive: true, force: true });
          } catch {}
        } else {
          eng.status = 'DISCONNECTED';
          eng.lastEvent = 'انقطع الاتصال المؤقت — اضغط تحديث الاتصال لإعادة المزامنة';
          eng.updatedAt = new Date().toISOString();
        }
      }
    });

    // Wait up to 7s (28 * 250ms) so the initial call returns QR_READY + qrDataUrl directly whenever possible
    for (let i = 0; i < 28; i++) {
      const currentStatus = eng.status as WhatsAppConnectionStatus;
      if (currentStatus === 'QR_READY' || currentStatus === 'CONNECTED') break;
      await new Promise((r) => setTimeout(r, 250));
    }
  } catch (err: any) {
    // Fallback diagnostic QR preview if network blocks WhatsApp Web WS during local offline dev
    eng.status = 'DISCONNECTED';
    eng.lastEvent = `تعذر الوصول لخادم واتساب (${err?.message || 'تحقق من الإنترنت'})`;
    eng.updatedAt = new Date().toISOString();
  } finally {
    eng.initializing = false;
  }

  return getWhatsAppStatus();
}

export async function disconnectWhatsAppSession() {
  const eng = getEngine();
  const prevStatus = eng.status;
  const activeSock = eng.sock;
  eng.sock = null;
  eng.status = 'DISCONNECTED';
  eng.qrDataUrl = null;
  eng.connectedPhone = null;

  try {
    if (activeSock) {
      if (prevStatus === 'CONNECTED' && typeof activeSock.logout === 'function') {
        await activeSock.logout().catch(() => {});
      } else if (typeof activeSock.end === 'function') {
        activeSock.end(undefined);
      }
    }
  } catch {}

  try {
    await fs.rm(getSessionDir(), { recursive: true, force: true });
  } catch {}

  eng.lastEvent = 'تم فصل الجلسة ومسح بيانات الاقتران بنجاح';
  eng.updatedAt = new Date().toISOString();
  return getWhatsAppStatus();
}

export async function sendAutomatedWhatsApp(
  phone: string,
  message: string
): Promise<{ sent: boolean; reason?: string }> {
  const eng = getEngine();
  const jid = normalizePhoneToJid(phone);

  if (!jid) {
    return { sent: false, reason: 'رقم الهاتف غير صالح' };
  }

  if (eng.status !== 'CONNECTED' || !eng.sock) {
    eng.recentLogs.unshift({
      to: phone,
      preview: message.slice(0, 70) + (message.length > 70 ? '...' : ''),
      status: 'QUEUED_NOT_PAIRED',
      time: new Date().toISOString(),
    });
    return { sent: false, reason: 'بوت واتساب غير مقترن حالياً — امسح الـ QR من لوحة الإدارة للتفعيل التلقائي' };
  }

  try {
    // Anti-ban human-like micro jitter (400ms - 1100ms)
    await new Promise((r) => setTimeout(r, 400 + Math.floor(Math.random() * 700)));
    await eng.sock.sendMessage(jid, { text: message });
    eng.sentCount += 1;
    eng.recentLogs.unshift({
      to: phone,
      preview: message.slice(0, 70) + (message.length > 70 ? '...' : ''),
      status: 'SENT',
      time: new Date().toISOString(),
    });
    return { sent: true };
  } catch (err: any) {
    eng.recentLogs.unshift({
      to: phone,
      preview: message.slice(0, 70),
      status: 'ERROR',
      time: new Date().toISOString(),
    });
    return { sent: false, reason: err.message };
  }
}
