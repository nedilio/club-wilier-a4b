"use server";

import { revalidatePath } from "next/cache";
import { sendAppleWalletPushNotification } from "../api/wallet/apple/push/push";
import { type SendPushNotificationState } from "./state";
import { authorizeNotifications } from "@/lib/auth/admin";

export async function sendPushNotification(
  _prevState: SendPushNotificationState,
  formData: FormData,
): Promise<SendPushNotificationState> {
  const authorization = await authorizeNotifications();
  if (!authorization.authorized) {
    return { success: false, message: "", error: authorization.error };
  }

  const notificationMessage = formData.get("notification");
  const message =
    typeof notificationMessage === "string" ? notificationMessage.trim() : "";

  if (!message) {
    return {
      success: false,
      message: "",
      error: "Ingresa un mensaje para enviar la notificacion.",
    };
  }

  const result = await sendAppleWalletPushNotification({ message });

  if (!result.success) {
    return {
      success: false,
      message: "",
      error: result.hint ?? result.error,
    };
  }

  revalidatePath("/notifications");

  return {
    success: true,
    message:
      result.environment === "simulated"
        ? `Envío simulado: en producción habría llegado a ${result.sentCount} dispositivo(s).`
        : `Notificacion enviada a ${result.sentCount} dispositivo(s).`,
    error: "",
  };
}
