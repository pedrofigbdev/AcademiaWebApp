"use client";

import dayjs from "dayjs";
import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConsistencyHeatmapProps {
  consistencyByDay: Record<string, { workoutDayCompleted: boolean; workoutDayStarted: boolean }>;
  initialMonths: string[];
}

const WEEK_DAYS_LABELS = ["S", "T", "Q", "Q", "S", "S", "D"];

export function ConsistencyHeatmap({ consistencyByDay, initialMonths: initialMonthsISO }: ConsistencyHeatmapProps) {
  const initialMonths = useMemo(() => initialMonthsISO.map(m => dayjs(m)), [initialMonthsISO]);
  // initialMonths comes from server: [today-2, today-1, today]
  // We'll use the index to navigate between them
  const [currentMonthIdx, setCurrentMonthIdx] = useState(initialMonths.length - 1); // Start with the last month (today)

  const month = initialMonths[currentMonthIdx];
  const monthName = month.format("MMMM");
  const startOfMonth = month.startOf("month");
  const endOfMonth = month.endOf("month");

  const weeks = useMemo(() => {
    let currentDay = startOfMonth.startOf("week");
    
    // Normalize to Monday start if needed (standard in many calendars)
    if (currentDay.day() === 0) {
      currentDay = currentDay.add(1, "day");
    } else if (currentDay.day() > 1) {
      currentDay = currentDay.subtract(currentDay.day() - 1, "day");
    } else if (currentDay.day() === 0) {
       currentDay = currentDay.subtract(6, "day");
    }

    const result = [];
    let weekDayTracker = currentDay;
    while (weekDayTracker.isBefore(endOfMonth) || weekDayTracker.isSame(endOfMonth, "day")) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        week.push(weekDayTracker);
        weekDayTracker = weekDayTracker.add(1, "day");
      }
      result.push(week);
    }
    return result;
  }, [month, startOfMonth, endOfMonth]);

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
        <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-[0.2em]">Consistência</h2>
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
          {/* Weekday Labels Column */}
          <div className="flex flex-col gap-2 pt-0.5">
            {WEEK_DAYS_LABELS.map((label, i) => (
              <div key={i} className="size-8 flex items-center justify-center text-[10px] text-muted-foreground font-bold">
                {label}
              </div>
            ))}
          </div>

          {/* Weeks Columns */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
            {weeks.map((week, weekIdx) => (
              <div key={weekIdx} className="flex flex-col gap-2">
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
                    bgClass = "opacity-0 pointer-events-none";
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
