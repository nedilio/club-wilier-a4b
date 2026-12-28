"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MembershipCard } from "@/components/card/membership-card";
import { WalletButtons } from "@/components/card/wallet-buttons";
import { BellIcon, LogOutIcon } from "lucide-react";

interface User {
  rut: string;
  firstName: string;
  lastName: string;
  email: string;
  clubWilierNumber: string | null;
  membershipName: string | null;
}

interface CardViewProps {
  user: User;
  isAdmin: boolean;
  googleWalletEnabled: boolean;
}

export function CardView({
  user,
  isAdmin,
  googleWalletEnabled,
}: CardViewProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const isMember = !!user.clubWilierNumber;

  return (
    <main className="flex min-h-svh w-full justify-center px-4 py-10 sm:items-center sm:p-6">
      <div className="flex w-full max-w-md flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl leading-tight font-extrabold">
            Club All4Bikers
          </h1>
          <p className="text-base text-muted-foreground">Tu tarjeta de socio</p>
        </div>
        <MembershipCard
          firstName={user.firstName}
          lastName={user.lastName}
          rut={user.rut}
          clubWilierNumber={user.clubWilierNumber}
        />
        {isMember && <WalletButtons googleEnabled={googleWalletEnabled} />}
        {!isMember && (
          <div className="bg-panel px-5 py-4 text-panel-foreground">
            <p className="text-base font-extrabold">
              No eres socio del Club aún.
            </p>
            <p className="mt-1 text-sm">Solicita ser parte en nuestra tienda</p>
          </div>
        )}
        <div className="flex flex-col gap-3">
          {isAdmin && (
            <Button size="block" onClick={() => router.push("/notifications")}>
              <BellIcon className="size-5" />
              Centro de notificaciones
            </Button>
          )}
          <Button onClick={handleLogout} variant="outline" size="block">
            <LogOutIcon className="size-5" />
            Cerrar sesión
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">by All4Bikers Chile</p>
      </div>
    </main>
  );
}
