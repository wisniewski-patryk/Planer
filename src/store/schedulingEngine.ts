import { addHours, parseISO, formatISO, startOfHour } from 'date-fns';
import type { Job } from '../types';

export function snapToHour(isoString: string): string {
  return formatISO(startOfHour(parseISO(isoString)));
}

export function jobEndTime(job: Job): Date {
  return addHours(parseISO(job.startTime), job.durationHours);
}

/**
 * Cascade-shifts all jobs on the same station that start at or after
 * `fromTime`, so they begin immediately after their predecessor ends.
 *
 * Mutates a working copy of the jobs array — caller must pass a shallow
 * clone and decide whether to store the result.
 */
export function cascadeShift(jobs: Job[], stationId: string, fromIndex: number): Job[] {
  const stationJobs = jobs
    .filter((j) => j.stationId === stationId)
    .sort((a, b) => parseISO(a.startTime).getTime() - parseISO(b.startTime).getTime());

  let updatedJobs = [...jobs];

  for (let i = fromIndex; i < stationJobs.length; i++) {
    const predecessor = stationJobs[i - 1];
    if (!predecessor) continue;

    const expectedStart = jobEndTime(predecessor);
    const current = stationJobs[i];

    if (parseISO(current.startTime).getTime() !== expectedStart.getTime()) {
      stationJobs[i] = { ...current, startTime: formatISO(expectedStart) };
      updatedJobs = updatedJobs.map((j) => (j.id === current.id ? stationJobs[i] : j));
    }
  }

  return updatedJobs;
}

/**
 * Returns jobs for a station sorted by startTime ascending.
 */
export function stationJobs(jobs: Job[], stationId: string): Job[] {
  return jobs
    .filter((j) => j.stationId === stationId)
    .sort((a, b) => parseISO(a.startTime).getTime() - parseISO(b.startTime).getTime());
}

/**
 * Asserts that no two jobs on the same station overlap.
 * Returns the first violation found, or null if the schedule is clean.
 */
export function findFirstOverlap(jobs: Job[]): { a: Job; b: Job } | null {
  const byStation = new Map<string, Job[]>();

  for (const job of jobs) {
    const list = byStation.get(job.stationId) ?? [];
    list.push(job);
    byStation.set(job.stationId, list);
  }

  for (const list of byStation.values()) {
    const sorted = [...list].sort(
      (a, b) => parseISO(a.startTime).getTime() - parseISO(b.startTime).getTime(),
    );
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      if (jobEndTime(prev).getTime() > parseISO(curr.startTime).getTime()) {
        return { a: prev, b: curr };
      }
    }
  }

  return null;
}
