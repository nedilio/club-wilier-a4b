"use client";

import { useState } from "react";

interface LogEntry {
  id: number;
  action: string;
  request: string;
  status: number;
  detail: string;
}

interface DevicePanelProps {
  serialNumber: string;
  authToken: string;
  passTypeId: string;
}

const DEVICE_ID = "simulador-local";
const buttonClass =
  "rounded-lg bg-neutral-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40";

/** Hace de iPhone contra las rutas reales de PassKit en `/api/wallet/apple/v1`. */
export function DevicePanel({
  serialNumber,
  authToken,
  passTypeId,
}: DevicePanelProps) {
  const [log, setLog] = useState<LogEntry[]>([]);
  const [message, setMessage] = useState("Salida el sábado a las 8:00");
  const [lastModified, setLastModified] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const api = "/api/wallet/apple/v1";
  const serial = encodeURIComponent(serialNumber);
  const registrations = `${api}/devices/${DEVICE_ID}/registrations/${passTypeId}`;
  const authorization = { Authorization: `ApplePass ${authToken}` };

  async function call(
    action: string,
    url: string,
    init: RequestInit = {},
    describe?: (response: Response) => Promise<string> | string,
  ) {
    setBusy(true);
    try {
      const response = await fetch(url, { cache: "no-store", ...init });
      const detail = describe
        ? await describe(response)
        : (await response.text()) || "sin contenido";
      setLog((entries) => [
        {
          id: entries.length,
          action,
          request: `${init.method ?? "GET"} ${url}`,
          status: response.status,
          detail,
        },
        ...entries,
      ]);
    } catch (error) {
      setLog((entries) => [
        {
          id: entries.length,
          action,
          request: `${init.method ?? "GET"} ${url}`,
          status: 0,
          detail: String(error),
        },
        ...entries,
      ]);
    } finally {
      setBusy(false);
    }
  }

  const register = () =>
    call("Agregar a Wallet", `${registrations}/${serial}`, {
      method: "POST",
      headers: { ...authorization, "Content-Type": "application/json" },
      body: JSON.stringify({ pushToken: "simulador-sin-push" }),
    });

  const sendMessage = () =>
    call("Nuevo mensaje del club", "/api/dev/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });

  const download = () =>
    call(
      "Bajar el pase",
      `${api}/passes/${passTypeId}/${serial}`,
      {
        headers: {
          ...authorization,
          ...(lastModified ? { "If-Modified-Since": lastModified } : {}),
        },
      },
      async (response) => {
        if (response.status === 304) return "Sin cambios desde la última bajada";
        if (!response.ok) return response.text();
        const modified = response.headers.get("last-modified");
        setLastModified(modified);
        const { size } = await response.blob();
        return `Pase firmado de ${Math.round(size / 1024)} KB, modificado ${modified}`;
      },
    );

  const unregister = async () => {
    await call("Quitar de Wallet", `${registrations}/${serial}`, {
      method: "DELETE",
      headers: authorization,
    });
    await call("Borrar mensajes del simulador", "/api/dev/wallet", {
      method: "DELETE",
    });
    setLastModified(null);
  };

  return (
    <section className="max-w-2xl space-y-4">
      <h2 className="text-lg font-semibold">Dispositivo simulado</h2>
      <p className="text-sm text-neutral-600">
        Hace las mismas peticiones que un iPhone a las rutas reales. Al quitar el
        pase se borran el dispositivo y los mensajes de prueba.
      </p>
      <label className="block text-sm font-semibold">
        Mensaje del club
        <input
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 font-normal"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={busy} onClick={register}>
          1. Agregar a Wallet
        </button>
        <button type="button" className={buttonClass} disabled={busy || !message.trim()} onClick={sendMessage}>
          2. Enviar mensaje
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={busy}
          onClick={() => call("Buscar cambios", registrations)}
        >
          3. Buscar cambios
        </button>
        <button type="button" className={buttonClass} disabled={busy} onClick={download}>
          4. Bajar el pase
        </button>
        <button type="button" className={buttonClass} disabled={busy} onClick={unregister}>
          5. Quitar de Wallet
        </button>
      </div>
      <ol aria-live="polite" className="space-y-2">
        {log.map((entry) => (
          <li key={entry.id} className="rounded-lg bg-white p-3 text-sm shadow">
            <div className="flex justify-between gap-3 font-semibold">
              <span>{entry.action}</span>
              <span
                className={
                  entry.status === 0 || entry.status >= 400
                    ? "text-red-700"
                    : "text-green-800"
                }
              >
                {entry.status || "error"}
              </span>
            </div>
            <div className="font-mono text-xs break-all text-neutral-500">
              {entry.request}
            </div>
            <div className="mt-1 break-all text-neutral-700">{entry.detail}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
