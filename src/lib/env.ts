/**
 * Ambiente de ejecución. `VERCEL_ENV` solo existe en Vercel, así que todo lo que
 * corre fuera de ahí (local, tests) no es ni producción ni preview.
 */
export function isProduction() {
  return process.env.VERCEL_ENV === "production";
}

export function isPreview() {
  return process.env.VERCEL_ENV === "preview";
}

/**
 * URL pública de la app. En preview cada rama tiene su propia URL, que entrega
 * Vercel; en el resto se configura con `NEXT_PUBLIC_APP_URL`.
 */
export function getAppUrl() {
  const previewHost = process.env.VERCEL_BRANCH_URL ?? process.env.VERCEL_URL;
  if (isPreview() && previewHost) {
    return `https://${previewHost}`;
  }
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

/**
 * Solo producción avisa a los teléfonos de los socios. En local se puede activar
 * con `APPLE_PUSH_ENABLED=true`; en preview nunca.
 */
export function canSendApplePush() {
  if (isPreview()) return false;
  return isProduction() || process.env.APPLE_PUSH_ENABLED === "true";
}

/**
 * Muestra el botón de Google Wallet. Se enciende a mano con
 * `GOOGLE_WALLET_ENABLED=true` cuando las clases del ambiente ya existen en
 * Google; las credenciales por sí solas no bastan.
 */
export function isGoogleWalletEnabled() {
  return process.env.GOOGLE_WALLET_ENABLED === "true";
}
