import type { Metadata } from "next";
import { VerifyView } from "./verify-view";

export const metadata: Metadata = {
  title: "Verificación",
  description: "Resultado de verificación para Club All4bikers.",
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ rut?: string; membership?: string }>;
}) {
  const { rut, membership } = await searchParams;

  return <VerifyView rut={rut} membership={membership} />;
}
