import { google } from "googleapis";
import { logger } from "./logger";

const SCOPES = ["https://www.googleapis.com/auth/calendar"];

const getAuthClient = () => {
    logger.info("Initializing Google Calendar Auth Client");
    const credentialsJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    if (!credentialsJson) {
        logger.error("GOOGLE_SERVICE_ACCOUNT_JSON environment variable is not set");
        throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON environment variable is not set");
    }

    try {
        const credentials = JSON.parse(credentialsJson);
        return new google.auth.GoogleAuth({
            credentials,
            scopes: SCOPES,
        });
    } catch (error) {
        logger.error("Error parsing GOOGLE_SERVICE_ACCOUNT_JSON: " + error);
        throw error;
    }
};

export const listUpcomingEvents = async (calendarId: string = "tm22012@ues.edu.sv", maxResults: number = 10) => {
    logger.info(`Listing upcoming events for calendar: ${calendarId}, max results: ${maxResults}`);
    const auth = getAuthClient();
    const calendar = google.calendar({ version: "v3", auth });

    try {
        const response = await calendar.events.list({
            calendarId,
            timeMin: new Date().toISOString(),
            maxResults,
            singleEvents: true,
            orderBy: "startTime",
        });

        const events = response.data.items || [];
        logger.info(`Found ${events.length} upcoming events`);
        return events;
    } catch (error) {
        logger.error("Error in listUpcomingEvents: " + error);
        throw error;
    }
};

export const listEventsForDay = async (calendarId: string = "tm22012@ues.edu.sv", date: Date = new Date()) => {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    logger.info(`Listing events for day: ${startOfDay.toDateString()} on calendar: ${calendarId}`);
    const auth = getAuthClient();
    const calendar = google.calendar({ version: "v3", auth });

    try {
        const response = await calendar.events.list({
            calendarId,
            timeMin: startOfDay.toISOString(),
            timeMax: endOfDay.toISOString(),
            singleEvents: true,
            orderBy: "startTime",
        });

        const events = response.data.items || [];
        logger.info(`Found ${events.length} events for ${startOfDay.toDateString()}`);
        return events;
    } catch (error) {
        logger.error("Error in listEventsForDay: " + error);
        throw error;
    }
};

export const createEvent = async (calendarId: string = "tm22012@ues.edu.sv", eventDetails: any) => {
    logger.info(`Creating event in calendar: ${calendarId}`);
    const auth = getAuthClient();
    const calendar = google.calendar({ version: "v3", auth });

    try {
        const response = await calendar.events.insert({
            calendarId,
            requestBody: eventDetails,
        });

        logger.info(`Event created successfully: ${response.data.id}`);
        return response.data;
    } catch (error) {
        logger.error("Error in createEvent: " + error);
        throw error;
    }
};
