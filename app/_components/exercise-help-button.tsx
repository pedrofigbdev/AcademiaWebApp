"use client";

import { CircleHelp } from "lucide-react";
import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";

type ExerciseHelpButtonProps = {
  exerciseName: string;
};

export function ExerciseHelpButton({ exerciseName }: ExerciseHelpButtonProps) {
  const [, setChatParams] = useQueryStates(
    {
      chat_open: parseAsBoolean.withDefault(false),
      chat_initial_message: parseAsString,
    },
    { history: "push", shallow: false },
  );

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={`Ajuda sobre ${exerciseName}`}
      className="size-5 rounded-full p-0 text-muted-foreground hover:bg-transparent hover:text-muted-foreground"
      onClick={() =>
        setChatParams({
          chat_open: true,
          chat_initial_message: `Quero 1 link clicavel do YouTube para aprender o exercicio ${exerciseName}. Responda no formato: Video: https://... e depois explique tecnica para iniciante e erros comuns em poucas linhas.`,
        })
      }
    >
      <CircleHelp className="size-5" strokeWidth={1.5} />
    </Button>
  );
}
