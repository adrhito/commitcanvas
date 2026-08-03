import { addDays, format, getDay, isSameYear, startOfYear } from 'date-fns';
import type { GridCell, Intensity } from '../types';

export const COLUMNS = 53;
export const ROWS = 7;
export const EMPTY_CELLS = Object.freeze({}) as Record<string, Intensity>;

export function dateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function buildCalendarGrid(year: number, cells: Record<string, Intensity> = EMPTY_CELLS): GridCell[] {
  const jan1 = startOfYear(new Date(year, 0, 1));
  const firstSunday = addDays(jan1, -getDay(jan1));

  return Array.from({ length: COLUMNS * ROWS }, (_, index) => {
    const column = Math.floor(index / ROWS);
    const row = index % ROWS;
    const date = addDays(firstSunday, index);
    const key = dateKey(date);

    return {
      column,
      row,
      date,
      dateKey: key,
      inYear: isSameYear(date, jan1),
      intensity: cells[key] ?? 0,
    };
  });
}

export function monthLabels(year: number): { label: string; column: number }[] {
  const grid = buildCalendarGrid(year);
  return Array.from({ length: 12 }, (_, month) => {
    const key = dateKey(new Date(year, month, 1));
    const cell = grid.find((item) => item.dateKey === key);
    return {
      label: format(new Date(year, month, 1), 'MMM'),
      column: cell?.column ?? 0,
    };
  }).filter((item, index, items) => index === 0 || item.column !== items[index - 1].column);
}

export function normalizeCells(year: number, cells: Record<string, Intensity>): Record<string, Intensity> {
  const allowed = new Set(buildCalendarGrid(year).filter((cell) => cell.inYear).map((cell) => cell.dateKey));
  return Object.fromEntries(
    Object.entries(cells).filter(([key, intensity]) => allowed.has(key) && intensity > 0),
  ) as Record<string, Intensity>;
}

export function filledDates(year: number, cells: Record<string, Intensity>): { dateKey: string; intensity: Intensity }[] {
  return buildCalendarGrid(year, cells)
    .filter((cell) => cell.inYear && cell.intensity > 0)
    .map((cell) => ({ dateKey: cell.dateKey, intensity: cell.intensity }));
}
