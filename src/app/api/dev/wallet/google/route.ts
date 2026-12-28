import { NextRequest, NextResponse } from "next/server";
import {
  isSimulatorAllowed,
  listMembers,
  resolveUser,
} from "@/app/dev/wallet/simulator";
import {
  buildGoogleWalletUrl,
  getGoogleCreds,
  getGooglePassDesign,
  syncLoyaltyClasses,
} from "@/lib/wallet/google";

const notFound = () => new NextResponse(null, { status: 404 });

const fail = (error: string, status: number) =>
  NextResponse.json({ success: false, error }, { status });

const missingCreds = () =>
  fail("Faltan las variables GOOGLE_WALLET_* en .env.local", 503);

/** Redirige al enlace para guardar el pase de prueba (`?rut=` o `?membership=`). */
export async function GET(request: NextRequest) {
  if (!isSimulatorAllowed(request.headers)) return notFound();

  const creds = getGoogleCreds();
  if (!creds) return missingCreds();

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const { user } = resolveUser(await listMembers(), params);
  if (!getGooglePassDesign(user.membershipName)) {
    return fail("Esa membresía no tiene pase de Google", 404);
  }
  return NextResponse.redirect(await buildGoogleWalletUrl(user, creds), 302);
}

/** Crea o actualiza en Google las clases de prueba. */
export async function POST(request: NextRequest) {
  if (!isSimulatorAllowed(request.headers)) return notFound();

  const creds = getGoogleCreds();
  if (!creds) return missingCreds();

  try {
    return NextResponse.json({
      success: true,
      classes: await syncLoyaltyClasses(creds),
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Error de Google", 502);
  }
}
