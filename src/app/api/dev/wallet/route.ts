import { like } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppleCerts } from "@/app/api/wallet/apple/route";
import {
  SIMULATOR_MESSAGE_PREFIX,
  isSimulatorAllowed,
  listMembers,
  resolveUser,
} from "@/app/dev/wallet/simulator";
import { db, schema } from "@/db";
import { generateApplePass } from "@/lib/wallet/apple";

const notFound = () => new NextResponse(null, { status: 404 });

/** Descarga el pase simulado, firmado con los certificados locales. */
export async function GET(request: NextRequest) {
  if (!isSimulatorAllowed(request.headers)) return notFound();

  const certs = getAppleCerts();
  if (!certs) {
    return NextResponse.json(
      { success: false, error: "Faltan los certificados APPLE_* en .env.local" },
      { status: 503 },
    );
  }

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const { user } = resolveUser(await listMembers(), params);
  const pass = generateApplePass(user, certs, params.message || undefined);

  return new NextResponse(new Uint8Array(pass), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": 'attachment; filename="simulador.pkpass"',
    },
  });
}

const messageSchema = z.object({ message: z.string().trim().min(1) });

/** Guarda un mensaje como si un admin lo hubiera enviado. Nunca hace push. */
export async function POST(request: NextRequest) {
  if (!isSimulatorAllowed(request.headers)) return notFound();

  const body = messageSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { success: false, error: "Escribe un mensaje" },
      { status: 400 },
    );
  }

  await db.insert(schema.notifications).values({
    message: `${SIMULATOR_MESSAGE_PREFIX}${body.data.message}`,
  });
  return NextResponse.json({ success: true }, { status: 201 });
}

/** Borra los mensajes que creó el simulador. */
export async function DELETE(request: NextRequest) {
  if (!isSimulatorAllowed(request.headers)) return notFound();

  await db
    .delete(schema.notifications)
    .where(like(schema.notifications.message, `${SIMULATOR_MESSAGE_PREFIX}%`));
  return NextResponse.json({ success: true });
}
