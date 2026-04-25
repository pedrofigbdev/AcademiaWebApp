import Link from "next/link";
import dayjs from "dayjs";
import {
  Calendar,
  ChartNoAxesColumn,
  House,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getHomeData } from "@/app/_lib/api/fetch-generated";

type HomeBottomNavProps = {
  activeTab?: "home" | "calendar" | "highlights" | "stats" | "profile";
};

export async function HomeBottomNav({ activeTab = "home" }: HomeBottomNavProps) {
  const today = dayjs().format("YYYY-MM-DD");
  let todayWorkoutHref = "#";
  const response = await getHomeData(today);

  if (response.status === 200 && response.data.todayWorkoutDay) {
    todayWorkoutHref = `/auth/workout-plans/${response.data.todayWorkoutDay.workoutPlanId}/days/${response.data.todayWorkoutDay.id}`;
  }

  return (
    <nav className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-[393px] -translate-x-1/2 items-center justify-center gap-4 rounded-t-[20px] border border-border bg-background px-4 py-4">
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

      {todayWorkoutHref !== "#" ? (
        <Button
          asChild
          variant={activeTab === "calendar" ? "secondary" : "ghost"}
          size="icon"
          aria-label="Calendario"
          className={`size-12 rounded-full ${activeTab === "calendar" ? "bg-muted text-foreground" : "text-muted-foreground"}`}
        >
          <Link href={todayWorkoutHref} scroll={false}>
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

      <Button
        type="button"
        size="icon-lg"
        disabled
        aria-label="Destaques"
        className="size-14 rounded-full opacity-100 disabled:opacity-100"
      >
        <Sparkles className="size-6" strokeWidth={2} />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled
        aria-label="Estatisticas"
        className={`size-12 rounded-full ${activeTab === "stats" ? "bg-muted text-foreground" : "text-muted-foreground opacity-100 disabled:opacity-100"}`}
      >
        <ChartNoAxesColumn className="size-6" strokeWidth={2} />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled
        aria-label="Perfil"
        className={`size-12 rounded-full ${activeTab === "profile" ? "bg-muted text-foreground" : "text-muted-foreground opacity-100 disabled:opacity-100"}`}
      >
        <UserRound className="size-6" strokeWidth={2} />
      </Button>
    </nav>
  );
}
