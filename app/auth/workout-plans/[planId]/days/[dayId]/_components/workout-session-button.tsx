"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { actionCompleteWorkoutSession, actionStartWorkoutSession } from "../_actions";
import type { GetWorkoutDay200SessionsItem } from "@/app/_lib/api/fetch-generated";
import { dayjs } from "@/app/_lib/dayjs";

type WorkoutSessionButtonProps = {
  planId: string;
  dayId: string;
  sessions: GetWorkoutDay200SessionsItem[];
};

export function WorkoutSessionButton({
  planId,
  dayId,
  sessions,
}: WorkoutSessionButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const todayDateKey = dayjs.utc().format("YYYY-MM-DD");

  const inProgressSession = sessions.find((session) => {
    if (!session.startedAt || session.completedAt) {
      return false;
    }

    return dayjs.utc(session.startedAt).format("YYYY-MM-DD") === todayDateKey;
  });

  const hasCompletedSession = sessions.some((session) => {
    if (!session.completedAt) {
      return false;
    }

    return dayjs.utc(session.completedAt).format("YYYY-MM-DD") === todayDateKey;
  });

  const handleStart = () => {
    startTransition(async () => {
      setSubmitError(null);
      const result = await actionStartWorkoutSession(planId, dayId);

      if (result.status !== 201) {
        setSubmitError("Nao foi possivel iniciar o treino.");
      }
    });
  };

  const handleComplete = () => {
    if (!inProgressSession) {
      return;
    }

    startTransition(async () => {
      setSubmitError(null);
      const result = await actionCompleteWorkoutSession(
        planId,
        dayId,
        inProgressSession.id,
      );

      if (result.status !== 200) {
        setSubmitError("Nao foi possivel concluir o treino.");
      }
    });
  };

  if (submitError) {
    return (
      <Button
        type="button"
        variant="outline"
        disabled
        className="h-12 w-full rounded-full border-destructive/20 text-sm font-semibold text-destructive hover:bg-background"
      >
        {submitError}
      </Button>
    );
  }

  if (hasCompletedSession && !inProgressSession) {
    return (
      <Button
        type="button"
        variant="ghost"
        disabled
        className="h-12 w-full rounded-full border border-border bg-background text-sm font-semibold text-foreground hover:bg-background"
      >
        Concluido!
      </Button>
    );
  }

  if (inProgressSession) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={handleComplete}
        disabled={isPending}
        className="h-12 w-full rounded-full border border-border bg-background text-sm font-semibold text-foreground hover:bg-accent"
      >
        {isPending ? "Processando..." : "Marcar como concluido"}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      onClick={handleStart}
      disabled={isPending}
      className="h-12 w-full rounded-full text-sm font-semibold"
    >
      {isPending ? "Iniciando..." : "Iniciar treino"}
    </Button>
  );
}
