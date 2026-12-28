import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { NotificationsView } from "./notifications-view";
import { redirect } from "next/navigation";
import { authorizeNotifications } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Notificaciones",
  description: "Envio y seguimiento de notificaciones para Club all4bikers.",
};

export default async function NotificationsPage() {
  const authorization = await authorizeNotifications();

  if (!authorization.authorized) {
    if (authorization.status === 503) throw new Error(authorization.error);
    redirect(authorization.status === 401 ? "/login" : "/card");
  }

  const notifications = await db
    .select()
    .from(schema.notifications)
    .orderBy(desc(schema.notifications.sentAt));

  return <NotificationsView notifications={notifications} />;
}
