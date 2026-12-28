import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/jwt";
import { isGoogleWalletEnabled } from "@/lib/env";
import {
  buildGoogleWalletUrl,
  getGoogleCreds,
  getGooglePassDesign,
} from "@/lib/wallet/google";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [user] = await db
    .select({
      rut: schema.users.rut,
      firstName: schema.users.firstName,
      lastName: schema.users.lastName,
      clubWilierNumber: schema.users.clubWilierNumber,
      qrToken: schema.users.qrToken,
      membershipName: schema.users.membershipName,
    })
    .from(schema.users)
    .where(eq(schema.users.rut, session.rut));

  if (!user?.clubWilierNumber) {
    return NextResponse.json(
      { error: "Acceso restringido a socios" },
      { status: 403 },
    );
  }

  if (!getGooglePassDesign(user.membershipName)) {
    return NextResponse.json(
      { error: "Tu membresía todavía no tiene pase de Google" },
      { status: 404 },
    );
  }

  const creds = getGoogleCreds();
  if (!isGoogleWalletEnabled() || !creds) {
    return NextResponse.json(
      { error: "Servicio de wallet no configurado" },
      { status: 503 },
    );
  }

  try {
    const url = await buildGoogleWalletUrl(
      {
        firstName: user.firstName,
        lastName: user.lastName,
        rut: user.rut,
        clubWilierNumber: user.clubWilierNumber,
        qrToken: user.qrToken,
        membershipName: user.membershipName,
      },
      creds,
    );

    return NextResponse.redirect(url, 302);
  } catch (error) {
    console.error("Google Wallet error:", error);
    return NextResponse.json(
      { error: "Error al generar el pase" },
      { status: 500 },
    );
  }
}
