import type { PKPass } from "passkit-generator";
import { PASS_LOGO_ASSET_PATH, getPassBackground } from "@/lib/wallet/apple";
import { createQrMatrix } from "./qr";

function Qr({ value }: { value: string }) {
  const matrix = createQrMatrix(value);
  const path = matrix
    .flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : "")),
    )
    .join("");
  const size = matrix.length + 8;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Código QR del pase"
      className="size-32"
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

interface PassPreviewProps {
  pass: PKPass;
  membershipName: string | null;
}

/** Dibuja el contenido del pase real. Es una aproximación de Apple Wallet. */
export function PassPreview({ pass, membershipName }: PassPreviewProps) {
  const { props } = pass;
  const background = getPassBackground(membershipName);
  const barcode = props.barcodes?.[0];
  const label = { color: props.labelColor };

  return (
    <div className="flex flex-wrap gap-6">
      <section aria-label="Frente" className="w-80">
        <h2 className="mb-2 text-sm font-semibold">Frente</h2>
        <div
          className="relative flex aspect-[18/25] flex-col isolate overflow-hidden rounded-2xl p-4 shadow-xl"
          style={{
            backgroundColor: props.backgroundColor,
            color: props.foregroundColor,
          }}
        >
          {/* iOS desenfoca siempre el fondo de un eventTicket. */}
          {background.image ? (
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-cover bg-center blur-[6px]"
              style={{ backgroundImage: `url("/${background.image}")` }}
            />
          ) : null}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- es el mismo archivo que va dentro del pase */}
              <img
                src={`/${background.logo ?? PASS_LOGO_ASSET_PATH}`}
                alt=""
                className="h-11 max-w-36 object-contain object-left"
              />
              {props.logoText ? (
                <span className="font-semibold">{props.logoText}</span>
              ) : null}
            </div>
            {pass.headerFields.map((field) => (
              <div key={field.key} className="text-right">
                <div className="text-[10px] font-semibold" style={label}>
                  {field.label}
                </div>
                <div className="text-lg leading-tight">{`${field.value}`}</div>
              </div>
            ))}
          </div>

          {[pass.primaryFields, pass.secondaryFields, pass.auxiliaryFields].map(
            (fields, row) => (
              <div key={row} className="mt-3 flex gap-4">
                {fields.map((field) => (
                  <div key={field.key} className="min-w-0">
                    <div className="text-[10px] font-semibold" style={label}>
                      {field.label}
                    </div>
                    <div
                      className={
                        row === 0 ? "text-2xl leading-tight" : "text-sm"
                      }
                    >
                      {`${field.value}`}
                    </div>
                  </div>
                ))}
              </div>
            ),
          )}

          {barcode ? (
            <div className="mt-auto self-center rounded-lg bg-white p-1 text-center text-black">
              <Qr value={barcode.message} />
              <div className="pb-1 text-xs">{barcode.altText}</div>
            </div>
          ) : null}
        </div>
      </section>

      <section aria-label="Reverso" className="w-80">
        <h2 className="mb-2 text-sm font-semibold">Reverso</h2>
        <dl className="divide-y divide-neutral-200 rounded-2xl bg-white px-4 shadow-xl">
          {pass.backFields.map((field) => (
            <div key={field.key} className="py-3">
              <dt className="text-sm font-semibold">{field.label}</dt>
              <dd className="text-sm break-words text-neutral-600">
                {`${field.value}`}
              </dd>
            </div>
          ))}
        </dl>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold">
            Datos técnicos
          </summary>
          <dl className="mt-2 space-y-1 break-all text-neutral-600">
            <div>Serie: {props.serialNumber}</div>
            <div>Tipo: {props.passTypeIdentifier}</div>
            <div>Servicio web: {props.webServiceURL ?? "ninguno"}</div>
            <div>QR: {barcode?.message}</div>
          </dl>
        </details>
      </section>
    </div>
  );
}
