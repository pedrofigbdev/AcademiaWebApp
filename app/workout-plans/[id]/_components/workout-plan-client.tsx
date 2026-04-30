"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authClient } from "@/app/_lib/auth-client";
import { GetWorkoutId200 } from "@/app/_lib/api/fetch-generated";
import { 
  Goal, 
  CalendarDays, 
  Timer, 
  Dumbbell, 
  Zap, 
} from "lucide-react";


export function WorkoutPlanClient({ data }: { data: GetWorkoutId200 }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/auth");
    }
  }, [isPending, router, session]);

  if (isPending || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  const weekDayLabels: Record<string, string> = {
    MONDAY: "SEGUNDA",
    TUESDAY: "TERÇA",
    WEDNESDAY: "QUARTA",
    THURSDAY: "QUINTA",
    FRIDAY: "SEXTA",
    SATURDAY: "SÁBADO",
    SUNDAY: "DOMINGO",
  };

  return (
    <div className="bg-background min-h-screen flex flex-col items-center relative size-full pb-[100px] text-foreground font-sans">
    
      <div className="flex flex-col h-[296px] items-start justify-between overflow-clip pb-[40px] pt-[20px] px-[20px] relative rounded-bl-[20px] rounded-br-[20px] shrink-0 w-full max-w-md mx-auto">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none rounded-bl-[20px] rounded-br-[20px] bg-foreground">
          <Image
            src="/workouts/capaTreino.png"
            alt="Capa do Treino"
            fill
            className="object-cover"
            priority
            unoptimized
          />
          <div className="absolute inset-0 rounded-bl-[20px] rounded-br-[20px] bg-gradient-to-t from-black/80 to-transparent z-10" />
        </div>
        
        <p className="font-['Anton',sans-serif] leading-[1.15] relative shrink-0 text-[22px] text-primary-foreground uppercase whitespace-nowrap z-20">
          Fit.ai
        </p>
        
        <div className="flex items-end justify-between relative shrink-0 w-full z-20">
          <div className="flex flex-col gap-[12px] items-start relative shrink-0">
            <div className="bg-primary flex gap-[4px] items-center justify-center px-[10px] py-[5px] relative rounded-full shrink-0">
              <Goal className="size-[16px] text-primary-foreground" />
              <p className="font-semibold leading-none relative shrink-0 text-[12px] text-primary-foreground uppercase whitespace-nowrap">
                {data.name}
              </p>
            </div>
            <div className="flex flex-col items-start relative shrink-0">
              <p className="font-semibold leading-[1.05] relative shrink-0 text-[24px] text-primary-foreground whitespace-nowrap">
                Plano de Treino
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-[12px] items-center p-[20px] w-full max-w-md mx-auto">
        {data.workoutDays.map((day, index) => {
          if (day.isRest) {
            return (
              <div key={day.id} className="bg-secondary flex flex-col h-[110px] items-start justify-between p-[20px] relative rounded-[12px] shrink-0 w-full">
                <div className="flex items-center justify-center relative shrink-0">
                  <div className="backdrop-blur-[4px] bg-black/5 dark:bg-white/10 flex gap-[4px] items-center justify-center px-[10px] py-[5px] relative rounded-full shrink-0">
                    <CalendarDays className="size-[14px] text-foreground" />
                    <p className="font-semibold leading-none relative shrink-0 text-[12px] text-foreground uppercase whitespace-nowrap">
                      {weekDayLabels[day.weekDay] || day.weekDay}
                    </p>
                  </div>
                </div>
                <div className="flex gap-[8px] items-center justify-center relative shrink-0">
                  <Zap className="size-[20px] text-foreground" />
                  <div className="flex flex-col items-start relative shrink-0">
                    <p className="font-semibold leading-[1.05] relative shrink-0 text-[24px] text-foreground whitespace-nowrap">
                      Descanso
                    </p>
                  </div>
                </div>
              </div>
            );
          }

          const fallbackImages = [
            "/workouts/inferiores-1.png",
            "/workouts/superiores-1.png",
            "/workouts/inferiores-2.png",
            "/workouts/superiores-2.png",
            "/workouts/inferiores-1.png",
            "/workouts/superiores-2.png",
          ];
          const displayImage = day.coverImageUrl || fallbackImages[index % fallbackImages.length];

          return (
            <div  onClick={()=> router.push(`/workout-plans/${data.id}/days/${day.id}`)} 
            key={day.id} 
            className="flex flex-col h-[200px] items-start justify-between p-[20px] relative rounded-[12px] shrink-0 w-full overflow-hidden cursor-pointer">
              <Image
                alt={day.name}
                src={displayImage}
                fill
                className="object-cover absolute inset-0 pointer-events-none rounded-[12px]"
                unoptimized
              />
              
              
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent pointer-events-none z-0" />
              
              <div className="flex items-center justify-center relative shrink-0 z-10 border border-transparent">
                <div className="backdrop-blur-[4px] bg-white/20 flex gap-[4px] items-center justify-center px-[10px] py-[5px] relative rounded-full shrink-0">
                  <CalendarDays className="size-[14px] text-white" />
                  <p className="font-semibold leading-none relative shrink-0 text-[12px] text-white uppercase whitespace-nowrap">
                    {weekDayLabels[day.weekDay] || day.weekDay}
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col gap-[8px] items-start relative shrink-0 z-10 w-full">
                <p className="font-semibold leading-[1.05] relative shrink-0 text-[24px] text-white whitespace-nowrap truncate w-full">
                  {day.name}
                </p>
                <div className="flex gap-[8px] items-start relative shrink-0 w-full">
                  <div className="flex gap-[4px] items-center justify-center relative shrink-0">
                    <Timer className="size-[14px] text-white" />
                    <p className="text-[12px] text-white/70 whitespace-nowrap">
                      {Math.round(day.estimatedDurationInSeconds / 60)}min
                    </p>
                  </div>
                  <div className="flex gap-[4px] items-center justify-center relative shrink-0">
                    <Dumbbell className="size-[14px] text-white" />
                    <p className="text-[12px] text-white/70 whitespace-nowrap">
                      {day.exercisesCount} exercícios
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
