import Image from "next/image";
import { redirect } from "next/navigation";
import { Calendar, Dumbbell, Timer, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { hasServerSessionCookie } from "@/app/_lib/auth-server";
import { getWorkoutDay } from "@/app/_lib/api/fetch-generated";
import { HomeBottomNav } from "@/app/_components/home-bottom-nav";
import { ExerciseHelpButton } from "@/app/_components/exercise-help-button";
import { BackButton } from "./_components/back-button";
import { WorkoutSessionButton } from "./_components/workout-session-button";

const DEFAULT_WORKOUT_IMAGE = "/home-banner.jpg";
const ALLOWED_IMAGE_HOSTNAMES = new Set([
  "www.figma.com",
  "s3-alpha-sig.figma.com",
  "figma-alpha-api.s3.us-west-2.amazonaws.com",
  "lh3.googleusercontent.com",
]);

type WorkoutDayPageProps = {
  params: Promise<{
    planId: string;
    dayId: string;
  }>;
};

export default async function WorkoutDayPage({ params }: WorkoutDayPageProps) {
  if (!(await hasServerSessionCookie())) {
    redirect("/auth");
  }

  const { planId, dayId } = await params;
  let response;

  try {
    response = await getWorkoutDay(planId, dayId);
  } catch (error) {
    console.error("Falha ao buscar o dia de treino.", error);
  }

  if (response?.status === 401) {
    redirect("/auth");
  }

  if (!response) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-destructive">
          Nao foi possivel carregar o dia de treino.
        </p>
      </div>
    );
  }

  if (response.status !== 200) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">
          Dia de treino nao encontrado.
        </p>
      </div>
    );
  }

  const workoutDay = response.data;
  const durationInMinutes = Math.ceil(
    workoutDay.estimatedDurationInSeconds / 60,
  );
  const imageSrc = (() => {
    if (!workoutDay.coverImageUrl) return DEFAULT_WORKOUT_IMAGE;

    try {
      const url = new URL(workoutDay.coverImageUrl);
      return ALLOWED_IMAGE_HOSTNAMES.has(url.hostname)
        ? workoutDay.coverImageUrl
        : DEFAULT_WORKOUT_IMAGE;
    } catch {
      return DEFAULT_WORKOUT_IMAGE;
    }
  })();

  return (
    <main className="min-h-screen bg-background pb-28 text-foreground">
      <div className="mx-auto flex w-full max-w-[390px] flex-col gap-5 px-5 pt-5">
        <section className="flex items-center justify-between">
          <BackButton />
          <h1 className="text-[18px] leading-[1.4] font-semibold">
            Treino de Hoje
          </h1>
          <div className="size-10" />
        </section>

        <section className="relative h-[200px] w-full overflow-hidden rounded-[12px]">
          <Image
            src={imageSrc}
            alt={workoutDay.name}
            fill
            preload
            sizes="(max-width: 390px) 100vw, 390px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-image-overlay via-image-overlay/50 to-transparent" />

          <div className="absolute inset-0 flex flex-col justify-between p-5 text-background">
            <Badge
              variant="secondary"
              className="w-fit gap-1 rounded-full bg-image-surface px-[10px] py-[5px] text-background backdrop-blur-[4px]"
            >
              <Calendar className="size-[14px]" strokeWidth={1.8} />
              {getWeekdayLabel(workoutDay.weekDay)}
            </Badge>

            <div className="space-y-2">
              <h2 className="text-[24px] leading-[1.05] font-semibold">
                {workoutDay.name}
              </h2>

              <div className="flex items-center gap-2 text-xs leading-[1.4] text-background/70">
                <span className="inline-flex items-center gap-1">
                  <Timer className="size-[14px]" strokeWidth={1.8} />
                  {durationInMinutes}min
                </span>
                <span className="inline-flex items-center gap-1">
                  <Dumbbell className="size-[14px]" strokeWidth={1.8} />
                  {workoutDay.exercises.length}{" "}
                  {workoutDay.exercises.length === 1 ? "exercicio" : "exercicios"}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          {workoutDay.exercises.map((exercise) => (
            <div
              key={exercise.id}
              className="rounded-[12px] border border-border bg-card px-5 py-5"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="flex-1 text-[16px] leading-[1.4] font-semibold text-foreground">
                  {exercise.name}
                </span>

                <ExerciseHelpButton exerciseName={exercise.name} />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge
                  variant="secondary"
                  className="rounded-full px-[10px] py-[5px] text-[12px] leading-none font-semibold uppercase text-muted-foreground"
                >
                  {exercise.sets} series
                </Badge>
                <Badge
                  variant="secondary"
                  className="rounded-full px-[10px] py-[5px] text-[12px] leading-none font-semibold uppercase text-muted-foreground"
                >
                  {exercise.reps} reps
                </Badge>

                {exercise.restTimeInSeconds > 0 ? (
                  <Badge
                    variant="secondary"
                    className="gap-1 rounded-full px-[10px] py-[5px] text-[12px] leading-none font-semibold uppercase text-muted-foreground"
                  >
                    <Zap className="size-[14px]" strokeWidth={1.8} />
                    {exercise.restTimeInSeconds}s
                  </Badge>
                ) : null}
              </div>
            </div>
          ))}
        </section>

        <div className="pt-1">
          <WorkoutSessionButton
            planId={planId}
            dayId={dayId}
            sessions={workoutDay.sessions}
          />
        </div>
      </div>

      <HomeBottomNav activeTab="calendar" />
    </main>
  );
}

function getWeekdayLabel(weekDay: string) {
  const weekdayLabels: Record<string, string> = {
    MONDAY: "SEGUNDA",
    TUESDAY: "TERCA",
    WEDNESDAY: "QUARTA",
    THURSDAY: "QUINTA",
    FRIDAY: "SEXTA",
    SATURDAY: "SABADO",
    SUNDAY: "DOMINGO",
  };

  return weekdayLabels[weekDay] ?? weekDay;
}
