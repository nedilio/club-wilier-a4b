import { A4bIsoLogo } from "@/components/branding/a4b-iso-logo";
import { A4bLogo } from "@/components/branding/a4b-logo";

/** Portada de marca a un lado (arriba en mobile) y el formulario al otro. */
export function LoginContainer({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh w-full grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1">
      <div className="flex min-h-52 flex-col justify-between gap-10 bg-panel p-8 text-panel-foreground sm:p-10 lg:p-14">
        <A4bIsoLogo alt="" className="size-14 md:size-20" />
        {/* Anchos limitados para que el margen cubra el área de seguridad */}
        <A4bLogo className="w-72 sm:w-88 lg:w-full lg:max-w-lg" />
      </div>
      <div className="flex justify-center px-8 py-10 sm:p-10 md:items-center lg:p-14">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </main>
  );
}
