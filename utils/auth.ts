import { 
    AuthenticationState, 
    AuthenticationCreds, 
    SignalDataTypeMap, 
    initAuthCreds, 
    BufferJSON 
} from "@whiskeysockets/baileys";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const usePrismaAuthState = async (sessionId: string): Promise<{ state: AuthenticationState, saveCreds: () => Promise<void> }> => {
    
    const writeData = async (data: any, id: string) => {
        const str = JSON.stringify(data, BufferJSON.replacer);
        await prisma.session.upsert({
            where: { sessionId_id: { sessionId, id } },
            update: { data: str },
            create: { sessionId, id, data: str }
        });
    };

    const readData = async (id: string) => {
        try {
            const res = await prisma.session.findUnique({
                where: { sessionId_id: { sessionId, id } }
            });
            return res ? JSON.parse(res.data, BufferJSON.reviver) : null;
        } catch (error) {
            return null;
        }
    };

    const removeData = async (id: string) => {
        try {
            await prisma.session.delete({
                where: { sessionId_id: { sessionId, id } }
            });
        } catch (error) {
            // Ignore if not found
        }
    };

    const creds: AuthenticationCreds = await readData("creds") || initAuthCreds();

    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const data: { [id: string]: SignalDataTypeMap[typeof type] } = {};
                    await Promise.all(
                        ids.map(async (id) => {
                            let value = await readData(`${type}-${id}`);
                            if (type === "app-state-sync-key" && value) {
                                value = BufferJSON.reviver(type, value);
                            }
                            data[id] = value;
                        })
                    );
                    return data;
                },
                set: async (data) => {
                    const tasks: Promise<void>[] = [];
                    for (const category in data) {
                        for (const id in data[category]) {
                            const value = data[category][id];
                            const key = `${category}-${id}`;
                            tasks.push(value ? writeData(value, key) : removeData(key));
                        }
                    }
                    await Promise.all(tasks);
                }
            }
        },
        saveCreds: () => writeData(creds, "creds")
    };
};
