import type { Metadata } from "next";
import { Suspense } from "react";
import { AppProviders } from "@/app/_components/app-providers";
import { CoachChatbot } from "@/app/_components/coach-chatbot";
import "./globals.css";

export const metadata: Metadata = {
  title: "FIT.AI",
  description: "Aplicativo de treino com autenticação integrada.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AppProviders>
          {children}
          <Suspense fallback={null}>
            <CoachChatbot />
          </Suspense>
        </AppProviders>
      </body>
    </html>
  );
}
