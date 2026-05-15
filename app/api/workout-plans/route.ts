import { WeekDay } from "@prisma/client";
import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import { NotFoundError } from "@/app/_lib/errors";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  active: z.preprocess((value) => {
    if (value === undefined || value === null) return undefined;
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  }, z.boolean().optional()),
});

const createBodySchema = z.object({
  name: z.string().trim().min(1),
  coverImageUrl: z.string().url().optional(),
  workoutDays: z.array(
    z.object({
      name: z.string().trim().min(1),
      coverImageUrl: z.string().url().optional(),
      weekDay: z.nativeEnum(WeekDay),
      isRest: z.boolean().default(false),
      estimatedDurationInSeconds: z.number().min(1),
      exercises: z.array(
        z.object({
          order: z.number().min(0),
          name: z.string().trim().min(1),
          sets: z.number().min(1),
          reps: z.number().min(1),
          restTimeInSeconds: z.number().min(1),
        }),
      ),
    }),
  ),
});

export async function GET(request: Request) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  const url = new URL(request.url);
  const parsedQuery = listQuerySchema.safeParse({
    active: url.searchParams.get("active") ?? undefined,
  });

  if (!parsedQuery.success) {
    return jsonError(400, "Invalid query", "BAD_REQUEST");
  }

  try {
    const prisma = getPrisma();
    const workoutPlans = await prisma.workoutPlan.findMany({
      where: {
        userId: user.id,
        ...(parsedQuery.data.active === undefined
          ? {}
          : { isActive: parsedQuery.data.active }),
      },
      include: {
        workoutDays: {
          include: {
            exercises: true,
          },
          orderBy: {
            weekDay: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return Response.json(
      workoutPlans.map((workoutPlan) => ({
        id: workoutPlan.id,
        name: workoutPlan.name,
        coverImageUrl: workoutPlan.coverImageUrl,
        isActive: workoutPlan.isActive,
        workoutDays: workoutPlan.workoutDays.map((day) => ({
          id: day.id,
          weekDay: day.weekDay,
          name: day.name,
          isRest: day.isRest,
          coverImageUrl: day.coverImageUrl,
          estimatedDurationInSeconds: day.estimatedDurationInSeconds,
          exercises: day.exercises
            .sort((a, b) => a.order - b.order)
            .map((exercise) => ({
              id: exercise.id,
              order: exercise.order,
              name: exercise.name,
              sets: exercise.sets,
              reps: exercise.reps,
              restTimeInSeconds: exercise.restTimeInSeconds,
            })),
        })),
      })),
    );
  } catch {
    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}

export async function POST(request: Request) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid body", "BAD_REQUEST");
  }

  const parsedBody = createBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return jsonError(400, "Invalid body", "BAD_REQUEST");
  }

  try {
    const prisma = getPrisma();
    const result = await prisma.$transaction(async (tx) => {
      const existingWorkoutPlan = await tx.workoutPlan.findFirst({
        where: { userId: user.id, isActive: true },
      });

      if (existingWorkoutPlan) {
        await tx.workoutPlan.update({
          where: { id: existingWorkoutPlan.id },
          data: { isActive: false },
        });
      }

      const workoutPlan = await tx.workoutPlan.create({
        data: {
          id: crypto.randomUUID(),
          name: parsedBody.data.name,
          coverImageUrl: parsedBody.data.coverImageUrl ?? null,
          userId: user.id,
          isActive: true,
          workoutDays: {
            create: parsedBody.data.workoutDays.map((workoutDay) => ({
              name: workoutDay.name,
              coverImageUrl: workoutDay.coverImageUrl ?? null,
              weekDay: workoutDay.weekDay,
              isRest: workoutDay.isRest,
              estimatedDurationInSeconds: workoutDay.estimatedDurationInSeconds,
              exercises: {
                create: workoutDay.exercises.map((exercise) => ({
                  name: exercise.name,
                  order: exercise.order,
                  sets: exercise.sets,
                  reps: exercise.reps,
                  restTimeInSeconds: exercise.restTimeInSeconds,
                })),
              },
            })),
          },
        },
      });

      const planWithDays = await tx.workoutPlan.findUnique({
        where: { id: workoutPlan.id },
        include: {
          workoutDays: {
            include: {
              exercises: true,
            },
          },
        },
      });

      if (!planWithDays) {
        throw new NotFoundError("workout plan not found");
      }

      return {
        id: planWithDays.id,
        name: planWithDays.name,
        coverImageUrl: planWithDays.coverImageUrl ?? null,
        workoutDays: planWithDays.workoutDays.map((day) => ({
          id: day.id,
          name: day.name,
          coverImageUrl: day.coverImageUrl ?? null,
          weekDay: day.weekDay,
          isRest: day.isRest,
          estimatedDurationInSeconds: day.estimatedDurationInSeconds,
          exercises: day.exercises.map((exercise) => ({
            id: exercise.id,
            name: exercise.name,
            order: exercise.order,
            sets: exercise.sets,
            reps: exercise.reps,
            restTimeInSeconds: exercise.restTimeInSeconds,
          })),
        })),
      };
    });

    return Response.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return jsonError(404, error.message, "NOT_FOUND_ERROR");
    }

    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}
