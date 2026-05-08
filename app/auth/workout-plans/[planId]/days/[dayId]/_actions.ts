"use server";

import { revalidatePath } from "next/cache";
import dayjs from "dayjs";
import { redirect } from "next/navigation";
import { hasServerSessionCookie } from "@/app/_lib/auth-server";
import { startWorkoutSession, completeWorkoutSession } from "@/app/_lib/api/fetch-generated";

export async function actionStartWorkoutSession(planId: string, dayId: string) {
  if (!(await hasServerSessionCookie())) {
    redirect("/auth");
  }

  const result = await startWorkoutSession(planId, dayId);

  if (result.status === 401) {
    redirect("/auth");
  }

  if (result.status === 201) {
    revalidatePath(`/auth/workout-plans/${planId}/days/${dayId}`);
  }

  return result;
}

export async function actionCompleteWorkoutSession(planId: string, dayId: string, sessionId: string) {
  if (!(await hasServerSessionCookie())) {
    redirect("/auth");
  }

  const completedAt = dayjs().toISOString();
  const result = await completeWorkoutSession(planId, dayId, sessionId, { completedAt });

  if (result.status === 401) {
    redirect("/auth");
  }

  if (result.status === 200) {
    revalidatePath(`/auth/workout-plans/${planId}/days/${dayId}`);
    revalidatePath("/");
  }

  return result;
}
