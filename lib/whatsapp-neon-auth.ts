import { prisma } from '@/lib/prisma';

const WA_KEY_PREFIX = 'WA_AUTH:';

/**
 * Persistent Baileys Authentication State backed by Neon PostgreSQL (`SystemSetting`).
 * Survives Render Free ephemeral disk wipes, restarts, and redeploys with ZERO QR re-scanning.
 */
export async function useNeonAuthState(baileys: any): Promise<{
  state: { creds: any; keys: any };
  saveCreds: () => Promise<void>;
  clearAuthState: () => Promise<void>;
}> {
  const { initAuthCreds, BufferJSON, proto } = baileys;

  const writeData = async (key: string, data: any) => {
    const serialized = JSON.stringify(data, BufferJSON.replacer);
    const dbKey = `${WA_KEY_PREFIX}${key}`;
    await prisma.systemSetting.upsert({
      where: { key: dbKey },
      update: { value: serialized, group: 'WHATSAPP' },
      create: {
        key: dbKey,
        value: serialized,
        group: 'WHATSAPP',
        description: 'Baileys encrypted session state (persisted in Neon PostgreSQL)',
      },
    });
  };

  const readData = async (key: string) => {
    const row = await prisma.systemSetting.findUnique({
      where: { key: `${WA_KEY_PREFIX}${key}` },
      select: { value: true },
    });
    if (!row?.value) return null;
    try {
      return JSON.parse(row.value, BufferJSON.reviver);
    } catch {
      return null;
    }
  };

  const removeData = async (key: string) => {
    await prisma.systemSetting
      .delete({ where: { key: `${WA_KEY_PREFIX}${key}` } })
      .catch(() => {});
  };

  const clearAuthState = async () => {
    await prisma.systemSetting.deleteMany({
      where: { key: { startsWith: WA_KEY_PREFIX } },
    });
  };

  const creds = (await readData('creds')) || initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        get: async (type: string, ids: string[]) => {
          const data: Record<string, any> = {};
          await Promise.all(
            ids.map(async (id) => {
              let value = await readData(`${type}-${id}`);
              if (type === 'app-state-sync-key' && value && proto?.Message?.AppStateSyncKeyData) {
                value = proto.Message.AppStateSyncKeyData.fromObject(value);
              }
              data[id] = value;
            })
          );
          return data;
        },
        set: async (data: Record<string, Record<string, any>>) => {
          const tasks: Promise<void>[] = [];
          for (const category in data) {
            for (const id in data[category]) {
              const value = data[category][id];
              const key = `${category}-${id}`;
              tasks.push(value ? writeData(key, value) : removeData(key));
            }
          }
          await Promise.all(tasks);
        },
      },
    },
    saveCreds: () => writeData('creds', creds),
    clearAuthState,
  };
}
