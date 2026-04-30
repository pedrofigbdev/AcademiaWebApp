import { redirect } from "next/navigation";
import { hasServerSessionCookie } from "@/app/_lib/auth-server";
import { getWorkoutId } from "@/app/_lib/api/fetch-generated";
import { WorkoutPlanClient } from "./_components/workout-plan-client";
import { HomeBottomNav } from "@/app/_components/home-bottom-nav";

export default async function WorkoutPlanPage(props: { params: Promise<{ id: string }> }) {
  if (!(await hasServerSessionCookie())) {
    redirect("/auth");
  }

  const params = await props.params;

  let response;
  let hasError = false;

  try {
    response = await getWorkoutId(params.id);
  } catch {
    hasError = true;
  }

  if (hasError || !response) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-destructive">Ocorreu um erro ao carregar os dados.</p>
      </div>
    );
  }

  if (response.status === 401) {
    redirect("/auth");
  }

  if (response.status !== 200) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Plano de treino não encontrado.</p>
      </div>
    );
  }

  return (
    <>
      <WorkoutPlanClient data={response.data} />
      <HomeBottomNav activeTab="calendar" />
    </>
  );
}
