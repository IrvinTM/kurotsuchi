import makeWASocket, {
    Browsers,
    DisconnectReason,
    WAMessage,
    fetchLatestWaWebVersion,
    WASocket,
} from "baileys";
import qrcode from "qrcode-terminal";
import * as boom from "@hapi/boom";
import * as logger from "./utils/logger";
import * as message from "./utils/message";
import MessageHandler, { stopNotification, setStopNotification } from "./handlers/message";
import { usePrismaAuthState } from "./utils/auth";
import cron from "node-cron";
import * as calendar from "./utils/calendar";
import { formatEventTime } from "./utils/formatter";

const OWNER = process.env.OWNER || "";
const JID = OWNER.includes("@s.whatsapp.net") ? OWNER : `${OWNER}@s.whatsapp.net`;
const USE_LASTEST_VERSION = true;

const startPolling = (sock: WASocket) => {
    if (!OWNER) {
        logger.logger.error("OWNER environment variable is not set. Polling notifications will not be sent.");
        return;
    }

    // Run every hour at minute 0
    cron.schedule("0 * * * *", async () => {
        logger.logger.info("Hourly event check triggered");
        try {
            const now = new Date();
            const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
            
            const events = await calendar.listUpcomingEvents();
            const eventsInNextHour = events.filter((event: any) => {
                const startStr = event.start?.dateTime || event.start?.date;
                if (!startStr) return false;
                const startDate = new Date(startStr);
                return startDate <= nextHour && startDate >= now;
            });

            if (eventsInNextHour.length > 0) {
                logger.logger.info(`Found ${eventsInNextHour.length} events in the next hour. Starting notifications.`);
                
                setStopNotification(false);

                let count = 0;
                const intervalId = setInterval(async () => {
                    // Check the live binding of stopNotification
                    if (stopNotification || count >= 15) {
                        clearInterval(intervalId);
                        logger.logger.info(`Notifications stopped. Reason: ${stopNotification ? "User said ok" : "Limit reached"}`);
                        return;
                    }

                    let msgText = "🔔 *You have this now:*\n\n";
                    eventsInNextHour.forEach((event: any) => {
                        const startStr = event.start?.dateTime || event.start?.date;
                        const start = formatEventTime(startStr);
                        const meetLink = event.hangoutLink ? `\n🔗 Link: ${event.hangoutLink}\n` : "";
                        msgText += `📅 *${event.summary}*\n⏰ ${start}${meetLink}\n`;
                    });

                    try {
                        await sock.sendMessage(JID, { text: msgText });
                    } catch (err) {
                        logger.logger.error("Failed to send notification: " + err);
                    }
                    count++;
                }, 60000); // Every minute
            }
        } catch (error) {
            logger.logger.error("Error in polling: " + error);
        }
    });
};

export const initWASocket = async (): Promise<void> => {
    const { state, saveCreds } = await usePrismaAuthState("main-session");
    const { version, isLatest } = await fetchLatestWaWebVersion({});

    if (USE_LASTEST_VERSION) {
        logger.logger.info(
            `Current WaWeb version: ${version.join(".")} | ${isLatest ? "Latest version" : "Outdated"}`
        );
    }

    // @ts-ignore
    const sock = makeWASocket({
        auth: state,
        browser: Browsers.appropriate("Desktop"),
        printQRInTerminal: false,
        version: USE_LASTEST_VERSION ? version : undefined,
        defaultQueryTimeoutMs: 0,
    });

    sock.ev.on(
        "connection.update",
        async ({ connection, lastDisconnect, qr }: any) => {
            logger.logger.info(
                `Socket Connection Update: ${connection?.toString() || ""} ${lastDisconnect || ""}`
            );

            switch (connection) {
                case "close":
                    logger.logger.error("Connection closed");
                    const shouldReconnect =
                        (lastDisconnect.error as boom.Boom)?.output?.statusCode !==
                        DisconnectReason.loggedOut;

                    if (shouldReconnect) {
                        setTimeout(() => initWASocket(), 5000);  // 5 second delay before reconnecting
                    }
                    break;
                case "open":
                    logger.logger.info("Bot Connected");
                    if (OWNER) {
                        await sock.sendMessage(JID, { text: "✅ Bot Connected and ready!" });
                    }
                    startPolling(sock); // Start polling when connected
                    break;
            }

            // @ts-ignore
            if (qr !== undefined) {
                qrcode.generate(qr, { small: true });
            }
        }
    );

    sock.ev.on("messages.upsert", ({ messages }: { messages: WAMessage[] }) => {
        for (let index = 0; index < messages.length; index++) {
            const msg = messages[index];

            const isGroup = msg.key.remoteJid?.endsWith("@g.us");
            const isStatus = msg.key.remoteJid === "status@broadcast";

            if (isGroup || isStatus) return;

            // @ts-ignore
            const formattedMessage: message.FormattedMessage | undefined =
                message.getMessage(msg);
            if (formattedMessage !== undefined) {
                MessageHandler(sock, formattedMessage);
            }
        }
    });

    // Save authentication credentials
    sock.ev.on("creds.update", saveCreds);
};

initWASocket();
