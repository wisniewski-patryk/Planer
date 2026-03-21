export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface Station {
  id: string;
  name: string;
  order: number;
}

export interface Job {
  id: string;
  stationId: string;
  projectId: string;
  type: string;
  name: string;
  durationHours: number;
  startTime: string;
  cncProgramReady: boolean;
  materialReady: boolean;
}

export interface Schedule {
  version: string;
  savedAt: string;
  stations: Station[];
  projects: Project[];
  jobs: Job[];
}

export interface LoadWarning {
  kind: 'orphaned-job' | 'misaligned-start-time' | 'newer-version';
  message: string;
}
