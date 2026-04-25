"use client";

import { Button } from "@/components/ui/button";
import Image from "next/image";
import { authClient } from "../_lib/auth-client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function AuthPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const loginError = submitError;

  useEffect(() => {
    if (!isPending && session) {
      router.replace("/");
    }
  }, [isPending, router, session]);

  const handleLogin = async () => {
    setIsSigningIn(true);
    setSubmitError(null);

    const callbackURL = new URL("/", window.location.origin).toString();

    const { data, error } = await authClient.signIn.social({
      provider: "google",
      callbackURL,
    });

    if (error) {
      setIsSigningIn(false);
      setSubmitError("Nao foi possivel iniciar o login com Google.");
      return;
    }

    if (!data?.url) {
      setIsSigningIn(false);
      setSubmitError("Nao foi possivel obter a URL de login do Google.");
      return;
    }

    window.location.href = data.url;
  };

  return (
    <main className="relative flex min-h-screen flex-col justify-end overflow-hidden bg-background">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-background/20" />
        <div className="absolute inset-0 overflow-hidden">
          <Image
            alt="Pessoa treinando"
            className="absolute h-full w-full object-cover opacity-70"
            src="/login-bg.png"
            fill
            preload
          />
        </div>
      </div>

      <div className="absolute top-12 left-1/2 z-10 h-[38px] w-[85px] -translate-x-1/2">
        <Image alt="Fit.ai Logo" src="/fitai-logo.svg" fill />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[402px] flex-col items-center gap-10 rounded-t-[20px] bg-primary px-5 pt-12 pb-10 lg:gap-[60px]">
        <div className="flex w-full flex-col items-center gap-6">
          <p className="w-full text-center text-[32px] leading-[1.05] font-semibold text-primary-foreground">
            O app que vai transformar a forma como voce treina.
          </p>

          <Button
            variant="secondary"
            className="flex h-[38px] w-auto items-center gap-2 rounded-[100px] px-6 shadow-sm"
            onClick={handleLogin}
            disabled={isSigningIn}
          >
            <Image
              src="/google-logo.svg"
              alt="Google logo"
              width={16}
              height={16}
            />
            <span className="text-sm font-semibold">
              {isSigningIn ? "Redirecionando..." : "Fazer login com Google"}
            </span>
          </Button>

          {loginError ? (
            <p className="text-center text-sm text-primary-foreground/80">
              {loginError}
            </p>
          ) : null}
        </div>

        <p className="whitespace-nowrap text-xs leading-[1.4] text-primary-foreground/70">
          (c)2026 FIT.AI. Todos os direitos reservados.
        </p>
      </div>
    </main>
  );
}

