import { describe, expect, it } from 'vitest';
import { buildCalendarGrid, dateKey } from './calendarGrid';

describe('buildCalendarGrid', () => {
  it('maps 2024 leap year dates without shifting', () => {
    const grid = buildCalendarGrid(2024, {}, new Date(2026, 7, 4));
    expect(grid).toHaveLength(371);
    expect(grid.find((cell) => cell.dateKey === '2024-01-01')).toMatchObject({ column: 0, row: 1, inYear: true });
    expect(grid.find((cell) => cell.dateKey === '2024-02-29')?.inYear).toBe(true);
    expect(grid.find((cell) => cell.dateKey === '2024-12-31')).toMatchObject({ column: 52, row: 2, inYear: true });
  });

  it('mutes dates outside the target year', () => {
    const grid = buildCalendarGrid(2026, {}, new Date(2027, 7, 4));
    expect(grid[0].dateKey).toBe('2025-12-28');
    expect(grid[0].inYear).toBe(false);
    expect(dateKey(new Date(2026, 0, 1))).toBe('2026-01-01');
  });

  it('maps the current year to GitHub profile rolling window ending today', () => {
    const grid = buildCalendarGrid(2026, {}, new Date(2026, 7, 4));
    expect(grid[0]).toMatchObject({ dateKey: '2025-08-03', column: 0, row: 0, inYear: true });
    expect(grid.find((cell) => cell.dateKey === '2026-08-04')).toMatchObject({ column: 52, row: 2, inYear: true });
    expect(grid.find((cell) => cell.dateKey === '2026-08-05')?.inYear).toBe(false);
  });
});
