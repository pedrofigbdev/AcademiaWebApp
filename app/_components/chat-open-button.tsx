"use client";

import { Sparkles } from "lucide-react";
import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";

export function ChatOpenButton() {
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
      size="icon-lg"
      aria-label="Coach AI"
      className="size-14 rounded-full"
      onClick={() =>
        setChatParams({
          chat_open: true,
          chat_initial_message: null,
        })
      }
    >
      <Sparkles className="size-6" strokeWidth={2} />
    </Button>
  );
}
