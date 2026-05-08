import dayjs from "dayjs";
import type { GetWorkoutDay200SessionsItem } from "@/app/_lib/api/fetch-generated";

function getSessionReferenceTimestamp(session: GetWorkoutDay200SessionsItem) {
  return session.startedAt ?? session.completedAt ?? null;
}

export function isSessionFromToday(session: GetWorkoutDay200SessionsItem) {
  const referenceTimestamp = getSessionReferenceTimestamp(session);

  if (!referenceTimestamp) {
    return false;
  }

  return dayjs(referenceTimestamp).isSame(dayjs(), "day");
}

export function getTodayWorkoutSessions(
  sessions: GetWorkoutDay200SessionsItem[],
) {
  return sessions.filter(isSessionFromToday);
}
