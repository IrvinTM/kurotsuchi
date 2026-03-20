import { WASocket } from "baileys";
import { FormattedMessage } from "../utils/message";
import * as calendar from "../utils/calendar";
import { formatEventTime } from "../utils/formatter";

export let stopNotification = false;

export const setStopNotification = (value: boolean) => {
    stopNotification = value;
};

const MessageHandler = async (bot: WASocket, msg: FormattedMessage) => {
    if (!msg.content) return;

    if (msg.content.toLowerCase() === "ok") {
        stopNotification = true;
        await bot.sendMessage(msg.key.remoteJid!, { text: "Notifications stopped." });
        return;
    }

    if (msg.content === "Hi!") {
        await bot.sendMessage(msg.key.remoteJid!, { text: "Hello! This is the bot speaking!" });
    }

    if (msg.content === "!events") {
        try {
            const events = await calendar.listUpcomingEvents();
            if (events.length === 0) {
                await bot.sendMessage(msg.key.remoteJid!, { text: "No upcoming events found." });
                return;
            }

            let message = "Upcoming events:\n\n";
            events.forEach((event: any) => {
                const startStr = event.start?.dateTime || event.start?.date;
                const start = formatEventTime(startStr);
                const meetLink = event.hangoutLink ? `\n🔗 Link: ${event.hangoutLink}\n` : "";
                message += `📅 *${event.summary}*\n⏰ ${start}${meetLink}\n`;
            });

            await bot.sendMessage(msg.key.remoteJid!, { text: message });
        } catch (error) {
            console.error(error);
            await bot.sendMessage(msg.key.remoteJid!, { text: "Error fetching events." });
        }
    }

    if (msg.content === "!nextevent") {
        try {
            const events = await calendar.listUpcomingEvents("primary", 1);
            if (events.length === 0) {
                await bot.sendMessage(msg.key.remoteJid!, { text: "No upcoming events found." });
                return;
            }

            const nextEvent = events[0];
            const startStr = nextEvent.start?.dateTime || nextEvent.start?.date;
            const start = formatEventTime(startStr);
            const meetLink = nextEvent.hangoutLink ? `\n🔗 Link: ${nextEvent.hangoutLink}\n` : "";
            const message = `Next event:\n\n📅 *${nextEvent.summary}*\n⏰ ${start}${meetLink}`;

            await bot.sendMessage(msg.key.remoteJid!, { text: message });
        } catch (error) {
            console.error(error);
            await bot.sendMessage(msg.key.remoteJid!, { text: "Error fetching the next event." });
        }
    }

    if (msg.content === "!today") {
        try {
            const events = await calendar.listEventsForDay();
            if (events.length === 0) {
                await bot.sendMessage(msg.key.remoteJid!, { text: "No events found for today." });
                return;
            }

            let message = "Today's events:\n\n";
            events.forEach((event: any) => {
                const startStr = event.start?.dateTime || event.start?.date;
                const start = formatEventTime(startStr);
                const meetLink = event.hangoutLink ? `\n🔗 Link: ${event.hangoutLink}\n` : "";
                message += `📅 *${event.summary}*\n⏰ ${start}${meetLink}\n`;
            });

            await bot.sendMessage(msg.key.remoteJid!, { text: message });
        } catch (error) {
            console.error(error);
            await bot.sendMessage(msg.key.remoteJid!, { text: "Error fetching today's events." });
        }
    }
};

export default MessageHandler;

