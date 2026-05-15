import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import { ForbiddenError, NotFoundError } from "@/app/_lib/errors";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  dayId: z.string().uuid(),
});

export async function GET(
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
    const workoutDay = await prisma.workoutDay.findUnique({
      where: {
        id: parsedParams.data.dayId,
        workoutPlanId: parsedParams.data.id,
      },
      include: {
        workoutPlan: true,
        exercises: {
          orderBy: {
            order: "asc",
          },
        },
        sesions: {
          orderBy: {
            startedAt: "desc",
          },
        },
      },
    });

    if (!workoutDay) {
      throw new NotFoundError("Workout day not found");
    }

    if (workoutDay.workoutPlan.userId !== user.id) {
      throw new ForbiddenError("You don't have permission to access this workout day");
    }

    return Response.json({
      id: workoutDay.id,
      name: workoutDay.name,
      isRest: workoutDay.isRest,
      coverImageUrl: workoutDay.coverImageUrl,
      estimatedDurationInSeconds: workoutDay.estimatedDurationInSeconds,
      weekDay: workoutDay.weekDay,
      exercises: workoutDay.exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        order: ex.order,
        workoutDayId: ex.workoutDayId,
        sets: ex.sets,
        reps: ex.reps,
        restTimeInSeconds: ex.restTimeInSeconds,
      })),
      sessions: workoutDay.sesions.map((s) => ({
        id: s.id,
        workoutDayId: s.workoutDayId,
        startedAt: s.startedAt.toISOString(),
        ...(s.completedAt && { completedAt: s.completedAt.toISOString() }),
      })),
    });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return jsonError(404, error.message, "NOT_FOUND_ERROR");
    }

    if (error instanceof ForbiddenError) {
      return jsonError(403, error.message, "FORBIDDEN_ERROR");
    }

    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}
