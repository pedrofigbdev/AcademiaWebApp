import { WeekDay } from "@prisma/client";
import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import { dayjs } from "@/app/_lib/dayjs";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format, expected YYYY-MM-DD"),
});

const weekDayMap: Record<number, WeekDay> = {
  0: WeekDay.SUNDAY,
  1: WeekDay.MONDAY,
  2: WeekDay.TUESDAY,
  3: WeekDay.WEDNESDAY,
  4: WeekDay.THURSDAY,
  5: WeekDay.FRIDAY,
  6: WeekDay.SATURDAY,
};

export async function GET(
  request: Request,
  context: { params: Promise<{ date: string }> },
) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  const parsedParams = paramsSchema.safeParse(await context.params);

  if (!parsedParams.success) {
    return jsonError(400, "Invalid date format, expected YYYY-MM-DD", "BAD_REQUEST");
  }

  const currentDay = dayjs.utc(parsedParams.data.date).startOf("day");

  if (!currentDay.isValid()) {
    return jsonError(400, "Invalid date", "BAD_REQUEST");
  }

  const currentWeekDayNum = currentDay.day();
  const currentWeekDayEnum = weekDayMap[currentWeekDayNum];

  try {
    const prisma = getPrisma();
    const activeWorkoutPlan = await prisma.workoutPlan.findFirst({
      where: {
        userId: user.id,
        isActive: true,
      },
      include: {
        workoutDays: {
          include: {
            exercises: true,
          },
        },
      },
    });

    let todayWorkoutDayOutput: {
      workoutPlanId: string;
      id: string;
      name: string;
      isRest: boolean;
      weekDay: WeekDay;
      estimatedDurationInSeconds: number;
      coverImageUrl?: string | null;
      exercisesCount: number;
    } | null = null;

    const activePlanWeekDaysMap = new Map<WeekDay, boolean>();

    if (activeWorkoutPlan) {
      const todayDay = activeWorkoutPlan.workoutDays.find(
        (day) => day.weekDay === currentWeekDayEnum,
      );

      for (const day of activeWorkoutPlan.workoutDays) {
        activePlanWeekDaysMap.set(day.weekDay, day.isRest);
      }

      if (todayDay) {
        todayWorkoutDayOutput = {
          workoutPlanId: activeWorkoutPlan.id,
          id: todayDay.id,
          name: todayDay.name,
          isRest: todayDay.isRest,
          weekDay: todayDay.weekDay,
          estimatedDurationInSeconds: todayDay.estimatedDurationInSeconds,
          coverImageUrl: todayDay.coverImageUrl,
          exercisesCount: todayDay.exercises.length,
        };
      }
    }

    const startOfWeek = currentDay.subtract((currentDay.day() + 6) % 7, "day");
    const endOfWeek = startOfWeek.add(6, "day").endOf("day");

    const thisWeekSessions = await prisma.workoutSession.findMany({
      where: {
        workoutDay: {
          workoutPlan: { userId: user.id },
        },
        OR: [
          { startedAt: { gte: startOfWeek.toDate(), lte: endOfWeek.toDate() } },
          { completedAt: { gte: startOfWeek.toDate(), lte: endOfWeek.toDate() } },
        ],
      },
    });

    const consistencyByDay: Record<
      string,
      { workoutDayCompleted: boolean; workoutDayStarted: boolean }
    > = {};

    for (let i = 0; i < 7; i++) {
      const loopDay = startOfWeek.add(i, "day");
      const dString = loopDay.format("YYYY-MM-DD");

      const hasStarted = thisWeekSessions.some(
        (s) => dayjs.utc(s.startedAt).format("YYYY-MM-DD") === dString,
      );
      const hasCompleted = thisWeekSessions.some(
        (s) => s.completedAt && dayjs.utc(s.completedAt).format("YYYY-MM-DD") === dString,
      );

      consistencyByDay[dString] = {
        workoutDayStarted: hasStarted,
        workoutDayCompleted: hasCompleted,
      };
    }

    let streak = 0;

    const firstSession = await prisma.workoutSession.findFirst({
      where: { workoutDay: { workoutPlan: { userId: user.id } } },
      orderBy: { startedAt: "asc" },
    });

    if (firstSession) {
      const firstSessionDate = dayjs.utc(firstSession.startedAt).startOf("day");

      const allCompletedSessions = await prisma.workoutSession.findMany({
        where: {
          workoutDay: { workoutPlan: { userId: user.id } },
          completedAt: { not: null, lte: currentDay.endOf("day").toDate() },
        },
        select: { completedAt: true },
      });

      const completedDatesSet = new Set(
        allCompletedSessions
          .filter((s) => s.completedAt)
          .map((s) => dayjs.utc(s.completedAt).format("YYYY-MM-DD")),
      );

      let checkDate = currentDay;
      let isFirstCheck = true;

      while (checkDate.isSameOrAfter(firstSessionDate, "day")) {
        const dStr = checkDate.format("YYYY-MM-DD");
        const dWeekEnum = weekDayMap[checkDate.day()] as WeekDay;
        const hasCompleted = completedDatesSet.has(dStr);
        const isRest = activePlanWeekDaysMap.get(dWeekEnum) === true;

        if (hasCompleted) {
          streak++;
        } else if (isRest) {
          streak++;
        } else {
          if (isFirstCheck && checkDate.isSame(currentDay, "day")) {
          } else {
            break;
          }
        }

        isFirstCheck = false;
        checkDate = checkDate.subtract(1, "day");
      }
    }

    return Response.json({
      activeWorkoutPlanId: activeWorkoutPlan ? activeWorkoutPlan.id : null,
      todayWorkoutDay: todayWorkoutDayOutput,
      workoutStreak: streak,
      consistencyByDay,
    });
  } catch {
    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}
