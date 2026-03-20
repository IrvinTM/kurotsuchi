import { format, parseISO, isSameDay } from "date-fns";

export const formatEventTime = (dateTimeStr: string | null | undefined): string => {
    if (!dateTimeStr) return "N/A";
    try {
        const date = parseISO(dateTimeStr);
        // Check if it's an all-day event (date-only string like "YYYY-MM-DD")
        const isAllDay = dateTimeStr.length === 10;
        
        if (isAllDay) {
            return format(date, "EEEE, MMMM do (All day)");
        }
        
        return format(date, "EEEE, MMMM do 'at' h:mm a");
    } catch (error) {
        return dateTimeStr;
    }
};
