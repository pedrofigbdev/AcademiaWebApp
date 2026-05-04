"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRound, X } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getStoredProfileTrainingData,
  hasCompleteTrainingData,
  profileTrainingDataSchema,
  storeProfileTrainingData,
  type ProfileTrainingData,
} from "@/app/_lib/profile-training-data";

type ProfileCompletionButtonProps = {
  active: boolean;
  shouldAskForTrainingData: boolean;
};

type FieldErrors = Partial<Record<keyof ProfileTrainingData, string>>;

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
  const [formValues, setFormValues] =
    useState<ProfileTrainingData>(DEFAULT_FORM_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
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

      if (data) {
        setFormValues(data);
      }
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

  const updateFormValue = (
    field: keyof ProfileTrainingData,
    value: string,
  ) => {
    setFormValues((currentValues) => ({
      ...currentValues,
      [field]: Number(value),
    }));
    setFieldErrors((currentErrors) => ({ ...currentErrors, [field]: "" }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsedData = profileTrainingDataSchema.safeParse(formValues);

    if (!parsedData.success) {
      const errors: FieldErrors = {};

      for (const issue of parsedData.error.issues) {
        const fieldName = issue.path[0] as keyof ProfileTrainingData;
        errors[fieldName] = "Revise este valor.";
      }

      setFieldErrors(errors);
      return;
    }

    storeProfileTrainingData(parsedData.data);
    setStoredData(parsedData.data);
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
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-foreground/30 px-5 pb-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-training-title"
            className="w-full max-w-[353px] rounded-[20px] border border-border bg-background p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2
                  id="profile-training-title"
                  className="text-xl leading-[1.1] font-semibold"
                >
                  Complete seu perfil
                </h2>
                <p className="text-sm leading-[1.4] text-muted-foreground">
                  Informe seus dados para abrir a tela de perfil.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Fechar"
                className="rounded-full"
                onClick={() => setIsOpen(false)}
              >
                <X className="size-5" />
              </Button>
            </div>

            <form className="grid grid-cols-2 gap-3" onSubmit={handleSubmit}>
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Peso (kg)
                </span>
                <Input
                  inputMode="numeric"
                  min={20}
                  max={400}
                  step="0.1"
                  value={formValues.weightInKilograms}
                  onChange={(event) =>
                    updateFormValue("weightInKilograms", event.target.value)
                  }
                  aria-invalid={Boolean(fieldErrors.weightInKilograms)}
                />
                {fieldErrors.weightInKilograms ? (
                  <span className="text-xs text-destructive">
                    {fieldErrors.weightInKilograms}
                  </span>
                ) : null}
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Altura (cm)
                </span>
                <Input
                  inputMode="numeric"
                  min={80}
                  max={260}
                  value={formValues.heightInCentimeters}
                  onChange={(event) =>
                    updateFormValue("heightInCentimeters", event.target.value)
                  }
                  aria-invalid={Boolean(fieldErrors.heightInCentimeters)}
                />
                {fieldErrors.heightInCentimeters ? (
                  <span className="text-xs text-destructive">
                    {fieldErrors.heightInCentimeters}
                  </span>
                ) : null}
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  GC (%)
                </span>
                <Input
                  inputMode="numeric"
                  min={1}
                  max={80}
                  step="0.1"
                  value={formValues.bodyFatPercentage}
                  onChange={(event) =>
                    updateFormValue("bodyFatPercentage", event.target.value)
                  }
                  aria-invalid={Boolean(fieldErrors.bodyFatPercentage)}
                />
                {fieldErrors.bodyFatPercentage ? (
                  <span className="text-xs text-destructive">
                    {fieldErrors.bodyFatPercentage}
                  </span>
                ) : null}
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Idade
                </span>
                <Input
                  inputMode="numeric"
                  min={10}
                  max={120}
                  value={formValues.age}
                  onChange={(event) =>
                    updateFormValue("age", event.target.value)
                  }
                  aria-invalid={Boolean(fieldErrors.age)}
                />
                {fieldErrors.age ? (
                  <span className="text-xs text-destructive">
                    {fieldErrors.age}
                  </span>
                ) : null}
              </label>

              <Button
                type="submit"
                className="col-span-2 mt-2 rounded-full font-semibold"
              >
                Salvar e abrir perfil
              </Button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
