import { CheckIcon, InfoIcon, XIcon } from "lucide-react";
import { A4bLogo } from "@/components/branding/a4b-logo";
import { formatRut } from "@/lib/auth/rut";
import { cn } from "@/lib/utils";

function missingDataNote(hasRut: boolean, hasMembership: boolean) {
  if (!hasRut && !hasMembership)
    return "Este socio aún no tiene RUT ni membresía registrados.";
  if (!hasRut) return "Este socio aún no tiene RUT registrado.";
  if (!hasMembership) return "Este socio aún no tiene membresía registrada.";
  return null;
}

export function VerifyView({
  rut,
  membership,
}: {
  rut?: string;
  membership?: string;
}) {
  const isMember = !!membership;
  const note = missingDataNote(!!rut, isMember);
  const StatusIcon = isMember ? CheckIcon : XIcon;

  return (
    <main className="grid min-h-svh w-full grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1">
      {/* Resultado: el color de todo el bloque se lee a distancia en el mesón */}
      <section
        className={cn(
          "flex flex-col justify-between gap-12 p-6 sm:p-10 lg:p-14",
          isMember ? "bg-brand-sage text-black" : "bg-negative text-white",
        )}
      >
        <A4bLogo className="w-44 sm:w-56" />
        <div>
          <StatusIcon
            aria-hidden
            className="-ml-2 size-20 sm:size-28"
            strokeWidth={3}
          />
          <h1 className="mt-4 text-4xl leading-[1.05] font-extrabold text-balance sm:text-5xl">
            {isMember ? "Verificación exitosa" : "Cliente no es miembro"}
          </h1>
          <p className="mt-3 text-lg">
            {isMember ? "Cliente confirmado" : "Cliente no confirmado"}
          </p>
        </div>
      </section>

      {/* Resumen */}
      <section className="flex justify-center px-6 py-10 sm:p-10 md:items-center lg:p-14">
        <div className="w-full max-w-md">
          <h2 className="text-2xl leading-tight font-extrabold sm:text-3xl">
            Datos verificados
          </h2>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            La validación del código fue completada correctamente. Los datos del
            socio quedan resumidos a continuación.
          </p>

          <dl className="mt-8 divide-y border-y">
            <div className="py-5">
              <dt className="text-sm text-muted-foreground">RUT</dt>
              <dd
                className={cn(
                  "mt-1 text-2xl tabular-nums",
                  rut ? "font-extrabold" : "text-muted-foreground",
                )}
              >
                {rut ? formatRut(rut) : "No informado"}
              </dd>
            </div>
            <div className="py-5">
              <dt className="text-sm text-muted-foreground">Membresía</dt>
              <dd
                className={cn(
                  "mt-1 text-2xl",
                  isMember ? "font-extrabold" : "text-muted-foreground",
                )}
              >
                {membership || "Sin información"}
              </dd>
            </div>
          </dl>

          {note && (
            <p className="mt-5 flex items-start gap-2 text-sm leading-6 text-muted-foreground">
              <InfoIcon className="mt-1 size-4 shrink-0" />
              {note}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
