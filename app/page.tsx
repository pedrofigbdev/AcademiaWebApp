"use client";

import { authClient } from "./_lib/auth-client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function HomePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace("/auth");
      return;
    }

    router.replace("/dashboard");
  }, [isPending, router, session]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <p className="text-sm text-muted-foreground">Carregando...</p>
    </div>
  );
}
