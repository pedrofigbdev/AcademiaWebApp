import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  WorkoutPlanNotActiveError,
} from "@/app/_lib/errors";
import { dayjs } from "@/app/_lib/dayjs";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  dayId: z.string().uuid(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; dayId: string }> },
) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  const parsedParams = paramsSchema.safeParse(await context.params);

  if (!parsedParams.success) {
    return jsonError(400, "Invalid params", "BAD_REQUEST");
  }

  try {
    const prisma = getPrisma();
    const workoutPlan = await prisma.workoutPlan.findUnique({
      where: { id: parsedParams.data.id },
      include: {
        workoutDays: {
          where: { id: parsedParams.data.dayId },
        },
      },
    });

    if (!workoutPlan) {
      throw new NotFoundError("Workout plan not found");
    }

    if (workoutPlan.userId !== user.id) {
      throw new ForbiddenError("Only the owner can start a session");
    }

    if (!workoutPlan.isActive) {
      throw new WorkoutPlanNotActiveError("Workout plan is not active");
    }

    if (workoutPlan.workoutDays.length === 0) {
      throw new NotFoundError("Workout day not found in this plan");
    }

    const startOfToday = dayjs.utc().startOf("day").toDate();
    const endOfToday = dayjs.utc().endOf("day").toDate();

    const activeSession = await prisma.workoutSession.findFirst({
      where: {
        workoutDayId: parsedParams.data.dayId,
        completedAt: null,
        startedAt: {
          gte: startOfToday,
          lte: endOfToday,
        },
      },
    });

    if (activeSession) {
      throw new ConflictError("Workout session already started for this day");
    }

    const session = await prisma.workoutSession.create({
      data: {
        id: crypto.randomUUID(),
        workoutDayId: parsedParams.data.dayId,
        startedAt: dayjs.utc().toDate(),
      },
    });

    return Response.json(
      {
        userWorkoutSessionId: session.id,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof NotFoundError) {
      return jsonError(404, error.message, "NOT_FOUND_ERROR");
    }

    if (error instanceof ForbiddenError) {
      return jsonError(403, error.message, "FORBIDDEN_ERROR");
    }

    if (error instanceof WorkoutPlanNotActiveError) {
      return jsonError(400, error.message, "WORKOUT_PLAN_NOT_ACTIVE_ERROR");
    }

    if (error instanceof ConflictError) {
      return jsonError(409, error.message, "CONFLICT_ERROR");
    }

    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}
