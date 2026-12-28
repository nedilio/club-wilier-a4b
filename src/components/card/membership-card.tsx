"use client";

import { A4bIsoLogo } from "@/components/branding/a4b-iso-logo";
import { A4bLogo } from "@/components/branding/a4b-logo";
import { formatRut } from "@/lib/auth/rut";
import { cn } from "@/lib/utils";

interface MembershipCardProps {
  firstName: string;
  lastName: string;
  rut: string;
  clubWilierNumber: string | null;
}

export function MembershipCard({
  firstName,
  lastName,
  rut,
  clubWilierNumber,
}: MembershipCardProps) {
  const isMember = !!clubWilierNumber;

  return (
    <div
      className={cn(
        "flex aspect-[85.6/53.98] w-full max-w-md flex-col justify-between rounded-[14px] p-5 sm:p-6",
        isMember
          ? "bg-panel text-panel-foreground"
          : "bg-brand-gray text-black",
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <a
          href="https://www.all4bikers.cl"
          target="_blank"
          rel="noopener noreferrer"
        >
          <A4bLogo className="w-40 sm:w-48" />
        </a>
        <A4bIsoLogo alt="" className="size-10 sm:size-12" />
      </div>

      <div className="min-w-0">
        <h2 className="line-clamp-2 text-xl leading-tight font-extrabold sm:text-2xl">
          {firstName} {lastName}
        </h2>
        <p className="mt-0.5 text-sm tabular-nums">{formatRut(rut)}</p>
      </div>

      <div className="flex items-end justify-between gap-3">
        {isMember ? (
          <>
            <div>
              <p className="text-sm leading-none">Socio</p>
              <p className="mt-1 text-4xl leading-none font-extrabold tabular-nums sm:text-5xl">
                #{clubWilierNumber}
              </p>
            </div>
            <p className="flex items-center gap-2 text-sm leading-none">
              <span className="size-2.5 rounded-full bg-black" />
              Activo
            </p>
          </>
        ) : (
          <>
            <p className="max-w-44 text-sm leading-snug">
              Solicita tu membresía en nuestra tienda
            </p>
            <p className="shrink-0 bg-black px-3 py-1.5 text-xs text-white">
              No es miembro
            </p>
          </>
        )}
      </div>
    </div>
  );
}
