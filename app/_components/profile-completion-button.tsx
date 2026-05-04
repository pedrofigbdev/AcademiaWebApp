"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ProfileTrainingDataDialog } from "@/app/_components/profile-training-data-dialog";
import {
  getStoredProfileTrainingData,
  hasCompleteTrainingData,
  storeProfileTrainingData,
  type ProfileTrainingData,
} from "@/app/_lib/profile-training-data";

type ProfileCompletionButtonProps = {
  active: boolean;
  shouldAskForTrainingData: boolean;
};

const DEFAULT_FORM_VALUES: ProfileTrainingData = {
  weightInKilograms: 78.5,
  heightInCentimeters: 178,
  bodyFatPercentage: 15,
  age: 26,
};

export function ProfileCompletionButton({
  active,
  shouldAskForTrainingData,
}: ProfileCompletionButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [storedData, setStoredData] = useState<ProfileTrainingData | null>(null);
  const hasStoredData = useMemo(
    () =>
      hasCompleteTrainingData(
        storedData
          ? {
              weightInGrams: storedData.weightInKilograms * 1000,
              heightInCentimeters: storedData.heightInCentimeters,
              bodyFatPercentage: storedData.bodyFatPercentage,
              age: storedData.age,
            }
          : null,
      ),
    [storedData],
  );

  useEffect(() => {
    window.queueMicrotask(() => {
      const data = getStoredProfileTrainingData();
      setStoredData(data);
    });
  }, []);

  if (!shouldAskForTrainingData || hasStoredData) {
    return (
      <Button
        asChild
        variant={active ? "secondary" : "ghost"}
        size="icon"
        aria-label="Perfil"
        className={`size-12 rounded-full ${active ? "bg-muted text-foreground" : "text-muted-foreground"}`}
      >
        <Link href="/perfil" scroll={false}>
          <UserRound className="size-6" strokeWidth={2} />
        </Link>
      </Button>
    );
  }

  const handleSave = (data: ProfileTrainingData) => {
    storeProfileTrainingData(data);
    setStoredData(data);
    setIsOpen(false);
    router.push("/perfil");
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Perfil"
        className={`size-12 rounded-full ${active ? "bg-muted text-foreground" : "text-muted-foreground"}`}
        onClick={() => setIsOpen(true)}
      >
        <UserRound className="size-6" strokeWidth={2} />
      </Button>

      {isOpen ? (
        <ProfileTrainingDataDialog
          title="Complete seu perfil"
          description="Informe seus dados para abrir a tela de perfil."
          submitLabel="Salvar e abrir perfil"
          initialData={storedData ?? DEFAULT_FORM_VALUES}
          onClose={() => setIsOpen(false)}
          onSave={handleSave}
        />
      ) : null}
    </>
  );
}
