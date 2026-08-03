import type { Align, CustomPreset, Intensity, TextSize } from '../types';
import { buildCalendarGrid } from './calendarGrid';
import { defaultCustomPresets } from './defaultPresets';

export type TemplateName =
  | 'Heart'
  | 'Smiley'
  | 'Cat'
  | 'HELLO'
  | 'CODE'
  | 'Invader'
  | 'Checkerboard'
  | 'Random';

export const templateNames: TemplateName[] = [
  'Heart',
  'Smiley',
  'Cat',
  'HELLO',
  'CODE',
  'Invader',
  'Checkerboard',
  'Random',
];

export const promotedPresetNames = defaultCustomPresets.map((preset) => preset.name);

const font: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '01010', '00100', '00100', '00100', '01010', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};

export const supportedTextCharacters = Object.keys(font);

function stretch(grid: string[], factor: number): string[] {
  return grid.map((row) => [...row].map((value) => value.repeat(factor)).join(''));
}

function normalizeArt(rows: string[]): string[] {
  const width = Math.max(...rows.map((row) => row.length));
  return rows.map((row) => row.padEnd(width, '0'));
}

function scaleToWidth(rows: string[], targetWidth: number): string[] {
  const source = normalizeArt(rows);
  const sourceWidth = source[0].length;
  return source.map((row) =>
    Array.from({ length: targetWidth }, (_, index) => {
      const sourceIndex = Math.floor((index / targetWidth) * sourceWidth);
      return row[sourceIndex] ?? '0';
    }).join(''),
  );
}

function scaleGlyph(rows: string[], targetWidth: number): string[] {
  return scaleToWidth(rows, targetWidth);
}

function paint(grid: string[], offsetColumn: number, intensity: Intensity, year: number) {
  const cells: Record<string, Intensity> = {};
  const calendar = buildCalendarGrid(year);
  grid.forEach((rowValue, row) => {
    [...rowValue].forEach((value, x) => {
      const column = x + offsetColumn;
      const cell = calendar.find((item) => item.column === column && item.row === row);
      if (value === '1' && cell?.inYear) cells[cell.dateKey] = intensity;
    });
  });
  return cells;
}

export function renderTextToCells(text: string, year: number, align: Align, intensity: Intensity, size: TextSize = 'large') {
  const rows = Array.from({ length: 7 }, () => '');
  const letters = text.toUpperCase().replace(/[^A-Z ]/g, '').slice(0, 8);
  const gap = 1;
  const targetWidth = size === 'small' ? 25 : size === 'medium' ? 37 : 49;
  const readableGlyphWidth = 5;
  const glyphWidth =
    size === 'small'
      ? readableGlyphWidth
      : letters.length <= 2
        ? size === 'medium' ? 11 : 15
        : Math.max(readableGlyphWidth, Math.floor((targetWidth - Math.max(0, letters.length - 1) * gap) / Math.max(1, letters.length)));
  [...letters].forEach((char, charIndex) => {
    const glyph = char === ' ' ? Array(7).fill('000') : font[char] ?? font.A;
    const scaledGlyph = scaleGlyph(glyph, char === ' ' ? Math.max(2, Math.floor(glyphWidth / 2)) : glyphWidth);
    glyph.forEach((line, index) => {
      rows[index] += `${scaledGlyph[index]}${charIndex === letters.length - 1 ? '' : '0'.repeat(gap)}`;
    });
  });
  const normalizedRows = normalizeArt(rows);
  const width = Math.max(...normalizedRows.map((row) => row.length), 0);
  const offset = align === 'left' ? 2 : align === 'right' ? Math.max(0, 51 - width) : Math.max(0, Math.floor((53 - width) / 2));
  return paint(normalizedRows, offset, intensity, year);
}

export function applyTemplate(name: TemplateName, year: number, intensity: Intensity): Record<string, Intensity> {
  if (name === 'HELLO' || name === 'CODE') {
    return renderTextToCells(name, year, 'center', intensity);
  }
  if (name === 'Checkerboard') {
    const cells: Record<string, Intensity> = {};
    buildCalendarGrid(year).forEach((cell) => {
      if (cell.inYear && (cell.column + cell.row) % 2 === 0) cells[cell.dateKey] = ((cell.column % 4) + 1) as Intensity;
    });
    return cells;
  }
  if (name === 'Random') {
    const cells: Record<string, Intensity> = {};
    buildCalendarGrid(year).forEach((cell) => {
      if (cell.inYear && Math.random() > 0.68) cells[cell.dateKey] = (1 + Math.floor(Math.random() * 4)) as Intensity;
    });
    return cells;
  }

  const art: Record<TemplateName, string[]> = {
    Heart: [
      '0001100011000',
      '0011110111100',
      '0111111111110',
      '0111111111110',
      '0011111111100',
      '0001111111000',
      '0000111110000',
    ],
    Smiley: ['010010', '010010', '000000', '000000', '100001', '011110', '000000'],
    Cat: [
      '000100000000000000001000',
      '001110000000000000011100',
      '011111111111111111111110',
      '111100111111111100111111',
      '111111111000011111111111',
      '011111111111111111111110',
      '001111111111111111111100',
    ],
    Invader: ['00100100', '01111110', '11011011', '11111111', '10111101', '10100101', '01000010'],
    HELLO: [],
    CODE: [],
    Checkerboard: [],
    Random: [],
  };
  const scaled = name === 'Cat' || name === 'Heart' ? art[name] : stretch(art[name], 2);
  const width = Math.max(...scaled.map((row) => row.length));
  return paint(scaled, Math.floor((53 - width) / 2), intensity, year);
}

export function applyPositionPreset(preset: CustomPreset, year: number): Record<string, Intensity> {
  const grid = buildCalendarGrid(year);
  const cells: Record<string, Intensity> = {};
  preset.cells.forEach((presetCell) => {
    const cell = grid.find((item) => item.inYear && item.column === presetCell.column && item.row === presetCell.row);
    if (cell) cells[cell.dateKey] = presetCell.intensity;
  });
  return cells;
}

export function customPresetToSource(preset: CustomPreset): string {
  const safeName = preset.name.replaceAll('\\', '\\\\').replaceAll("'", "\\'");
  const cells = preset.cells
    .map((cell) => `    { column: ${cell.column}, row: ${cell.row}, intensity: ${cell.intensity} },`)
    .join('\n');

  return `  {
    id: '${preset.id}',
    name: '${safeName}',
    cells: [
${cells}
    ],
  },`;
}

export { defaultCustomPresets };
