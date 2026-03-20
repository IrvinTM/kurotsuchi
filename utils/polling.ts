import cron from "node-cron";
import { WASocket } from "baileys";
import * as calendar from "./calendar";
import { logger } from "./logger";
import { stopNotification } from "../handlers/message";

// For production, you'd want this to be a specific JID. 
// For now, we'll try to find the own JID or use a placeholder.
let targetJid: string | null = null;

export const setTargetJid = (jid: string) => {
    targetJid = jid;
};

const sendNotification = async (bot: WASocket, eventSummary: string) => {
    if (!targetJid) {
        logger.error("Target JID not set for polling");
        return;
    }

    // Reset the flag for a new notification cycle
    // (Wait, the requirement is "until I respond with ok". 
    // We should probably have a local flag for the current active notification)
    
    // Using the imported stopNotification might be tricky if multiple events happen.
    // For simplicity, let's assume one notification cycle at a time.
    
    // We need to be able to reset stopNotification from here or in the handler.
    // Actually, let's just use the current value and the handler will set it to true.
};

export const startPolling = (bot: WASocket) => {
    // Check every hour for upcoming events in the next hour
    cron.schedule("0 * * * *", async () => {
        logger.info("Running hourly calendar check");
        try {
            const now = new Date();
            const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
            
            const events = await calendar.listUpcomingEvents();
            const immediateEvents = events.filter((event: any) => {
                const start = new Date(event.start?.dateTime || event.start?.date);
                return start >= now && start <= oneHourFromNow;
            });

            for (const event of immediateEvents) {
                logger.info(`Starting notification cycle for event: ${event.summary}`);
                startNotificationCycle(bot, event.summary);
            }
        } catch (error) {
            logger.error("Error in hourly poll: " + error);
        }
    });
};

const startNotificationCycle = async (bot: WASocket, eventSummary: string) => {
    if (!targetJid) return;

    // Reset stopNotification at start of cycle
    // Note: This is a hacky way to handle global state. 
    // Ideally we'd have a more robust session/notification manager.
    // But for a single user bot, this works.
    
    // We can't easily reset the exported 'let' from another module if it's not a property of an object.
    // Let's modify the handler to export an object.
    
    // For now, let's just try to send it.
    let count = 0;
    const interval = setInterval(async () => {
        // We'll need a way to check 'stopNotification'
        // I'll refactor the handler to use an object for state.
        
        // Importing the variable directly might not reflect changes if it's a primitive.
        // Let's use a workaround.
    }, 60000);
};
