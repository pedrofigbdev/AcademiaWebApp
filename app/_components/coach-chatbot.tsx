"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, Sparkles, X } from "lucide-react";
import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Streamdown } from "streamdown";
import { Button } from "@/components/ui/button";

const WELCOME_MESSAGES = [
  "Bem-vindo ao FIT.AI! 🎉",
  "O app que vai transformar a forma como você treina. Aqui você monta seu plano de treino personalizado, acompanha sua evolução com estatísticas detalhadas e conta com uma IA disponível 24h para te guiar em cada exercício.",
  "Tudo pensado para você alcançar seus objetivos de forma inteligente e consistente.",
  "Vamos configurar seu perfil?",
];

const SUGGESTED_MESSAGE = "Monte meu plano de treino";

function getMessageText(message: UIMessage) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

export function CoachChatbot() {
  const [input, setInput] = useState("");
  const sentInitialMessageRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [{ chat_open: isOpen, chat_initial_message: initialMessage }, setChatParams] =
    useQueryStates(
      {
        chat_open: parseAsBoolean.withDefault(false),
        chat_initial_message: parseAsString,
      },
      { history: "push", shallow: false },
    );
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/ai",
    }),
  });
  const hasMessages = messages.length > 0;
  const isBusy = status === "submitted" || status === "streaming";
  const visibleMessages = useMemo(
    () =>
      hasMessages
        ? messages
        : WELCOME_MESSAGES.map((message, index) => ({
            id: `welcome-${index}`,
            role: "assistant" as const,
            parts: [{ type: "text" as const, text: message }],
          })),
    [hasMessages, messages],
  );

  useEffect(() => {
    if (!isOpen || !initialMessage) {
      return;
    }

    if (sentInitialMessageRef.current === initialMessage) {
      return;
    }

    sentInitialMessageRef.current = initialMessage;
    void sendMessage({ text: initialMessage }).then(() => {
      void setChatParams({ chat_initial_message: null });
    });
  }, [initialMessage, isOpen, sendMessage, setChatParams]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [visibleMessages, status]);

  const closeChat = () => {
    void setChatParams({
      chat_open: false,
      chat_initial_message: null,
    });
  };

  const sendTextMessage = (message: string) => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || isBusy) {
      return;
    }

    setInput("");
    void sendMessage({ text: trimmedMessage });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendTextMessage(input);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-30 flex justify-center bg-background text-foreground">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Coach AI"
        className="relative flex h-dvh w-full max-w-[393px] flex-col bg-background"
      >
        <header className="flex items-center justify-between border-b border-border p-5">
          <div className="flex items-center gap-2">
            <div className="flex size-[44px] items-center justify-center rounded-full border border-primary/8 bg-primary/8 text-primary">
              <Sparkles className="size-[18px]" strokeWidth={2} />
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-[16px] leading-[1.05] font-semibold">
                Coach AI
              </h2>
              <div className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-online" />
                <span className="text-xs leading-[1.15] text-primary">
                  Online
                </span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Fechar chat"
            className="rounded-full"
            onClick={closeChat}
          >
            <X className="size-5" />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto pb-[98px]">
          <div className="flex flex-col gap-3 px-5 pt-5">
            {visibleMessages.map((message) => {
              const isUserMessage = message.role === "user";
              const messageText = getMessageText(message as UIMessage);

              return (
                <div
                  key={message.id}
                  className={`flex ${isUserMessage ? "justify-end pl-10" : "justify-start pr-10"}`}
                >
                  <div
                    className={`max-w-full rounded-[12px] p-3 text-sm leading-[1.4] ${isUserMessage ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
                  >
                    {isUserMessage ? (
                      messageText
                    ) : (
                      <Streamdown
                        animated
                        isAnimating={status === "streaming"}
                        className="prose-p:m-0"
                      >
                        {messageText}
                      </Streamdown>
                    )}
                  </div>
                </div>
              );
            })}

            {!hasMessages ? (
              <div className="flex justify-end pl-10 pt-[50px]">
                <Button
                  type="button"
                  className="h-auto rounded-[12px] p-3 text-sm font-normal leading-[1.4]"
                  onClick={() => sendTextMessage(SUGGESTED_MESSAGE)}
                >
                  {SUGGESTED_MESSAGE}
                </Button>
              </div>
            ) : null}

            {status === "submitted" ? (
              <div className="flex justify-start pr-10">
                <div className="rounded-[12px] bg-secondary p-3 text-sm leading-[1.4] text-muted-foreground">
                  Pensando...
                </div>
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>
        </div>

        <form
          className="absolute bottom-0 left-0 flex w-full items-center gap-2 border-t border-border bg-background p-5"
          onSubmit={handleSubmit}
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">Digite sua mensagem</span>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Digite sua mensagem"
              disabled={isBusy}
              className="h-[42px] w-full rounded-full border border-secondary bg-secondary px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-70"
            />
          </label>
          <Button
            type="submit"
            size="icon"
            aria-label="Enviar mensagem"
            disabled={isBusy || input.trim().length === 0}
            className="size-[42px] rounded-full"
          >
            <ArrowUp className="size-5" strokeWidth={2} />
          </Button>
        </form>
      </section>
    </div>
  );
}
