import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { redirect } from "next/navigation";
import { getStats } from "@/app/_lib/api/fetch-generated";
import { hasServerSessionCookie } from "@/app/_lib/auth-server";
import { HomeBottomNav } from "@/app/_components/home-bottom-nav";
import { Flame, Trophy, Clock, CheckCircle2 } from "lucide-react";
import { ConsistencyHeatmap } from "./_components/consistency-heatmap";

dayjs.locale("pt-br");

export default async function StatsPage() {
  if (!(await hasServerSessionCookie())) {
    redirect("/auth");
  }

  const today = dayjs();
  const from = today.subtract(2, "month").startOf("month").format("YYYY-MM-DD");
  const to = today.endOf("month").format("YYYY-MM-DD");

  let response;
  try {
    response = await getStats({ from, to });
  } catch (error) {
    console.error("Falha ao buscar estatísticas.", error);
  }

  if (response?.status === 401) {
    redirect("/auth");
  }

  const stats = response?.status === 200 ? response.data : null;
  const workoutStreak = stats?.workoutStreak ?? 0;
  const conclusionRate = Math.round((stats?.conclusionRate ?? 0) * 100);
  const totalTimeInSeconds = stats?.totalTimeInSeconds ?? 0;
  const hours = Math.floor(totalTimeInSeconds / 3600);
  const minutes = Math.floor((totalTimeInSeconds % 3600) / 60);

  const months = [
    today.subtract(2, "month").toISOString(),
    today.subtract(1, "month").toISOString(),
    today.toISOString(),
  ];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto min-h-screen w-full max-w-[393px] bg-background pb-[108px] px-5 pt-10">
        <h1 className="text-2xl font-bold mb-6">Estatísticas</h1>

        <div 
          className={`flex items-center gap-4 p-4 rounded-2xl mb-8 ${
            workoutStreak === 0 
              ? "bg-streak-none text-streak-none-foreground" 
              : "bg-streak-active text-streak-active-foreground"
          }`}
        >
          <div className="p-2 rounded-xl bg-background/50">
            <Flame className="size-6" fill="currentColor" />
          </div>
          <div>
            <p className="text-xs font-medium opacity-70">Sequência atual</p>
            <p className="text-2xl font-bold">{workoutStreak} dias</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-10">
          <div className="bg-muted/30 p-4 rounded-2xl border border-border/50">
            <Trophy className="size-5 text-primary mb-3" />
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1">Treinos concluídos</p>
            <p className="text-2xl font-bold">{stats?.completedWorkoutsCount ?? 0}</p>
          </div>
          <div className="bg-muted/30 p-4 rounded-2xl border border-border/50">
            <CheckCircle2 className="size-5 text-primary mb-3" />
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1">Taxa de conclusão</p>
            <p className="text-2xl font-bold">{conclusionRate}%</p>
          </div>
          <div className="bg-muted/30 p-4 rounded-2xl border border-border/50 col-span-2 flex items-center gap-4">
            <div className="bg-primary/10 p-2.5 rounded-xl">
              <Clock className="size-6 text-primary" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Tempo total de treino</p>
              <p className="text-2xl font-bold">
                {hours}h {minutes}m
              </p>
            </div>
          </div>
        </div>

        <ConsistencyHeatmap 
          consistencyByDay={stats?.consistencyByDay ?? {}} 
          initialMonths={months} 
        />

        <HomeBottomNav activeTab="stats" />
      </div>
    </main>
  );
}
