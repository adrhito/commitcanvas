import { addDays, format, getDay, isAfter, isBefore, isSameYear, startOfYear, startOfWeek, subYears } from 'date-fns';
import type { GridCell, Intensity } from '../types';

export const COLUMNS = 53;
export const ROWS = 7;
export const EMPTY_CELLS = Object.freeze({}) as Record<string, Intensity>;

export function dateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

function rollingProfileWindow(year: number, referenceDate = new Date()) {
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  if (year !== today.getFullYear()) {
    const jan1 = startOfYear(new Date(year, 0, 1));
    return {
      start: addDays(jan1, -getDay(jan1)),
      end: new Date(year, 11, 31),
      mode: 'year',
    };
  }

  const start = startOfWeek(subYears(today, 1), { weekStartsOn: 0 });
  return {
    start,
    end: today,
    mode: 'rolling',
  };
}

export function buildCalendarGrid(year: number, cells: Record<string, Intensity> = EMPTY_CELLS, referenceDate = new Date()): GridCell[] {
  const window = rollingProfileWindow(year, referenceDate);

  return Array.from({ length: COLUMNS * ROWS }, (_, index) => {
    const column = Math.floor(index / ROWS);
    const row = index % ROWS;
    const date = addDays(window.start, index);
    const key = dateKey(date);

    return {
      column,
      row,
      date,
      dateKey: key,
      inYear: window.mode === 'rolling' ? !isBefore(date, window.start) && !isAfter(date, window.end) : isSameYear(date, new Date(year, 0, 1)),
      intensity: cells[key] ?? 0,
    };
  });
}

export function monthLabels(year: number, referenceDate = new Date()): { label: string; column: number }[] {
  const grid = buildCalendarGrid(year, EMPTY_CELLS, referenceDate);
  const labels: { label: string; column: number }[] = [];

  grid.forEach((cell) => {
    const isFirstVisibleOfMonth = cell.inYear && cell.date.getDate() <= 7;
    if (!isFirstVisibleOfMonth) return;
    const label = format(cell.date, 'MMM');
    if (labels[labels.length - 1]?.label !== label) labels.push({ label, column: cell.column });
  });

  return labels;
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
