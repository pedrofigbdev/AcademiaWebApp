import Link from "next/link";
import dayjs from "dayjs";
import {
  Calendar,
  ChartNoAxesColumn,
  House,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasServerSessionCookie } from "@/app/_lib/auth-server";
import { getHomeData, getTrainData } from "@/app/_lib/api/fetch-generated";
import { hasCompleteTrainingData } from "@/app/_lib/profile-training-data";
import { ProfileCompletionButton } from "@/app/_components/profile-completion-button";
import { ChatOpenButton } from "@/app/_components/chat-open-button";

type HomeBottomNavProps = {
  activeTab?: "home" | "calendar" | "highlights" | "stats" | "profile";
  calendarHref?: string;
};

export async function HomeBottomNav({
  activeTab = "home",
  calendarHref: calendarHrefProp,
}: HomeBottomNavProps) {
  const today = dayjs().format("YYYY-MM-DD");
  let calendarHref = calendarHrefProp ?? "#";
  const hasSession = calendarHrefProp ? true : await hasServerSessionCookie();
  let shouldAskForTrainingData = hasSession;

  if (!calendarHrefProp && hasSession) {
    const response = await getHomeData(today);

    if (response.status === 200) {
      const planId =
        response.data.activeWorkoutPlanId ||
        response.data.todayWorkoutDay?.workoutPlanId;

      if (planId) {
        calendarHref = `/workout-plans/${planId}`;
      }
    }
  }

  if (hasSession) {
    try {
      const trainingDataResponse = await getTrainData();
      shouldAskForTrainingData =
        trainingDataResponse.status === 200 &&
        !hasCompleteTrainingData(trainingDataResponse.data);
    } catch (error) {
      console.error("Falha ao buscar dados de perfil.", error);
    }
  }

  return (
    <nav className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-screen-sm -translate-x-1/2 items-center justify-center gap-3 rounded-t-[20px] border border-border bg-background px-4 py-4 md:max-w-3xl md:gap-5 md:px-6 lg:max-w-5xl lg:gap-6 lg:px-8">
      <Button
        asChild
        variant={activeTab === "home" ? "secondary" : "ghost"}
        size="icon"
        className={`size-12 rounded-full ${activeTab === "home" ? "bg-muted text-foreground" : "text-muted-foreground"}`}
      >
        <Link href="/" scroll={false} aria-label="Home">
          <House className="size-6" strokeWidth={2} />
        </Link>
      </Button>

      {calendarHref !== "#" ? (
        <Button
          asChild
          variant={activeTab === "calendar" ? "secondary" : "ghost"}
          size="icon"
          aria-label="Calendario"
          className={`size-12 rounded-full ${activeTab === "calendar" ? "bg-muted text-foreground" : "text-muted-foreground"}`}
        >
          <Link href={calendarHref} scroll={false}>
            <Calendar className="size-6" strokeWidth={2} />
          </Link>
        </Button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled
          aria-label="Calendario"
          className="size-12 rounded-full text-muted-foreground opacity-100 disabled:opacity-100"
        >
          <Calendar className="size-6" strokeWidth={2} />
        </Button>
      )}

      <ChatOpenButton />

      <Button
        asChild
        variant={activeTab === "stats" ? "secondary" : "ghost"}
        size="icon"
        aria-label="Estatisticas"
        className={`size-12 rounded-full ${activeTab === "stats" ? "bg-muted text-foreground" : "text-muted-foreground"}`}
      >
        <Link href="/stats" scroll={false}>
          <ChartNoAxesColumn className="size-6" strokeWidth={2} />
        </Link>
      </Button>

      <ProfileCompletionButton
        active={activeTab === "profile"}
        shouldAskForTrainingData={shouldAskForTrainingData}
      />
    </nav>
  );
}
