export type Intensity = 0 | 1 | 2 | 3 | 4;
export type Tool = 'pencil' | 'fill';
export type Align = 'left' | 'center' | 'right';
export type TextSize = 'small' | 'medium' | 'large';

export interface GridCell {
  column: number;
  row: number;
  date: Date;
  dateKey: string;
  inYear: boolean;
  intensity: Intensity;
}

export interface ScriptConfig {
  year: number;
  repoName: string;
  branchName: string;
  remoteUrl: string;
  commitCounts: Record<1 | 2 | 3 | 4, number>;
  commitMessagePrefix: string;
  initializeRepo: boolean;
  autoPush: boolean;
  replaceExistingHistory: boolean;
}

export interface SavedDesign {
  app: 'commit-canvas';
  version: 1;
  year: number;
  cells: Record<string, Intensity>;
  config: ScriptConfig;
}

export interface CustomPreset {
  id: string;
  name: string;
  cells: {
    column: number;
    row: number;
    intensity: Intensity;
  }[];
}
