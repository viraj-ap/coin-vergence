// app/reminder/page.tsx
import React from "react";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ReminderForm from "@/components/reminder-form";

export default async function ReminderPage() {
//   const user = await currentUser();
  
//   if (!user) {
//     redirect("/sign-in");
//   }

//   // Check if user has completed settings wizard
//   const userSettings = await prisma.userSettings.findUnique({
//     where: { userId: user.id },
//   });
  
//   if (!userSettings) {
//     redirect("/wizard");
//   }

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col">
      <div className="container mx-auto">
        <h1 className="text-3xl font-bold mb-4">Manage Your Reminder</h1>
        <p className="mb-6 text-muted-foreground">
          Tell us your Reminders and never forget them again!
        </p>
        <ReminderForm />
      </div>
    </div>
  );
}