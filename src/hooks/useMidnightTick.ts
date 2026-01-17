// src/hooks/useMidnightTick.ts
import { useState, useEffect } from 'react';
import { formatISODate, startOfDay, addDays } from '@/lib/utils/dates';

/**
 * Hook that returns the current date key (YYYY-MM-DD) and automatically
 * updates at midnight local time.
 *
 * This is useful for views like Upcoming that need to recalculate their
 * date-based groupings when the day changes.
 *
 * @returns Current date key in YYYY-MM-DD format
 *
 * @example
 * ```typescript
 * function UpcomingView() {
 *   const todayKey = useMidnightTick();
 *   // todayKey will update automatically at midnight
 *   const groups = useMemo(() => getNext7DateKeys(parseLocalDateKey(todayKey)), [todayKey]);
 * }
 * ```
 */
export function useMidnightTick(): string {
  const [todayKey, setTodayKey] = useState(() => formatISODate(new Date()));

  useEffect(() => {
    /**
     * Calculates milliseconds until the next local midnight.
     * Adds a small buffer (100ms) to ensure we're safely past midnight.
     */
    const getMsUntilMidnight = (): number => {
      const now = new Date();
      const midnight = startOfDay(addDays(now, 1));
      return midnight.getTime() - now.getTime() + 100; // +100ms buffer
    };

    let timeoutId: ReturnType<typeof setTimeout>;

    const scheduleNextUpdate = () => {
      timeoutId = setTimeout(() => {
        setTodayKey(formatISODate(new Date()));
        scheduleNextUpdate();
      }, getMsUntilMidnight());
    };

    scheduleNextUpdate();

    return () => {
      clearTimeout(timeoutId);
    };
  }, []);

  return todayKey;
}
