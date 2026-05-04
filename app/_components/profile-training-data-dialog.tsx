"use client";

import { X } from "lucide-react";
import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  profileTrainingDataSchema,
  type ProfileTrainingData,
} from "@/app/_lib/profile-training-data";

type ProfileTrainingDataDialogProps = {
  title: string;
  description: string;
  submitLabel: string;
  initialData: ProfileTrainingData;
  onClose: () => void;
  onSave: (data: ProfileTrainingData) => void;
};

type ProfileTrainingDataFormValues = Record<keyof ProfileTrainingData, string>;
type FieldErrors = Partial<Record<keyof ProfileTrainingData, string>>;

function toFormValues(data: ProfileTrainingData): ProfileTrainingDataFormValues {
  return {
    weightInKilograms: String(data.weightInKilograms),
    heightInCentimeters: String(data.heightInCentimeters),
    bodyFatPercentage: String(data.bodyFatPercentage),
    age: String(data.age),
  };
}

function sanitizeNumericValue(value: string, allowDecimal: boolean) {
  const normalizedValue = value.replace(",", ".");
  const digitsOnlyValue = normalizedValue.replace(/[^\d.]/g, "");

  if (!allowDecimal) {
    return digitsOnlyValue.replace(/\./g, "");
  }

  const [integerPart, ...decimalParts] = digitsOnlyValue.split(".");
  const decimalPart = decimalParts.join("");

  return decimalParts.length > 0
    ? `${integerPart}.${decimalPart}`
    : integerPart;
}

export function ProfileTrainingDataDialog({
  title,
  description,
  submitLabel,
  initialData,
  onClose,
  onSave,
}: ProfileTrainingDataDialogProps) {
  const [formValues, setFormValues] = useState(() => toFormValues(initialData));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [, setChatParams] = useQueryStates(
    {
      chat_open: parseAsBoolean.withDefault(false),
      chat_initial_message: parseAsString,
    },
    { history: "push", shallow: false },
  );

  const updateFormValue = (
    field: keyof ProfileTrainingData,
    value: string,
    allowDecimal = false,
  ) => {
    setFormValues((currentValues) => ({
      ...currentValues,
      [field]: sanitizeNumericValue(value, allowDecimal),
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

    onSave(parsedData.data);
  };

  const openBodyFatChat = () => {
    onClose();
    void setChatParams({
      chat_open: true,
      chat_initial_message:
        "Não sei meu percentual de gordura corporal. Use a IA do Gemini para me ajudar a estimar meu GC: faça as perguntas necessárias, calcule uma estimativa e retorne um valor percentual claro para eu preencher no campo GC.",
    });
  };

  return (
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
              {title}
            </h2>
            <p className="text-sm leading-[1.4] text-muted-foreground">
              {description}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Fechar"
            className="rounded-full"
            onClick={onClose}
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
              inputMode="decimal"
              min={20}
              max={400}
              step="0.1"
              value={formValues.weightInKilograms}
              onChange={(event) =>
                updateFormValue("weightInKilograms", event.target.value, true)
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
              inputMode="decimal"
              min={1}
              max={80}
              step="0.1"
              value={formValues.bodyFatPercentage}
              onChange={(event) =>
                updateFormValue("bodyFatPercentage", event.target.value, true)
              }
              aria-invalid={Boolean(fieldErrors.bodyFatPercentage)}
            />
            <Button
              type="button"
              variant="link"
              className="h-auto px-0 text-xs leading-none text-primary"
              onClick={openBodyFatChat}
            >
              não sei meu GC
            </Button>
            {fieldErrors.bodyFatPercentage ? (
              <span className="block text-xs text-destructive">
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
              onChange={(event) => updateFormValue("age", event.target.value)}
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
            {submitLabel}
          </Button>
        </form>
      </div>
    </div>
  );
}
