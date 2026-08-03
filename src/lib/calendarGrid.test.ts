import { describe, expect, it } from 'vitest';
import { buildCalendarGrid, dateKey } from './calendarGrid';

describe('buildCalendarGrid', () => {
  it('maps 2024 leap year dates without shifting', () => {
    const grid = buildCalendarGrid(2024);
    expect(grid).toHaveLength(371);
    expect(grid.find((cell) => cell.dateKey === '2024-01-01')).toMatchObject({ column: 0, row: 1, inYear: true });
    expect(grid.find((cell) => cell.dateKey === '2024-02-29')?.inYear).toBe(true);
    expect(grid.find((cell) => cell.dateKey === '2024-12-31')).toMatchObject({ column: 52, row: 2, inYear: true });
  });

  it('mutes dates outside the target year', () => {
    const grid = buildCalendarGrid(2026);
    expect(grid[0].dateKey).toBe('2025-12-28');
    expect(grid[0].inYear).toBe(false);
    expect(dateKey(new Date(2026, 0, 1))).toBe('2026-01-01');
  });
});
