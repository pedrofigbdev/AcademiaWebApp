"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "../_lib/auth-client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/auth");
    }
  }, [isPending, router, session]);

  const handleSignOut = async () => {
    setIsSigningOut(true);

    const { error } = await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.replace("/auth");
        },
      },
    });

    if (error) {
      setIsSigningOut(false);
      return;
    }
  };

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Badge variant="secondary" className="w-fit">
            Login concluido
          </Badge>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              Bem-vindo, {session.user.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              Sua autenticacao com Google foi concluida com sucesso.
            </p>
          </div>
        </div>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Dados da sessao</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground">Nome</span>
              <span>{session.user.name}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground">E-mail</span>
              <span>{session.user.email}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground">Sessao</span>
              <span>{session.session.id}</span>
            </div>
          </CardContent>
        </Card>

        <div className="flex">
          <Button
            variant="outline"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? "Saindo..." : "Sair"}
          </Button>
        </div>
      </div>
    </main>
  );
}
