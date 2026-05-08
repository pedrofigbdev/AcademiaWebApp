"use client";

import dayjs from "dayjs";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

interface ConsistencyHeatmapProps {
  consistencyByDay: Record<
    string,
    { workoutDayCompleted: boolean; workoutDayStarted: boolean }
  >;
  initialMonths: string[];
}

const WEEK_DAYS_LABELS = ["S", "T", "Q", "Q", "S", "S", "D"];

export function ConsistencyHeatmap({
  consistencyByDay,
  initialMonths: initialMonthsISO,
}: ConsistencyHeatmapProps) {
  const initialMonths = useMemo(
    () => initialMonthsISO.map((month) => dayjs(month)),
    [initialMonthsISO],
  );
  const [currentMonthIdx, setCurrentMonthIdx] = useState(
    initialMonths.length - 1,
  );

  const month = initialMonths[currentMonthIdx];
  const monthName = month.format("MMMM");
  const startOfMonth = month.startOf("month");
  const endOfMonth = month.endOf("month");

  const weeks = useMemo(() => {
    let currentDay = startOfMonth.startOf("week");

    if (currentDay.day() === 0) {
      currentDay = currentDay.subtract(6, "day");
    } else if (currentDay.day() > 1) {
      currentDay = currentDay.subtract(currentDay.day() - 1, "day");
    }

    const result = [];
    let weekDayTracker = currentDay;

    while (
      weekDayTracker.isBefore(endOfMonth) ||
      weekDayTracker.isSame(endOfMonth, "day")
    ) {
      const week = [];

      for (let i = 0; i < 7; i++) {
        week.push(weekDayTracker);
        weekDayTracker = weekDayTracker.add(1, "day");
      }

      result.push(week);
    }

    return result;
  }, [startOfMonth, endOfMonth]);

  const handlePrevMonth = () => {
    if (currentMonthIdx > 0) {
      setCurrentMonthIdx(currentMonthIdx - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonthIdx < initialMonths.length - 1) {
      setCurrentMonthIdx(currentMonthIdx + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
          Consistência
        </h2>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 h-auto p-0"
            onClick={handlePrevMonth}
            disabled={currentMonthIdx === 0}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 h-auto p-0"
            onClick={handleNextMonth}
            disabled={currentMonthIdx === initialMonths.length - 1}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold capitalize">{monthName}</p>
        <div className="flex gap-2">
          <div className="flex flex-col gap-2 pt-0.5">
            {WEEK_DAYS_LABELS.map((label, index) => (
              <div
                key={`${label}-${index}`}
                className="flex size-8 items-center justify-center text-[10px] font-bold text-muted-foreground"
              >
                {label}
              </div>
            ))}
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-2">
                {week.map((day) => {
                  const isCurrentMonth = day.isSame(month, "month");
                  const dateKey = day.format("YYYY-MM-DD");
                  const dayStats = consistencyByDay[dateKey];

                  let bgClass = "bg-background border-border";
                  if (isCurrentMonth) {
                    if (dayStats?.workoutDayCompleted) {
                      bgClass = "bg-primary border-primary";
                    } else if (dayStats?.workoutDayStarted) {
                      bgClass = "bg-primary/20 border-primary/20";
                    }
                  } else {
                    bgClass = "pointer-events-none opacity-0";
                  }

                  return (
                    <div
                      key={dateKey}
                      className={`size-8 rounded-lg border ${bgClass} transition-colors`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
