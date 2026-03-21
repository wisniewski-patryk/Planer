import { formatISO, addHours, subDays, startOfHour } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import type { Job, Project, Station } from '../types';

const STATION_NAMES = [
  'CNC Mill #1',
  'CNC Mill #2',
  'CNC Mill #3',
  'Lathe #1',
  'Lathe #2',
  'Lathe #3',
  'Grinding #1',
  'Grinding #2',
  'EDM #1',
  'EDM #2',
  'Assembly #1',
  'Assembly #2',
  'QC Inspection #1',
  'QC Inspection #2',
  'Deburring',
];

const MOCK_PROJECTS: Omit<Project, 'id'>[] = [
  { name: 'Hydraulic Manifold', color: '#3b82f6' },
  { name: 'Engine Block',       color: '#22c55e' },
  { name: 'Pump Housing',       color: '#f97316' },
  { name: 'Bracket Set',        color: '#a855f7' },
  { name: 'Valve Body',         color: '#ec4899' },
  { name: 'Gearbox Housing',    color: '#14b8a6' },
];

const JOB_TYPES = ['Milling', 'Turning', 'Grinding', 'EDM', 'Assembly', 'Inspection', 'Deburring'];

const JOB_NAME_TEMPLATES = [
  'Rough cut – body',
  'Semi-finish pass',
  'Finish pass',
  'Bore holes',
  'Thread cutting',
  'Surface grind',
  'Deburring',
  'Fit check',
  'Final inspection',
  'Dimensional verify',
  'Profile mill',
  'Pocket mill',
  'Contour pass',
  'Chamfer edges',
  'Tap holes',
];

const randInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const randItem = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const randBool = () => Math.random() > 0.5;

export interface MockScheduleData {
  stations: Station[];
  projects: Project[];
  jobs: Job[];
}

/**
 * Generates 15 stations × 30 jobs each — average job duration ~150 h means each
 * station queue spans roughly 4,500 h (~6 months), matching the Phase 4 performance target.
 */
export function generateMockSchedule(): MockScheduleData {
  const stations: Station[] = STATION_NAMES.map((name, index) => ({
    id: uuidv4(),
    name,
    order: index,
  }));

  const projects: Project[] = MOCK_PROJECTS.map((p) => ({ ...p, id: uuidv4() }));

  const jobs: Job[] = [];
  const now = startOfHour(subDays(new Date(), 1));

  stations.forEach((station) => {
    let cursor = now;

    for (let i = 0; i < 30; i++) {
      const durationHours = randInt(60, 240);

      jobs.push({
        id: uuidv4(),
        stationId: station.id,
        projectId: randItem(projects).id,
        type: randItem(JOB_TYPES),
        name: randItem(JOB_NAME_TEMPLATES),
        durationHours,
        startTime: formatISO(cursor),
        cncProgramReady: randBool(),
        materialReady: randBool(),
      });

      cursor = addHours(cursor, durationHours);
    }
  });

  return { stations, projects, jobs };
}
