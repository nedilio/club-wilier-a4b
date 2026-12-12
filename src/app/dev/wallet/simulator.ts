import { and, asc, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { buildApplePass, type ApplePassUser } from "@/lib/wallet/apple";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

/**
 * El simulador muestra socios de la base local y firma pases, así que solo
 * responde en `next dev` y desde este computador. La revisión del host es
 * necesaria porque el servidor local se suele publicar con un túnel de
 * Cloudflare para probar el pase en un iPhone.
 */
export function isSimulatorAllowed(headers: Headers) {
  if (process.env.NODE_ENV !== "development") return false;
  if (headers.has("cf-ray") || headers.has("cf-connecting-ip")) return false;
  const hostname = (headers.get("host") ?? "").replace(/:\d+$/, "");
  return LOCAL_HOSTS.includes(hostname);
}

/** Los mensajes del simulador llevan prefijo para poder borrarlos después. */
export const SIMULATOR_MESSAGE_PREFIX = "[Simulador] ";

const SAMPLE_USER: ApplePassUser = {
  rut: "99999901-8",
  firstName: "Camila",
  lastName: "Demo",
  clubWilierNumber: "9001",
  membershipName: "Wilier privilege club",
  qrToken: "0".repeat(64),
};

export interface SimulatorParams {
  rut?: string;
  membership?: string;
  message?: string;
}

/** Socios de la base local que pueden tener pase. */
export async function listMembers(): Promise<ApplePassUser[]> {
  const members = await db
    .select({
      rut: schema.users.rut,
      firstName: schema.users.firstName,
      lastName: schema.users.lastName,
      clubWilierNumber: schema.users.clubWilierNumber,
      membershipName: schema.users.membershipName,
      qrToken: schema.users.qrToken,
    })
    .from(schema.users)
    .where(
      and(
        isNotNull(schema.users.clubWilierNumber),
        isNotNull(schema.users.qrToken),
      ),
    )
    .orderBy(asc(schema.users.firstName));

  return members.map((member) => ({
    ...member,
    clubWilierNumber: member.clubWilierNumber!,
  }));
}

/** Socio elegido con la membresía simulada. Sin RUT, usa el ficticio. */
export function resolveUser(
  members: ApplePassUser[],
  { rut, membership }: SimulatorParams,
) {
  const member = members.find((candidate) => candidate.rut === rut);
  const user = member ?? SAMPLE_USER;
  return {
    user: { ...user, membershipName: membership || user.membershipName },
    registered: Boolean(member),
  };
}

export function buildSimulatedPass(user: ApplePassUser, message?: string) {
  return buildApplePass(
    user,
    {
      passTypeId: process.env.APPLE_PASS_TYPE_ID ?? "pass.local.simulador",
      teamIdentifier: process.env.APPLE_TEAM_IDENTIFIER ?? "SIMULADOR",
    },
    message || undefined,
  );
}
