import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import { ForbiddenError, NotFoundError } from "@/app/_lib/errors";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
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
      where: {
        id: parsedParams.data.id,
      },
      include: {
        workoutDays: {
          include: {
            _count: {
              select: { exercises: true },
            },
          },
        },
      },
    });

    if (!workoutPlan) {
      throw new NotFoundError("Workout plan not found");
    }

    if (workoutPlan.userId !== user.id) {
      throw new ForbiddenError("You don't have permission to access this workout plan");
    }

    return Response.json({
      id: workoutPlan.id,
      name: workoutPlan.name,
      workoutDays: workoutPlan.workoutDays.map((day) => ({
        id: day.id,
        weekDay: day.weekDay,
        name: day.name,
        isRest: day.isRest,
        coverImageUrl: day.coverImageUrl,
        estimatedDurationInSeconds: day.estimatedDurationInSeconds,
        exercisesCount: day._count.exercises,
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
