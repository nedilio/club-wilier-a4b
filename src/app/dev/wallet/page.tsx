import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { MEMBERSHIP_BACKGROUNDS } from "@/lib/wallet/apple";
import { DevicePanel } from "./device-panel";
import { PassPreview } from "./pass-preview";
import {
  buildSimulatedPass,
  isSimulatorAllowed,
  listMembers,
  resolveUser,
  type SimulatorParams,
} from "./simulator";

export const metadata: Metadata = { title: "Simulador de Wallet" };

const fieldClass =
  "mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 font-normal";

export default async function WalletSimulatorPage({
  searchParams,
}: {
  searchParams: Promise<SimulatorParams>;
}) {
  if (!isSimulatorAllowed(await headers())) notFound();

  const params = await searchParams;
  const members = await listMembers();
  const { user, registered } = resolveUser(members, params);
  const pass = buildSimulatedPass(user, params.message);
  const query = new URLSearchParams({
    rut: params.rut ?? "",
    membership: params.membership ?? "",
    message: params.message ?? "",
  });

  return (
    <main className="relative z-10 min-h-screen space-y-10 bg-neutral-100 p-6 text-neutral-900">
      <header>
        <h1 className="text-2xl font-semibold">Simulador de Wallet</h1>
        <p className="text-sm text-neutral-600">
          Solo en local. Es una aproximación: Apple decide el tamaño y la
          posición final.
        </p>
      </header>

      <form className="grid max-w-2xl gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Socio
          <select name="rut" defaultValue={params.rut ?? ""} className={fieldClass}>
            <option value="">Socio ficticio</option>
            {members.map((member) => (
              <option key={member.rut} value={member.rut}>
                {member.firstName} {member.lastName}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Membresía
          <select
            name="membership"
            defaultValue={params.membership ?? ""}
            className={fieldClass}
          >
            <option value="">La del socio</option>
            {Object.keys(MEMBERSHIP_BACKGROUNDS).map((name) => (
              <option key={name}>{name}</option>
            ))}
            <option>Otra membresía</option>
          </select>
        </label>
        <label className="text-sm font-semibold sm:col-span-2">
          Última información
          <input
            name="message"
            defaultValue={params.message ?? ""}
            placeholder="Bienvenidos al club All4Bikers"
            className={fieldClass}
          />
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white">
            Ver pase
          </button>
          <a
            href={`/api/dev/wallet?${query}`}
            className="rounded-lg border border-neutral-900 px-4 py-2 text-sm font-semibold"
          >
            Descargar .pkpass
          </a>
        </div>
      </form>

      <PassPreview pass={pass} membershipName={user.membershipName} />

      {registered && process.env.APPLE_PASS_TYPE_ID ? (
        <DevicePanel
          key={user.rut}
          serialNumber={user.rut}
          authToken={user.qrToken!}
          passTypeId={process.env.APPLE_PASS_TYPE_ID}
        />
      ) : (
        <p className="max-w-2xl text-sm text-neutral-600">
          {registered
            ? "Para simular un dispositivo falta APPLE_PASS_TYPE_ID en .env.local."
            : "Para simular un dispositivo, elige un socio de tu base local."}
        </p>
      )}
    </main>
  );
}
