import { A4bLogo } from "@/components/branding/a4b-logo";
import type { Notification } from "@/db/schema";
import { NotificationsForm } from "./notifications-form";
import {
  NotificationsHistory,
  type NotificationHistoryItem,
} from "./notifications-history";

function formatNotificationDate(date: Date) {
  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Santiago",
  })
    .format(date)
    .replace(/([ap])\.\s+m\./, "$1.\u00a0m."); // que "a. m." no se parta
}

// Formato del historial: 19-05-2026, 5:50 p. m.
function formatHistoryDate(date: Date) {
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Santiago",
  }).format(date);
}

/** Espera las notificaciones ordenadas de la más reciente a la más antigua. */
export function NotificationsView({
  notifications,
}: {
  notifications: Pick<Notification, "id" | "message" | "sentAt">[];
}) {
  const latest = notifications[0];
  const historyItems: NotificationHistoryItem[] = notifications.map(
    (notification, index) => ({
      id: notification.id,
      label: `Mensaje ${notifications.length - index}`,
      message: notification.message,
      sentAtIso: notification.sentAt.toISOString(),
      sentAtLabel: formatHistoryDate(notification.sentAt),
    }),
  );

  return (
    <main className="min-h-svh pb-16">
      <header className="bg-panel text-panel-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-6 sm:gap-14 sm:px-6 sm:py-8">
          <div className="flex items-center justify-between gap-6">
            <A4bLogo className="w-36 sm:w-48" />
            <span className="text-sm">Panel admin</span>
          </div>
          <div>
            <h1 className="text-3xl leading-tight font-extrabold text-balance sm:text-5xl">
              Centro de notificaciones
            </h1>
            <p className="mt-2 max-w-xl text-base leading-7">
              Publica mensajes para las tarjetas digitales y revisa el historial
              reciente.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-8 sm:px-6 sm:pt-12">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Formulario: primero, porque es a lo que se viene */}
          <section>
            <h2 className="text-2xl leading-tight font-extrabold">
              Enviar notificación push
            </h2>
            <p className="mt-2 mb-6 text-base leading-7 text-muted-foreground">
              Escribe el mensaje que verán los socios en sus tarjetas digitales.
            </p>
            <NotificationsForm />
          </section>

          {/* Resumen */}
          <section className="grid content-start gap-px sm:grid-cols-2">
            <div className="bg-secondary p-6 text-secondary-foreground">
              <p className="text-sm">Mensajes enviados</p>
              <p className="mt-3 text-5xl leading-none font-extrabold tabular-nums">
                {notifications.length}
              </p>
            </div>
            <div className="bg-brand-gray p-6 text-black">
              <p className="text-sm">Último envío</p>
              <p className="mt-3 text-xl leading-tight font-extrabold">
                {latest ? formatNotificationDate(latest.sentAt) : "Sin envíos"}
              </p>
            </div>
            {latest && (
              <div className="bg-card p-6 text-card-foreground sm:col-span-2">
                <p className="text-sm text-muted-foreground">Último mensaje</p>
                <p className="mt-2 text-lg leading-7 break-words">
                  {latest.message}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Historial */}
        <section>
          <h2 className="text-2xl leading-tight font-extrabold">
            Notificaciones enviadas
          </h2>
          <p className="mt-2 mb-6 text-base text-muted-foreground">
            Más recientes primero
          </p>

          {historyItems.length === 0 ? (
            <div className="bg-card px-6 py-10">
              <p className="text-lg font-extrabold">Todavía no hay mensajes.</p>
              <p className="mt-2 text-base text-muted-foreground">
                El primer envío aparecerá aquí con su fecha y contenido.
              </p>
            </div>
          ) : (
            <NotificationsHistory items={historyItems} />
          )}
        </section>
      </div>
    </main>
  );
}
