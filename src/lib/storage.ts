import type { CustomPreset, SavedDesign } from '../types';

const key = 'commit-canvas-designs';
const presetKey = 'commit-canvas-custom-presets';

export function loadDesigns(): SavedDesign[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as SavedDesign[];
  } catch {
    return [];
  }
}

export function saveDesign(design: SavedDesign) {
  const designs = [design, ...loadDesigns().filter((item) => item.year !== design.year)].slice(0, 12);
  localStorage.setItem(key, JSON.stringify(designs));
}

export function loadCustomPresets(): CustomPreset[] {
  try {
    return JSON.parse(localStorage.getItem(presetKey) ?? '[]') as CustomPreset[];
  } catch {
    return [];
  }
}

export function saveCustomPreset(preset: CustomPreset) {
  const presets = [preset, ...loadCustomPresets().filter((item) => item.id !== preset.id)].slice(0, 24);
  localStorage.setItem(presetKey, JSON.stringify(presets));
}

export function deleteCustomPreset(id: string) {
  localStorage.setItem(presetKey, JSON.stringify(loadCustomPresets().filter((preset) => preset.id !== id)));
}
