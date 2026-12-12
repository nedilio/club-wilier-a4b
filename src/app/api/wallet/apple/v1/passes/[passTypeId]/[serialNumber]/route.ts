import { db, schema } from "@/db";
import { generateApplePass } from "@/lib/wallet/apple";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getAppleCerts } from "../../../../route";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ passTypeId: string; serialNumber: string }> },
) {
  const { passTypeId, serialNumber } = await params;
  const authHeader = req.headers.get("authorization");

  if (passTypeId !== process.env.APPLE_PASS_TYPE_ID) {
    return NextResponse.json(
      { error: "Invalid pass type identifier" },
      { status: 404 },
    );
  }

  const [registration] = await db
    .select()
    .from(schema.walletRegistrations)
    .where(eq(schema.walletRegistrations.serialNumber, serialNumber));

  const requestToken = authHeader?.replace("ApplePass ", "");

  if (!registration || requestToken !== registration.authToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.rut, serialNumber));

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const certs = getAppleCerts();

  if (!certs) {
    return NextResponse.json(
      { error: "Servicio de wallet no configurado" },
      { status: 503 },
    );
  }
  const message = await db.query.notifications.findFirst({
    orderBy: (notifications, { desc }) => [desc(notifications.createdAt)],
  });

  const notificationMessage =
    message?.message ?? "Bienvenidos al club Wilier de All4Bikers";
  // El pase cambia con un nuevo mensaje o cuando se actualizan los datos del
  // usuario (p. ej. resync de membresía en el login).
  const lastModified = new Date(
    Math.max(message?.createdAt.getTime() ?? 0, user.updatedAt.getTime()),
  );
  // Las fechas HTTP no llevan milisegundos: sin esto nunca coincidirían con el
  // If-Modified-Since que devuelve el dispositivo.
  lastModified.setUTCMilliseconds(0);
  const ifModifiedSince = req.headers.get("if-modified-since");
  if (ifModifiedSince) {
    const lastModifiedDate = new Date(ifModifiedSince);
    if (lastModifiedDate >= lastModified) {
      return new NextResponse(null, { status: 304 });
    }
  }

  const passBuffer = await generateApplePass(
    {
      firstName: user.firstName,
      lastName: user.lastName,
      rut: user.rut,
      clubWilierNumber: user.clubWilierNumber!,
      membershipName: user.membershipName,
      qrToken: user.qrToken,
    },
    certs,
    notificationMessage,
  );

  return new NextResponse(new Uint8Array(passBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Last-Modified": lastModified.toUTCString(),
    },
  });
}
