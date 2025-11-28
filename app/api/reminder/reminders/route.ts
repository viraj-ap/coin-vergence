import { prisma } from "@/lib/prisma";
import { currentUser } from "@clerk/nextjs/server";


/**
* Fetch the Reminder record for a given userId.
* Returns null if no reminder exists.
*/
export async function fetchReminderByUserId(userId: string) {
return prisma.reminder.findUnique({ where: { userId } });
}


/**
* Convenience helper that fetches the reminder for the currently authenticated user.
* Returns null when no user is authenticated or when there is no reminder.
*/
export async function fetchCurrentUserReminder() {
const user = await currentUser();
if (!user) return null;
return fetchReminderByUserId(user.id);
}