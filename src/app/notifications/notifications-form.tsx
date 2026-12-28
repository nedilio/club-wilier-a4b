"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Loader2Icon, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { sendPushNotification } from "./actions";
import { initialSendPushNotificationState } from "./state";

export function NotificationsForm() {
  const [state, formAction, pending] = useActionState(
    sendPushNotification,
    initialSendPushNotificationState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza el contador con el reset del form
      setCount(0);
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5">
      <FieldGroup>
        <Field data-disabled={pending || undefined} data-invalid={!!state.error}>
          <div className="flex items-baseline justify-between gap-3">
            <FieldLabel
              htmlFor="notification"
              className="text-base font-extrabold"
            >
              Mensaje
            </FieldLabel>
            <span aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
              {count} caracteres
            </span>
          </div>
          <textarea
            name="notification"
            id="notification"
            placeholder="Mensaje de la notificación"
            disabled={pending}
            aria-invalid={!!state.error}
            rows={4}
            onChange={(e) => setCount(e.target.value.length)}
            className="field min-h-32 w-full resize-y px-4 py-3 text-base disabled:cursor-not-allowed disabled:opacity-60"
          />
          <FieldDescription className="text-sm leading-6 font-medium">
            Mantén el texto corto y directo para una mejor lectura en la
            tarjeta.
          </FieldDescription>
          <FieldError className="font-medium">{state.error}</FieldError>
        </Field>
      </FieldGroup>
      <Button type="submit" size="block" disabled={pending}>
        {pending ? (
          <Loader2Icon className="size-5 animate-spin" />
        ) : (
          <>
            <SendIcon className="size-5" />
            Enviar notificación
          </>
        )}
      </Button>
      {state.success && state.message ? (
        <p aria-live="polite" className="text-sm">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
