import dayjs from "dayjs";
import Image from "next/image";
import { Flame } from "lucide-react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getHomeData, type GetHomeData200ConsistencyByDay } from "./_lib/api/fetch-generated";
import { HomeWorkoutDayCard } from "./_components/home-workout-day-card";
import { HomeBottomNav } from "./_components/home-bottom-nav";

const HOME_BANNER_IMAGE =
  "/home-banner.jpg";

const CONSISTENCY_DAYS = [
  { key: "MONDAY", label: "S" },
  { key: "TUESDAY", label: "T" },
  { key: "WEDNESDAY", label: "Q" },
  { key: "THURSDAY", label: "Q" },
  { key: "FRIDAY", label: "S" },
  { key: "SATURDAY", label: "S" },
  { key: "SUNDAY", label: "D" },
] as const;

const CURRENT_WEEKDAY_BY_DAYJS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
] as const;

function getConsistencyStyles(
  dayKey: keyof GetHomeData200ConsistencyByDay,
  consistencyByDay: GetHomeData200ConsistencyByDay,
  currentDay: (typeof CURRENT_WEEKDAY_BY_DAYJS)[number],
) {
  const dayState = consistencyByDay[dayKey];

  if (dayState?.workoutDayCompleted) {
    return "border-primary bg-primary";
  }

  if (dayState?.workoutDayStarted) {
    return "border-primary/20 bg-primary/20";
  }

  if (dayKey === currentDay) {
    return "border-2 border-primary bg-background";
  }

  return "border border-border bg-background";
}

export default async function HomePage() {
  const today = dayjs();
  const response = await getHomeData(today.format("YYYY-MM-DD"));

  if (response.status === 401) {
    redirect("/auth");
  }

  if (response.status !== 200) {
    throw new Error(`Nao foi possivel carregar a home. Status: ${response.status}`);
  }

  const { todayWorkoutDay, workoutStreak, consistencyByDay } = response.data;
  const currentDay = CURRENT_WEEKDAY_BY_DAYJS[today.day()];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto min-h-screen w-full max-w-[393px] bg-background pb-[108px]">
        <section className="relative flex h-[296px] flex-col justify-between overflow-hidden rounded-b-[20px] px-5 pt-5 pb-10 text-primary-foreground">
          <Image
            src={HOME_BANNER_IMAGE}
            alt=""
            fill
            preload
            sizes="(max-width: 393px) 100vw, 393px"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-br from-transparent via-transparent to-image-overlay"
          />

          <div className="relative">
            <Image
              src="/fitai-logo.svg"
              alt="FIT.AI"
              width={85}
              height={38}
              className="h-[38px] w-[85px]"
            />
          </div>

          <div className="relative flex items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-4xl leading-[1.05] font-semibold">Ola, Pedro</p>
              <p className="text-sm text-primary-foreground/70">Bora treinar hoje?</p>
            </div>
            <Button
              type="button"
              className="rounded-full px-4 py-2 text-sm leading-none font-semibold"
            >
              Bora!
            </Button>
          </div>
        </section>

        <section className="px-5 pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[18px] leading-[1.4] font-semibold">
              Consistencia
            </h2>
            <Button
              type="button"
              variant="link"
              className="h-auto px-0 text-xs leading-[1.4] text-primary"
            >
              Ver historico
            </Button>
          </div>

          <div className="flex items-stretch gap-3">
            <div className="flex min-w-0 flex-1 items-center justify-between rounded-[12px] border border-border bg-card px-5 py-5">
              {CONSISTENCY_DAYS.map((day) => (
                <div key={day.key} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`size-5 rounded-[6px] ${getConsistencyStyles(
                      day.key,
                      consistencyByDay,
                      currentDay,
                    )}`}
                  />
                  <span className="text-xs leading-[1.4] text-muted-foreground">
                    {day.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center rounded-[12px] bg-streak px-5 py-2 text-streak-foreground">
              <div className="flex items-center gap-2">
                <Flame className="size-5 fill-streak-foreground text-streak-foreground" />
                <span className="text-2xl leading-[1.15] font-semibold">
                  {workoutStreak}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[18px] leading-[1.4] font-semibold">
              Treino de Hoje
            </h2>
            <Button
              type="button"
              variant="link"
              className="h-auto px-0 text-xs leading-[1.4] text-primary"
            >
              Ver treinos
            </Button>
          </div>

          <HomeWorkoutDayCard workoutDay={todayWorkoutDay} />
        </section>
      </div>

      <HomeBottomNav />
    </main>
  );
}
