import { describe, expect, it } from 'vitest';
import { buildCalendarGrid } from './calendarGrid';
import { applyTemplate, renderTextToCells, supportedTextCharacters, templateNames } from './templates';
import type { Align, TextSize } from '../types';

function boundsFor(cells: Record<string, number>, year = 2025) {
  const grid = buildCalendarGrid(year);
  const painted = grid.filter((cell) => cells[cell.dateKey] > 0);
  return {
    columns: new Set(painted.map((cell) => cell.column)),
    rows: new Set(painted.map((cell) => cell.row)),
    minColumn: Math.min(...painted.map((cell) => cell.column)),
    maxColumn: Math.max(...painted.map((cell) => cell.column)),
  };
}

describe('templates', () => {
  it('paints every built-in template into the selected year', () => {
    for (const template of templateNames) {
      const cells = applyTemplate(template, 2025, 3);
      expect(Object.keys(cells).length).toBeGreaterThan(0);
      expect(Object.keys(cells).every((dateKey) => dateKey.startsWith('2025-'))).toBe(true);
    }
  });

  it('renders text without exceeding visible year cells', () => {
    const cells = renderTextToCells('HELLO', 2024, 'center', 4);
    expect(Object.keys(cells).length).toBeGreaterThan(40);
    expect(Object.values(cells).every((intensity) => intensity === 4)).toBe(true);
  });

  it('supports every alphabet letter without fallback gaps', () => {
    expect(supportedTextCharacters.sort().join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    for (const letter of supportedTextCharacters) {
      expect(Object.keys(renderTextToCells(letter, 2025, 'center', 3)).length).toBeGreaterThan(0);
    }
  });

  it('renders many word styles across sizes and alignments', () => {
    const words = [
      'A',
      'AI',
      'HELLO',
      'CODE',
      'GIT',
      'PIXEL',
      'BUILD',
      'JAZZ',
      'QUIZ',
      'TYPE',
      'WAVE',
      'BOX',
      'DEV OPS',
      'A B C',
      'MIXED',
      'STACK',
      'REACT',
      'VITE',
      'ZIGZAG',
    ];
    const sizes: TextSize[] = ['small', 'medium', 'large'];
    const aligns: Align[] = ['left', 'center', 'right'];

    for (const word of words) {
      for (const size of sizes) {
        for (const align of aligns) {
          const cells = renderTextToCells(word, 2025, align, 2, size);
          const keys = Object.keys(cells);
          expect(keys.length, `${word}/${size}/${align}`).toBeGreaterThan(0);
          expect(keys.every((dateKey) => dateKey.startsWith('2025-')), `${word}/${size}/${align}`).toBe(true);
          expect(Object.values(cells).every((value) => value === 2), `${word}/${size}/${align}`).toBe(true);
          const bounds = boundsFor(cells);
          expect(bounds.rows.size, `${word}/${size}/${align}`).toBeGreaterThan(1);
          expect(bounds.minColumn, `${word}/${size}/${align}`).toBeGreaterThanOrEqual(0);
          expect(bounds.maxColumn, `${word}/${size}/${align}`).toBeLessThan(53);
        }
      }
    }
  });

  it('keeps small text wide enough to preserve letter shapes', () => {
    const shortBounds = boundsFor(renderTextToCells('A', 2025, 'left', 3, 'small'));
    const longBounds = boundsFor(renderTextToCells('ZIGZAG', 2025, 'left', 3, 'small'));

    expect(shortBounds.columns.size).toBeGreaterThanOrEqual(4);
    expect(longBounds.maxColumn - longBounds.minColumn + 1).toBeGreaterThanOrEqual(35);
    expect(longBounds.maxColumn).toBeLessThan(53);
  });
});
