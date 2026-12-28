import { SignJWT } from "jose";
import { createPrivateKey } from "node:crypto";
import { maskRut } from "@/lib/auth/rut";
import { getAppUrl, isGoogleWalletEnabled, isProduction } from "@/lib/env";

const GOOGLE_WALLET_SAVE_URL = "https://pay.google.com/gp/v/save";
const GOOGLE_WALLET_API_URL =
  "https://walletobjects.googleapis.com/walletobjects/v1";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_WALLET_SCOPE =
  "https://www.googleapis.com/auth/wallet_object.issuer";

/**
 * Google descarga las imágenes desde sus servidores, así que la URL debe ser
 * pública: no sirven `localhost` ni un preview protegido.
 */
const DEFAULT_ASSETS_URL = "https://club.all4bikers.cl";

export interface GoogleWalletUser {
  firstName: string;
  lastName: string;
  rut: string;
  clubWilierNumber: string;
  qrToken: string | null;
  membershipName: string | null;
}

export interface GoogleCreds {
  issuerId: string;
  serviceAccountEmail: string;
  privateKeyPem: string;
}

export interface GooglePassDesign {
  /** Parte del id de la clase en Google. No cambiar: las clases no se borran. */
  slug: string;
  programName: string;
  hexBackgroundColor: string;
  /** Cuadrado y opaco: Google lo recorta en círculo. Relativo a `public/`. */
  logo: string;
  /** Imagen principal de 1032x812, relativa a `public/`. */
  hero: string;
}

/** Diseño por nombre de membresía (texto exacto del atributo 29 de BSale). */
export const GOOGLE_PASS_DESIGNS: Record<string, GooglePassDesign> = {
  "Team Black": {
    slug: "team_black",
    programName: "Team Black",
    hexBackgroundColor: "#000000",
    logo: "wallet/google/team-black-logo.png",
    hero: "wallet/google/team-black-hero.png",
  },
  "Cycling Adventure": {
    slug: "cycling_adventure",
    programName: "Cycling Adventure",
    hexBackgroundColor: "#1c1c1a",
    logo: "wallet/google/cycling-adventure-logo.png",
    hero: "wallet/google/cycling-adventure-hero.png",
  },
  "Wilier Privilege Club": {
    slug: "wilier_privilege",
    programName: "Wilier Privilege Club",
    hexBackgroundColor: "#121c2b",
    logo: "wallet/google/wilier-privilege-logo.png",
    hero: "wallet/google/wilier-privilege-hero.png",
  },
};

const normalizeName = (name: string) => name.trim().toLowerCase();

export function getGooglePassDesign(
  membershipName: string | null,
): GooglePassDesign | null {
  if (!membershipName) return null;
  const target = normalizeName(membershipName);
  const match = Object.entries(GOOGLE_PASS_DESIGNS).find(
    ([name]) => normalizeName(name) === target,
  );
  return match?.[1] ?? null;
}

export function getGoogleCreds(): GoogleCreds | null {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID;
  const serviceAccountEmail = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL;
  const privateKeyBase64 =
    process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (!issuerId || !serviceAccountEmail || !privateKeyBase64) return null;

  return {
    issuerId,
    serviceAccountEmail,
    privateKeyPem: Buffer.from(privateKeyBase64, "base64").toString("utf-8"),
  };
}

/** Si el socio puede guardar su pase: botón encendido, diseño y credenciales. */
export function canSaveGooglePass(membershipName: string | null) {
  return (
    isGoogleWalletEnabled() &&
    getGooglePassDesign(membershipName) !== null &&
    getGoogleCreds() !== null
  );
}

export type GoogleWalletEnvironment = "production" | "preview";

/** Local y preview comparten clases de prueba; solo producción usa las reales. */
const currentEnvironment = (): GoogleWalletEnvironment =>
  isProduction() ? "production" : "preview";

const getClassId = (
  design: GooglePassDesign,
  issuerId: string,
  environment: GoogleWalletEnvironment,
) => `${issuerId}.clubwilier_${design.slug}_${environment}`;

export function buildLoyaltyClass(
  design: GooglePassDesign,
  issuerId: string,
  environment = currentEnvironment(),
) {
  const assetsUrl = (
    process.env.GOOGLE_WALLET_ASSETS_URL || DEFAULT_ASSETS_URL
  ).replace(/\/$/, "");
  const image = (path: string, description: string) => ({
    sourceUri: { uri: `${assetsUrl}/${path}` },
    contentDescription: {
      defaultValue: { language: "es-419", value: description },
    },
  });

  return {
    id: getClassId(design, issuerId, environment),
    issuerName: "All4Bikers",
    programName: design.programName,
    programLogo: image(design.logo, `Logo ${design.programName}`),
    heroImage: image(design.hero, design.programName),
    hexBackgroundColor: design.hexBackgroundColor,
    accountNameLabel: "Nombre",
    accountIdLabel: "Socio",
    // Google la aprueba sola. Una clase DRAFT no puede tener pases.
    reviewStatus: "UNDER_REVIEW",
  };
}

export function buildLoyaltyObject(
  user: GoogleWalletUser,
  design: GooglePassDesign,
  issuerId: string,
) {
  if (!user.qrToken) {
    throw new Error("User does not have a QR token.");
  }
  // La membresía va en el id: si el socio cambia de plan, recibe otro pase.
  const safeRut = user.rut.replace(/[^a-zA-Z0-9]/g, "_");
  const environment = currentEnvironment();

  return {
    id: `${issuerId}.clubwilier_${environment}_${design.slug}_${safeRut}`,
    classId: getClassId(design, issuerId, environment),
    state: "ACTIVE",
    accountId: `#${user.clubWilierNumber}`,
    accountName: `${user.firstName} ${user.lastName}`.toUpperCase(),
    textModulesData: [{ id: "rut", header: "RUT", body: maskRut(user.rut) }],
    barcode: {
      type: "QR_CODE",
      value: `${getAppUrl()}/api/verify/${user.qrToken}`,
      alternateText: "All4Bikers",
    },
  };
}

/** Enlace para guardar el pase. La clase ya debe existir en Google. */
export async function buildGoogleWalletUrl(
  user: GoogleWalletUser,
  creds: GoogleCreds,
): Promise<string> {
  const design = getGooglePassDesign(user.membershipName);
  if (!design) {
    throw new Error(`No Google pass design for: ${user.membershipName}`);
  }

  const jwt = await new SignJWT({
    typ: "savetowallet",
    payload: {
      loyaltyObjects: [buildLoyaltyObject(user, design, creds.issuerId)],
    },
  })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(creds.serviceAccountEmail)
    .setAudience("google")
    .setIssuedAt()
    .sign(createPrivateKey(creds.privateKeyPem));

  return `${GOOGLE_WALLET_SAVE_URL}/${jwt}`;
}

async function getAccessToken(creds: GoogleCreds): Promise<string> {
  const assertion = await new SignJWT({ scope: GOOGLE_WALLET_SCOPE })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(creds.serviceAccountEmail)
    .setAudience(GOOGLE_TOKEN_URL)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(createPrivateKey(creds.privateKeyPem));

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) {
    throw new Error(`Google token error ${response.status}`);
  }
  return (await response.json()).access_token;
}

/**
 * Crea o actualiza en Google la clase de cada membresía. Hay que correrlo al
 * cambiar un diseño, porque los enlaces solo llevan los datos del socio.
 */
export async function syncLoyaltyClasses(
  creds: GoogleCreds,
  environment = currentEnvironment(),
) {
  const token = await getAccessToken(creds);
  const request = (path: string, method: string, body?: unknown) =>
    fetch(`${GOOGLE_WALLET_API_URL}/loyaltyClass${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  const results: { id: string; reviewStatus: string }[] = [];
  for (const design of Object.values(GOOGLE_PASS_DESIGNS)) {
    const loyaltyClass = buildLoyaltyClass(
      design,
      creds.issuerId,
      environment,
    );
    const current = await request(`/${loyaltyClass.id}`, "GET");
    if (!current.ok && current.status !== 404) {
      throw new Error(`Google Wallet ${current.status}: ${await current.text()}`);
    }
    const saved = current.ok
      ? await request(`/${loyaltyClass.id}`, "PATCH", loyaltyClass)
      : await request("", "POST", loyaltyClass);
    if (!saved.ok) {
      throw new Error(`Google Wallet ${saved.status}: ${await saved.text()}`);
    }
    const { id, reviewStatus } = await saved.json();
    results.push({ id, reviewStatus });
  }
  return results;
}
