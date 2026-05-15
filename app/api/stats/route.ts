import { WeekDay } from "@prisma/client";
import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import { dayjs } from "@/app/_lib/dayjs";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z
  .object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .refine((data) => data.from <= data.to, {
    message: "`from` must be less than or equal to `to`",
    path: ["to"],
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

export async function GET(request: Request) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  const url = new URL(request.url);
  const parsedQuery = querySchema.safeParse({
    from: url.searchParams.get("from"),
    to: url.searchParams.get("to"),
  });

  if (!parsedQuery.success) {
    return jsonError(400, "Invalid query", "BAD_REQUEST");
  }

  const fromDate = dayjs.utc(parsedQuery.data.from).startOf("day");
  const toDate = dayjs.utc(parsedQuery.data.to).endOf("day");

  if (!fromDate.isValid() || !toDate.isValid()) {
    return jsonError(400, "Invalid date range", "BAD_REQUEST");
  }

  try {
    const prisma = getPrisma();
    const sessions = await prisma.workoutSession.findMany({
      where: {
        workoutDay: {
          workoutPlan: {
            userId: user.id,
          },
        },
        OR: [
          { startedAt: { gte: fromDate.toDate(), lte: toDate.toDate() } },
          { completedAt: { gte: fromDate.toDate(), lte: toDate.toDate() } },
        ],
      },
      select: {
        startedAt: true,
        completedAt: true,
      },
      orderBy: {
        startedAt: "asc",
      },
    });

    const consistencyByDay: Record<
      string,
      { workoutDayCompleted: boolean; workoutDayStarted: boolean }
    > = {};
    let completedWorkoutsCount = 0;
    let totalTimeInSeconds = 0;

    for (const session of sessions) {
      const startedDateKey = dayjs.utc(session.startedAt).format("YYYY-MM-DD");
      const startedDay = consistencyByDay[startedDateKey] ?? {
        workoutDayCompleted: false,
        workoutDayStarted: false,
      };

      startedDay.workoutDayStarted = true;
      consistencyByDay[startedDateKey] = startedDay;

      if (session.completedAt) {
        const completedDateKey = dayjs.utc(session.completedAt).format("YYYY-MM-DD");
        const completedDay = consistencyByDay[completedDateKey] ?? {
          workoutDayCompleted: false,
          workoutDayStarted: false,
        };

        completedDay.workoutDayCompleted = true;
        consistencyByDay[completedDateKey] = completedDay;
        completedWorkoutsCount++;
        totalTimeInSeconds += dayjs
          .utc(session.completedAt)
          .diff(dayjs.utc(session.startedAt), "second");
      }
    }

    const conclusionRate =
      sessions.length > 0 ? completedWorkoutsCount / sessions.length : 0;

    const completedDatesSet = new Set(
      sessions
        .filter((session) => session.completedAt)
        .map((session) => dayjs.utc(session.completedAt!).format("YYYY-MM-DD")),
    );

    const activeWorkoutPlan = await prisma.workoutPlan.findFirst({
      where: {
        userId: user.id,
        isActive: true,
      },
      select: {
        workoutDays: {
          select: {
            weekDay: true,
            isRest: true,
          },
        },
      },
    });

    const activePlanWeekDaysMap = new Map<WeekDay, boolean>();

    for (const day of activeWorkoutPlan?.workoutDays ?? []) {
      activePlanWeekDaysMap.set(day.weekDay, day.isRest);
    }

    let workoutStreak = 0;
    let currentDate = toDate.startOf("day");

    while (currentDate.isSame(fromDate, "day") || currentDate.isAfter(fromDate, "day")) {
      const dateKey = currentDate.format("YYYY-MM-DD");
      const weekDay = weekDayMap[currentDate.day()] as WeekDay;
      const hasCompleted = completedDatesSet.has(dateKey);
      const isRest = activePlanWeekDaysMap.get(weekDay) === true;

      if (!hasCompleted && !isRest) {
        break;
      }

      workoutStreak++;
      currentDate = currentDate.subtract(1, "day");
    }

    return Response.json({
      workoutStreak,
      consistencyByDay,
      completedWorkoutsCount,
      conclusionRate,
      totalTimeInSeconds,
    });
  } catch {
    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}
