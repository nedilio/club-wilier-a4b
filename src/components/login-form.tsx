"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Loader2Icon } from "lucide-react";

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter();
  const abortControllerRef = useRef<AbortController | null>(null);
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [email, setEmail] = useState("");
  const [rut, setRut] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, rut }),
        signal: abortControllerRef.current.signal,
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Error al solicitar código");
        return;
      }

      setMessage(data.message || "Código enviado");
      setStep("otp");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rut, code: otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Código inválido");
        return;
      }

      router.push("/card");
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  const handleRutChange = (value: string) => {
    const cleaned = value.replace(/[^0-9kK]/g, "");
    if (cleaned.length < 2) {
      setRut(cleaned);
      return;
    }
    const lastChar = cleaned.slice(-1);
    const isDv = /[0-9kK]/.test(lastChar);
    const dv = isDv ? lastChar.toUpperCase() : "";
    const bodyPart = isDv ? cleaned.slice(0, -1) : cleaned;
    const body = bodyPart.replace(/\D/g, "").slice(-8);
    const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    setRut(`${formattedBody}-${dv}`);
  };

  const handleBack = () => {
    abortControllerRef.current?.abort();
    setStep("credentials");
    setOtp("");
    setError("");
    setMessage("");
    setLoading(false);
  };

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-tight font-extrabold sm:text-4xl">
          Club All4Bikers
        </h1>
        <p className="text-base text-muted-foreground">Exclusivo para socios</p>
      </div>

      {step === "credentials" ? (
        <form
          key="credentials"
          onSubmit={handleRequestOtp}
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-3">
            <input
              type="email"
              aria-label="Correo electrónico"
              autoComplete="email"
              placeholder="tu@correo.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={fieldClass}
            />
            <input
              type="text"
              aria-label="RUT"
              autoComplete="off"
              placeholder="RUT (ej: 12.345.678-9)"
              value={rut}
              onChange={(e) => handleRutChange(e.target.value)}
              maxLength={12}
              required
              className={cn(fieldClass, "tabular-nums")}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" size="block" disabled={loading}>
            {loading ? (
              <Loader2Icon className="size-5 animate-spin" />
            ) : (
              "Solicitar código"
            )}
          </Button>

          <p className="text-xs leading-5 text-muted-foreground">
            Al hacer clic en continuar, aceptas nuestros{" "}
            <a href="#" className={linkClass}>
              Términos de servicio
            </a>{" "}
            y{" "}
            <a href="#" className={linkClass}>
              Política de privacidad
            </a>
            .
          </p>
        </form>
      ) : (
        <form
          key="otp"
          onSubmit={handleVerifyOtp}
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-3">
            <p className="text-base leading-6 text-muted-foreground">
              Ingresa el código de 6 dígitos que enviamos a{" "}
              <span className="break-words text-foreground">{email}</span>
            </p>
            <input
              type="text"
              aria-label="Código de verificación"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              maxLength={6}
              required
              className={cn(
                fieldClass,
                "h-16 text-3xl font-extrabold tracking-[0.3em] tabular-nums",
              )}
            />
            {message && <p className="text-sm">{message}</p>}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              size="block"
              disabled={loading || otp.length !== 6}
            >
              {loading ? (
                <Loader2Icon className="size-5 animate-spin" />
              ) : (
                "Verificar y entrar"
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="block"
              onClick={handleBack}
            >
              Cambiar RUT o correo
            </Button>
          </div>
        </form>
      )}

      <p className="text-xs text-muted-foreground">by All4Bikers Chile</p>
    </div>
  );
}

const fieldClass = "field h-12 w-full px-4 text-base";

const linkClass = "text-foreground underline underline-offset-4";
