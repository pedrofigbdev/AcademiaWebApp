"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BicepsFlexed,
  LogOut,
  Ruler,
  User,
  Weight,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/app/_lib/auth-client";
import { ProfileTrainingDataDialog } from "@/app/_components/profile-training-data-dialog";
import {
  getStoredProfileTrainingData,
  storeProfileTrainingData,
  type ProfileTrainingData,
} from "@/app/_lib/profile-training-data";
import { ProfileMetricCard } from "@/app/perfil/_components/profile-metric-card";

type ProfilePageContentProps = {
  userName: string;
  userImageUrl: string | null;
  trainingData: ProfileTrainingData | null;
};

const FIGMA_AVATAR_IMAGE =
  "https://www.figma.com/api/mcp/asset/ab486b4c-7419-49da-b08c-c9e114bc69cd";

const DEFAULT_TRAINING_DATA: ProfileTrainingData = {
  weightInKilograms: 78.5,
  heightInCentimeters: 178,
  bodyFatPercentage: 15,
  age: 26,
};

function formatNumber(value: number | null, fractionDigits = 0) {
  if (value === null) {
    return "--";
  }

  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: value % 1 === 0 ? 0 : fractionDigits,
  }).format(value);
}

export function ProfilePageContent({
  userName,
  userImageUrl,
  trainingData,
}: ProfilePageContentProps) {
  const router = useRouter();
  const [displayTrainingData, setDisplayTrainingData] =
    useState<ProfileTrainingData | null>(trainingData);
  const [isEditingTrainingData, setIsEditingTrainingData] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const avatarUrl = userImageUrl ?? FIGMA_AVATAR_IMAGE;
  const metrics = useMemo(
    () => [
      {
        icon: Weight,
        value: formatNumber(displayTrainingData?.weightInKilograms ?? null, 1),
        label: "Kg",
      },
      {
        icon: Ruler,
        value: formatNumber(
          displayTrainingData?.heightInCentimeters ?? null,
        ),
        label: "Cm",
      },
      {
        icon: BicepsFlexed,
        value: displayTrainingData
          ? `${formatNumber(displayTrainingData.bodyFatPercentage, 1)}%`
          : "--",
        label: "Gc",
      },
      {
        icon: User,
        value: formatNumber(displayTrainingData?.age ?? null),
        label: "Anos",
      },
    ],
    [displayTrainingData],
  );

  useEffect(() => {
    window.queueMicrotask(() => {
      setDisplayTrainingData(getStoredProfileTrainingData() ?? trainingData);
    });
  }, [trainingData]);

  const handleSaveTrainingData = (data: ProfileTrainingData) => {
    storeProfileTrainingData(data);
    setDisplayTrainingData(data);
    setIsEditingTrainingData(false);
  };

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
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[393px] flex-col bg-background pb-[108px]">
        <header className="flex h-14 items-center px-5">
          <p className="text-[22px] leading-[1.15] font-black tracking-normal uppercase">
            Fit.ai
          </p>
        </header>

        <section className="flex flex-col items-center gap-5 px-5 pt-5">
          <div className="flex w-full items-center justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative size-[52px] overflow-hidden rounded-full bg-muted">
                <Image
                  src={avatarUrl}
                  alt=""
                  fill
                  sizes="52px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <h1 className="truncate text-[18px] leading-[1.05] font-semibold">
                  {userName}
                </h1>
                <p className="text-sm leading-[1.15] text-foreground/70">
                  Plano Básico
                </p>
              </div>
            </div>
            <div className="size-11" />
          </div>

          <div className="grid w-full grid-cols-2 gap-3">
            {metrics.map((metric) => (
              <ProfileMetricCard
                key={metric.label}
                icon={metric.icon}
                value={metric.value}
                label={metric.label}
              />
            ))}
          </div>

          <Button
            type="button"
            variant="secondary"
            className="h-8 rounded-full px-4 text-sm font-semibold"
            onClick={() => setIsEditingTrainingData(true)}
          >
            Alterar dados
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="h-8 rounded-full px-4 text-base font-semibold text-destructive hover:text-destructive"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? "Saindo..." : "Sair da conta"}
            <LogOut className="size-4" strokeWidth={2} />
          </Button>
        </section>
      </div>

      {isEditingTrainingData ? (
        <ProfileTrainingDataDialog
          title="Alterar dados"
          description="Atualize seus dados de perfil quando precisar."
          submitLabel="Salvar alterações"
          initialData={displayTrainingData ?? DEFAULT_TRAINING_DATA}
          onClose={() => setIsEditingTrainingData(false)}
          onSave={handleSaveTrainingData}
        />
      ) : null}
    </main>
  );
}
