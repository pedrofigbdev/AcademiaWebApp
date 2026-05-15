import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import { NotFoundError } from "@/app/_lib/errors";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  dayId: z.string().uuid(),
  sessionId: z.string().uuid(),
});

const bodySchema = z.object({
  completedAt: z.string().datetime(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; dayId: string; sessionId: string }> },
) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  const parsedParams = paramsSchema.safeParse(await context.params);

  if (!parsedParams.success) {
    return jsonError(400, "Invalid params", "BAD_REQUEST");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid body", "BAD_REQUEST");
  }

  const parsedBody = bodySchema.safeParse(body);
  if (!parsedBody.success) {
    return jsonError(400, "Invalid body", "BAD_REQUEST");
  }

  try {
    const prisma = getPrisma();
    const workoutSession = await prisma.workoutSession.findFirst({
      where: {
        id: parsedParams.data.sessionId,
        workoutDayId: parsedParams.data.dayId,
        workoutDay: {
          workoutPlanId: parsedParams.data.id,
          workoutPlan: {
            userId: user.id,
          },
        },
      },
    });

    if (!workoutSession) {
      throw new NotFoundError("Workout session not found or does not belong to user");
    }

    const updatedSession = await prisma.workoutSession.update({
      where: { id: workoutSession.id },
      data: {
        completedAt: new Date(parsedBody.data.completedAt),
      },
    });

    return Response.json({
      id: updatedSession.id,
      startedAt: updatedSession.startedAt.toISOString(),
      completedAt: updatedSession.completedAt ? updatedSession.completedAt.toISOString() : "",
    });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return jsonError(404, error.message, "NOT_FOUND_ERROR");
    }

    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}
