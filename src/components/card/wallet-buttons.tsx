"use client";

import { useEffect, useState } from "react";
import AddToAppleSVG from "./add-to-apple-svg";

type Platform = "apple" | "google" | "both" | null;

async function detectPlatform(): Promise<Platform> {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return "apple";
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome/.test(ua))
    return "apple";
  if (/Android/.test(ua)) return "google";
  return "both";
}

/** Badge oficial de Google: no modificar (brand guidelines). */
function GoogleWalletBadge() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/wallet/google-wallet-badge-es419.svg"
      alt="Agregar a la Billetera de Google"
      width={239}
      height={55}
      className="h-12 w-auto"
    />
  );
}

interface WalletButtonsProps {
  googleEnabled?: boolean;
}

export function WalletButtons({ googleEnabled = false }: WalletButtonsProps) {
  const [platform, setPlatform] = useState<Platform>(null);

  useEffect(() => {
    async function getPlatform() {
      const platform = await detectPlatform();
      setPlatform(platform);
    }
    getPlatform();
  }, []);

  // Renders null on server and before mount — prevents hydration mismatch
  if (platform === null) return null;

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {(platform === "apple" || platform === "both") && (
        <a
          href="/api/wallet/apple"
          aria-label="Agregar a Apple Wallet"
          className="block"
        >
          <AddToAppleSVG className="h-12 w-auto" />
        </a>
      )}

      {(platform === "google" || platform === "both") &&
        (googleEnabled ? (
          <a href="/api/wallet/google" className="block">
            <GoogleWalletBadge />
          </a>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div aria-disabled="true" className="pointer-events-none opacity-50">
              <GoogleWalletBadge />
            </div>
            <span className="text-xs text-muted-foreground">
              En construcción
            </span>
          </div>
        ))}
    </div>
  );
}
