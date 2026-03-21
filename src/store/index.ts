import { create } from 'zustand';
import { formatISO, startOfHour, parseISO } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import type { Job, Project, Station, Schedule, LoadWarning } from '../types';
import { cascadeShift, stationJobs, snapToHour, jobEndTime } from './schedulingEngine';
import { generateMockSchedule } from './mockData';

const SUPPORTED_VERSION = '1.0';
const MAX_UNDO_DEPTH = 50;

interface ScheduleSnapshot {
  stations: Station[];
  projects: Project[];
  jobs: Job[];
}

interface StoreState extends ScheduleSnapshot {
  past: ScheduleSnapshot[];
  future: ScheduleSnapshot[];

  // Job actions
  addJob: (payload: Omit<Job, 'id' | 'startTime'> & { startTime?: string }) => void;
  updateJob: (
    id: string,
    changes: Partial<Pick<Job, 'name' | 'type' | 'projectId' | 'durationHours' | 'cncProgramReady' | 'materialReady' | 'startTime'>>,
  ) => void;
  removeJob: (id: string) => void;
  moveJob: (id: string, newStartTime: string) => void;
  reassignJob: (id: string, targetStationId: string) => void;

  // Station actions
  addStation: (name: string) => void;
  renameStation: (id: string, name: string) => void;
  removeStation: (id: string) => void;
  reorderStation: (id: string, newOrder: number) => void;

  // Project actions
  addProject: (name: string, color: string) => void;
  updateProject: (id: string, changes: Partial<Pick<Project, 'name' | 'color'>>) => void;
  removeProject: (id: string) => void;

  // File actions
  loadSchedule: () => Promise<LoadWarning[]>;
  saveSchedule: () => Promise<void>;
  loadMockData: () => void;

  // Undo / redo
  undo: () => void;
  redo: () => void;
}

function snapshot(state: StoreState): ScheduleSnapshot {
  return {
    stations: state.stations,
    projects: state.projects,
    jobs: state.jobs,
  };
}

function pushPast(state: StoreState): Pick<StoreState, 'past' | 'future'> {
  const past = [snapshot(state), ...state.past].slice(0, MAX_UNDO_DEPTH);
  return { past, future: [] };
}

function currentHourISO(): string {
  return formatISO(startOfHour(new Date()));
}

export const useScheduleStore = create<StoreState>()((set, get) => ({
  stations: [],
  projects: [],
  jobs: [],
  past: [],
  future: [],

  // ── Job actions ──────────────────────────────────────────────────────────

  addJob(payload) {
    set((state) => {
      const { startTime: preferredStart, ...jobFields } = payload;
      const sorted = stationJobs(state.jobs, jobFields.stationId);
      const lastJob = sorted[sorted.length - 1];

      let startTime: string;
      if (preferredStart) {
        const snapped = snapToHour(preferredStart);
        const earliest = lastJob ? formatISO(jobEndTime(lastJob)) : null;
        startTime =
          earliest !== null && parseISO(snapped) < parseISO(earliest)
            ? earliest
            : snapped;
      } else {
        startTime = lastJob ? formatISO(jobEndTime(lastJob)) : currentHourISO();
      }

      const newJob: Job = { ...jobFields, id: uuidv4(), startTime };
      return { ...pushPast(state), jobs: [...state.jobs, newJob] };
    });
  },

  updateJob(id, changes) {
    set((state) => {
      const job = state.jobs.find((j) => j.id === id);
      if (!job) return state;

      const durationChanged =
        changes.durationHours !== undefined && changes.durationHours !== job.durationHours;

      const startTimeChanged =
        changes.startTime !== undefined &&
        parseISO(changes.startTime).getTime() !== parseISO(job.startTime).getTime();

      let resolvedChanges = { ...changes };
      if (startTimeChanged && changes.startTime) {
        const sorted = stationJobs(state.jobs, job.stationId);
        const idx = sorted.findIndex((j) => j.id === id);
        const predecessor = sorted[idx - 1];
        const snapped = snapToHour(changes.startTime);
        const earliest = predecessor ? formatISO(jobEndTime(predecessor)) : null;
        resolvedChanges = {
          ...resolvedChanges,
          startTime:
            earliest !== null && parseISO(snapped) < parseISO(earliest) ? earliest : snapped,
        };
      }

      const updatedJob = { ...job, ...resolvedChanges };
      let jobs = state.jobs.map((j) => (j.id === id ? updatedJob : j));

      if (durationChanged || startTimeChanged) {
        const sorted = stationJobs(jobs, job.stationId);
        const idx = sorted.findIndex((j) => j.id === id);
        jobs = cascadeShift(jobs, job.stationId, idx + 1);
      }

      return { ...pushPast(state), jobs };
    });
  },

  removeJob(id) {
    set((state) => {
      const job = state.jobs.find((j) => j.id === id);
      if (!job) return state;

      const sorted = stationJobs(state.jobs, job.stationId);
      const idx = sorted.findIndex((j) => j.id === id);

      let jobs = state.jobs.filter((j) => j.id !== id);
      jobs = cascadeShift(jobs, job.stationId, idx);

      return { ...pushPast(state), jobs };
    });
  },

  moveJob(id, newStartTime) {
    set((state) => {
      const job = state.jobs.find((j) => j.id === id);
      if (!job) return state;

      const snapped = snapToHour(newStartTime);

      // Place the job at its tentative position to determine the new sort order.
      const tentativeJobs = state.jobs.map((j) =>
        j.id === id ? { ...j, startTime: snapped } : j,
      );
      const resorted = stationJobs(tentativeJobs, job.stationId);
      const newIdx = resorted.findIndex((j) => j.id === id);

      // Clamp against the new predecessor (not the old one).
      const newPredecessor = resorted[newIdx - 1];
      const earliest = newPredecessor ? formatISO(jobEndTime(newPredecessor)) : null;
      const clamped =
        earliest && parseISO(snapped) < parseISO(earliest) ? earliest : snapped;

      const movedJob = { ...job, startTime: clamped };
      let jobs = state.jobs.map((j) => (j.id === id ? movedJob : j));
      // Cascade from the new position so jobs after the moved job shift accordingly.
      jobs = cascadeShift(jobs, job.stationId, newIdx + 1);

      return { ...pushPast(state), jobs };
    });
  },

  reassignJob(id, targetStationId) {
    set((state) => {
      const job = state.jobs.find((j) => j.id === id);
      if (!job || job.stationId === targetStationId) return state;

      const sourceIdx = stationJobs(state.jobs, job.stationId).findIndex(
        (j) => j.id === id,
      );

      let jobs = state.jobs.filter((j) => j.id !== id);
      jobs = cascadeShift(jobs, job.stationId, sourceIdx);

      const targetSorted = stationJobs(jobs, targetStationId);
      const lastTarget = targetSorted[targetSorted.length - 1];
      const startTime = lastTarget
        ? formatISO(jobEndTime(lastTarget))
        : currentHourISO();

      const reassigned: Job = { ...job, stationId: targetStationId, startTime };
      jobs = [...jobs, reassigned];

      return { ...pushPast(state), jobs };
    });
  },

  // ── Station actions ──────────────────────────────────────────────────────

  addStation(name) {
    set((state) => {
      const maxOrder = state.stations.reduce((m, s) => Math.max(m, s.order), -1);
      const station: Station = { id: uuidv4(), name, order: maxOrder + 1 };
      return { ...pushPast(state), stations: [...state.stations, station] };
    });
  },

  renameStation(id, name) {
    set((state) => ({
      ...pushPast(state),
      stations: state.stations.map((s) => (s.id === id ? { ...s, name } : s)),
    }));
  },

  removeStation(id) {
    set((state) => ({
      ...pushPast(state),
      stations: state.stations.filter((s) => s.id !== id),
      jobs: state.jobs.filter((j) => j.stationId !== id),
    }));
  },

  reorderStation(id, newOrder) {
    set((state) => {
      const station = state.stations.find((s) => s.id === id);
      if (!station) return state;

      const oldOrder = station.order;
      const stations = state.stations.map((s) => {
        if (s.id === id) return { ...s, order: newOrder };
        if (oldOrder < newOrder && s.order > oldOrder && s.order <= newOrder)
          return { ...s, order: s.order - 1 };
        if (oldOrder > newOrder && s.order >= newOrder && s.order < oldOrder)
          return { ...s, order: s.order + 1 };
        return s;
      });

      return { ...pushPast(state), stations };
    });
  },

  // ── Project actions ──────────────────────────────────────────────────────

  addProject(name, color) {
    set((state) => {
      const project: Project = { id: uuidv4(), name, color };
      return { ...pushPast(state), projects: [...state.projects, project] };
    });
  },

  updateProject(id, changes) {
    set((state) => ({
      ...pushPast(state),
      projects: state.projects.map((p) => (p.id === id ? { ...p, ...changes } : p)),
    }));
  },

  removeProject(id) {
    const referencingJobs = get().jobs.filter((j) => j.projectId === id);
    if (referencingJobs.length > 0) {
      throw new Error(
        `Cannot remove project: ${referencingJobs.length} job(s) still reference it.`,
      );
    }
    set((state) => ({
      ...pushPast(state),
      projects: state.projects.filter((p) => p.id !== id),
    }));
  },

  // ── File actions ─────────────────────────────────────────────────────────

  async loadSchedule() {
    const text = await (async () => {
      if (typeof window.showOpenFilePicker === 'function') {
        const [fileHandle] = await window.showOpenFilePicker({
          types: [{ description: 'Schedule JSON', accept: { 'application/json': ['.json'] } }],
          multiple: false,
        });
        return fileHandle.getFile().then((f) => f.text());
      }
      return new Promise<string>((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = () => {
          const file = input.files?.[0];
          if (!file) { reject(new Error('No file selected.')); return; }
          file.text().then(resolve).catch(reject);
        };
        // oncancel is not universally supported; the promise simply stays pending
        // if the user dismisses the dialog on browsers that don't fire it.
        input.oncancel = () => reject(new Error('File selection cancelled.'));
        input.click();
      });
    })();

    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error('Invalid JSON file — could not parse.');
    }

    if (
      typeof raw !== 'object' ||
      raw === null ||
      !('stations' in raw) ||
      !('projects' in raw) ||
      !('jobs' in raw)
    ) {
      throw new Error('Invalid schedule file — missing required fields.');
    }

    const data = raw as Schedule;
    const warnings: LoadWarning[] = [];

    if (data.version !== SUPPORTED_VERSION) {
      warnings.push({
        kind: 'newer-version',
        message: `File version "${data.version}" is newer than supported "${SUPPORTED_VERSION}". Some data may not load correctly.`,
      });
    }

    const stationIds = new Set(data.stations.map((s) => s.id));
    const projectIds = new Set(data.projects.map((p) => p.id));

    const validJobs = data.jobs.filter((job) => {
      if (!stationIds.has(job.stationId) || !projectIds.has(job.projectId)) {
        warnings.push({
          kind: 'orphaned-job',
          message: `Job "${job.name}" (${job.id}) skipped — references unknown station or project.`,
        });
        return false;
      }
      return true;
    });

    const repairedJobs = validJobs.map((job) => {
      const snapped = snapToHour(job.startTime);
      if (snapped !== job.startTime) {
        warnings.push({
          kind: 'misaligned-start-time',
          message: `Job "${job.name}" start time rounded from ${job.startTime} to ${snapped}.`,
        });
        return { ...job, startTime: snapped };
      }
      return job;
    });

    set({
      stations: data.stations,
      projects: data.projects,
      jobs: repairedJobs,
      past: [],
      future: [],
    });

    return warnings;
  },

  async saveSchedule() {
    const state = get();
    const schedule: Schedule = {
      version: SUPPORTED_VERSION,
      savedAt: new Date().toISOString(),
      stations: state.stations,
      projects: state.projects,
      jobs: state.jobs,
    };

    const json = JSON.stringify(schedule, null, 2);

    if (typeof window.showSaveFilePicker === 'function') {
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: 'schedule.json',
        types: [{ description: 'Schedule JSON', accept: { 'application/json': ['.json'] } }],
      });
      const writable = await fileHandle.createWritable();
      await writable.write(json);
      await writable.close();
    } else {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'schedule.json';
      anchor.click();
      URL.revokeObjectURL(url);
    }
  },

  loadMockData() {
    const { stations, projects, jobs } = generateMockSchedule();
    set({ stations, projects, jobs, past: [], future: [] });
  },

  // ── Undo / redo ──────────────────────────────────────────────────────────

  undo() {
    set((state) => {
      if (state.past.length === 0) return state;
      const [previous, ...rest] = state.past;
      return {
        ...previous,
        past: rest,
        future: [snapshot(state), ...state.future],
      };
    });
  },

  redo() {
    set((state) => {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        ...next,
        past: [snapshot(state), ...state.past],
        future: rest,
      };
    });
  },
}));
