import Link from "next/link";
import Image from "next/image";
import { Calendar, Dumbbell, Timer } from "lucide-react";
import type { GetHomeData200TodayWorkoutDay } from "../_lib/api/fetch-generated";

const DEFAULT_WORKOUT_IMAGE = "/home-banner.jpg";
const ALLOWED_IMAGE_HOSTNAMES = new Set([
  "www.figma.com",
  "s3-alpha-sig.figma.com",
  "figma-alpha-api.s3.us-west-2.amazonaws.com",
  "lh3.googleusercontent.com",
]);

const WEEKDAY_LABEL: Record<
  NonNullable<GetHomeData200TodayWorkoutDay>["weekDay"],
  string
> = {
  MONDAY: "SEGUNDA",
  TUESDAY: "TERCA",
  WEDNESDAY: "QUARTA",
  THURSDAY: "QUINTA",
  FRIDAY: "SEXTA",
  SATURDAY: "SABADO",
  SUNDAY: "DOMINGO",
};

type HomeWorkoutDayCardProps = {
  workoutDay: GetHomeData200TodayWorkoutDay;
};

export function HomeWorkoutDayCard({ workoutDay }: HomeWorkoutDayCardProps) {
  if (!workoutDay) {
    return (
      <div className="flex h-[200px] w-full items-end rounded-[12px] bg-foreground p-5 text-background">
        <div className="space-y-1">
          <p className="text-2xl leading-[1.05] font-semibold">
            Nenhum treino hoje
          </p>
          <p className="text-sm text-background/70">
            Seu proximo treino aparecera aqui.
          </p>
        </div>
      </div>
    );
  }

  const durationInMinutes = Math.ceil(workoutDay.estimatedDurationInSeconds / 60);
  const imageSrc = (() => {
    const coverImageUrl = workoutDay.coverImageUrl;

    if (!coverImageUrl) return DEFAULT_WORKOUT_IMAGE;

    try {
      const url = new URL(coverImageUrl);
      if (url.protocol !== "https:") {
        return DEFAULT_WORKOUT_IMAGE;
      }

      return ALLOWED_IMAGE_HOSTNAMES.has(url.hostname)
        ? coverImageUrl
        : DEFAULT_WORKOUT_IMAGE;
    } catch {
      return DEFAULT_WORKOUT_IMAGE;
    }
  })();

  return (
    <Link
      href={`/auth/workout-plans/${workoutDay.workoutPlanId}/days/${workoutDay.id}`}
      scroll={false}
      className="relative flex h-[200px] w-full flex-col justify-between overflow-hidden rounded-[12px] p-5 text-background hover:opacity-90 transition-opacity"
    >
      <Image
        src={imageSrc}
        alt={`Capa do treino ${workoutDay.name}`}
        fill
        sizes="(max-width: 767px) 100vw, (max-width: 1023px) 768px, 1024px"
        className="object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-image-overlay via-image-overlay/50 to-transparent"
      />

      <div className="relative">
        <div className="inline-flex items-center gap-1 rounded-full bg-image-surface px-[10px] py-[5px] backdrop-blur-xs">
          <Calendar className="size-[14px]" strokeWidth={1.8} />
          <span className="text-xs leading-none font-semibold">
            {WEEKDAY_LABEL[workoutDay.weekDay]}
          </span>
        </div>
      </div>

      <div className="relative space-y-2">
        <p className="text-[24px] leading-[1.05] font-semibold">
          {workoutDay.name}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-background/70">
          <span className="inline-flex items-center gap-1">
            <Timer className="size-[14px]" strokeWidth={1.8} />
            {durationInMinutes}min
          </span>
          <span className="inline-flex items-center gap-1">
            <Dumbbell className="size-[14px]" strokeWidth={1.8} />
            {workoutDay.exercisesCount} exercicios
          </span>
        </div>
      </div>
    </Link>
  );
}
