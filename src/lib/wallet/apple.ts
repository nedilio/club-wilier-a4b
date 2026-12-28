import { PKPass } from "passkit-generator";
import { maskRut } from "@/lib/auth/rut";
import { A4B_ISO_LOGO_ASSET_PATH } from "@/lib/brand";
import { getAppUrl, isPreview } from "@/lib/env";
import { getImageBuffer } from "../server-utils";

export interface ApplePassUser {
  firstName: string;
  lastName: string;
  rut: string;
  clubWilierNumber: string;
  qrToken: string | null;
  membershipName: string | null;
}

export interface AppleCerts {
  wwdr: Buffer;
  signerCert: Buffer;
  signerKey: Buffer;
  signerKeyPassphrase?: string;
  passTypeId: string;
  teamIdentifier: string;
}

export type ApplePassIdentifiers = Pick<
  AppleCerts,
  "passTypeId" | "teamIdentifier"
>;

export interface PassBackground {
  /** Ruta relativa a `public/`. Si se omite, el pase usa solo `backgroundColor`. */
  image?: string;
  backgroundColor: string;
  /** Logo propio, relativo a `public/`. Si se omite, se usa el de All4Bikers. */
  logo?: string;
}

export const DEFAULT_PASS_BACKGROUND: PassBackground = {
  image: "background-pass.png",
  backgroundColor: "rgb(18, 28, 43)",
};

/**
 * Fondo del pase por nombre de membresía (texto exacto del atributo 29 de BSale,
 * guardado en `users.membershipName`). La búsqueda ignora mayúsculas. Las
 * membresías sin entrada usan el fondo por defecto.
 */
export const MEMBERSHIP_BACKGROUNDS: Record<string, PassBackground> = {
  "Wilier Privilege Club": DEFAULT_PASS_BACKGROUND,
  "Team Black": {
    image: "wallet/team-black.png",
    backgroundColor: "rgb(0, 0, 0)",
  },
  "Cycling Adventure": {
    image: "wallet/cycling-adventure.png",
    backgroundColor: "rgb(28, 28, 26)",
    logo: "wallet/cycling-adventure-logo.png",
  },
};

const normalizeName = (name: string) => name.trim().toLowerCase();

export function getPassBackground(membershipName: string | null): PassBackground {
  if (!membershipName) {
    return DEFAULT_PASS_BACKGROUND;
  }
  const target = normalizeName(membershipName);
  const match = Object.entries(MEMBERSHIP_BACKGROUNDS).find(
    ([name]) => normalizeName(name) === target,
  );
  return match?.[1] ?? DEFAULT_PASS_BACKGROUND;
}

/** Logo por defecto del pase, relativo a `public/`. */
export const PASS_LOGO_ASSET_PATH = "All4Bikers_Logo.png";

function requiresPassphrase(signerKey: Buffer) {
  return signerKey.toString("utf-8").includes("BEGIN ENCRYPTED PRIVATE KEY");
}

/** Arma el pase sin firmarlo. Lo usan el pase real y el simulador local. */
export function buildApplePass(
  user: ApplePassUser,
  { passTypeId, teamIdentifier }: ApplePassIdentifiers,
  newMessage?: string,
): PKPass {
  if (!user.qrToken) {
    throw new Error("User does not have a QR token.");
  }

  const background = getPassBackground(user.membershipName);
  const logoBuffer = getImageBuffer(background.logo ?? PASS_LOGO_ASSET_PATH);

  const files: Record<string, Buffer> = {
    "icon.png": getImageBuffer(A4B_ISO_LOGO_ASSET_PATH),
    "icon@2x.png": getImageBuffer(A4B_ISO_LOGO_ASSET_PATH),
    "icon@3x.png": getImageBuffer(A4B_ISO_LOGO_ASSET_PATH),
    "logo.png": logoBuffer,
    "logo@2x.png": logoBuffer,
  };
  if (background.logo) {
    files["logo@3x.png"] = logoBuffer;
  }
  if (background.image) {
    const backgroundBuffer = getImageBuffer(background.image);
    files["background.png"] = backgroundBuffer;
    files["background@2x.png"] = backgroundBuffer;
  }

  const appUrl = getAppUrl();
  // Wallet identifica un pase por tipo + serie. En preview la serie es distinta
  // para no reemplazar el pase real del teléfono, y sin servicio web porque
  // Apple no puede entrar a un preview protegido.
  const environmentProps = isPreview()
    ? { serialNumber: `preview-${user.rut}`, logoText: "PREVIEW" }
    : {
        serialNumber: user.rut,
        authenticationToken: user.qrToken,
        webServiceURL: `${appUrl}/api/wallet/apple`,
      };

  const pass = new PKPass(files, undefined, {
    ...environmentProps,
    passTypeIdentifier: passTypeId,
    teamIdentifier,
    organizationName: "Club All4Bikers",
    description: "Tarjeta de Socio Club All4Bikers",
    backgroundColor: background.backgroundColor,
    foregroundColor: "rgb(255, 255, 255)",
    labelColor: "rgb(150, 160, 180)",
    sharingProhibited: true,
  });

  pass.type = "eventTicket";

  pass.headerFields.push({
    key: "member",
    label: "SOCIO",
    value: `#${user.clubWilierNumber}`,
  });

  pass.primaryFields.push({
    key: "club",
    label: "Club",
    value: user?.membershipName ?? "",
  });

  pass.secondaryFields.push({
    key: "name",
    label: "NOMBRE",
    value: `${user.firstName} ${user.lastName}`.toUpperCase(),
  });

  pass.auxiliaryFields.push({
    key: "rut",
    label: "RUT",
    value: maskRut(user.rut),
  });

  pass.backFields.push({
    key: "org",
    label: "Club",
    value: "All4Bikers Chile",
  });

  pass.backFields.push({
    key: "website",
    label: "All4bikers",
    value: "https://www.all4bikers.cl",
  });

  pass.backFields.push({
    key: "updates",
    label: "Última Información",
    value: newMessage ?? "Bienvenidos al club All4Bikers",
    changeMessage: "All4Bikers: %@",
  });

  pass.setBarcodes({
    format: "PKBarcodeFormatQR",
    message: `${appUrl}/api/verify/${user.qrToken}`,
    messageEncoding: "iso-8859-1",
    altText: "All4bikers",
  });

  return pass;
}

export function generateApplePass(
  user: ApplePassUser,
  certs: AppleCerts,
  newMessage?: string,
): Buffer {
  if (requiresPassphrase(certs.signerKey) && !certs.signerKeyPassphrase) {
    throw new Error(
      "Apple private key is encrypted. Configure APPLE_PRIVATE_KEY_PASSPHRASE.",
    );
  }

  const pass = buildApplePass(user, certs, newMessage);
  pass.certificates = {
    wwdr: certs.wwdr,
    signerCert: certs.signerCert,
    signerKey: certs.signerKey,
    signerKeyPassphrase: certs.signerKeyPassphrase,
  };

  return pass.getAsBuffer();
}
