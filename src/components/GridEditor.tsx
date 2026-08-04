import { format } from 'date-fns';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildCalendarGrid, monthLabels } from '../lib/calendarGrid';
import type { Intensity, Tool } from '../types';
import { colors } from './Toolbar';

export function GridEditor({
  year,
  cells,
  tool,
  intensity,
  onPaint,
}: {
  year: number;
  cells: Record<string, Intensity>;
  tool: Tool;
  intensity: Intensity;
  onPaint: (dateKey: string, intensity: Intensity) => void;
}) {
  const grid = useMemo(() => buildCalendarGrid(year, cells), [year, cells]);
  const months = useMemo(() => monthLabels(year), [year]);
  const [dragging, setDragging] = useState(false);
  const lastPainted = useRef<string | null>(null);
  const paint = (dateKey: string) => {
    if (lastPainted.current === dateKey) return;
    lastPainted.current = dateKey;
    onPaint(dateKey, intensity);
  };

  useEffect(() => {
    const stopDragging = () => {
      setDragging(false);
      lastPainted.current = null;
    };
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);
    return () => {
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
    };
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const paintUnderPointer = (event: PointerEvent) => {
      const element = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>('[data-date-key]');
      const dateKey = element?.dataset.dateKey;
      if (dateKey && element.dataset.inYear === 'true') paint(dateKey);
    };
    window.addEventListener('pointermove', paintUnderPointer);
    return () => window.removeEventListener('pointermove', paintUnderPointer);
  }, [dragging, intensity]);

  return (
    <section className="min-w-0 rounded-lg border border-line bg-panel p-3 shadow-glow">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Contribution Canvas</h2>
          <p className="text-xs text-slate-400">Click or drag to draw. Current-year mode follows GitHub's rolling one-year profile window ending today.</p>
        </div>
        <div className="text-xs text-slate-400">{grid.filter((cell) => cell.inYear && cell.intensity > 0).length} filled days</div>
      </div>
      <div className="max-w-full pb-2">
        <div className="w-full">
          <div className="ml-7 grid h-5 gap-0.5 sm:ml-10" style={{ gridTemplateColumns: 'repeat(53, minmax(0, 1fr))' }}>
            {months.map((month) => (
              <div key={`${month.label}-${month.column}`} className="overflow-hidden text-[9px] text-slate-400 sm:text-xs" style={{ gridColumnStart: month.column + 1 }}>
                {month.label}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[1.35rem_minmax(0,1fr)] gap-1 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-2">
            <div className="grid grid-rows-7 gap-0.5 text-right text-[9px] leading-none text-slate-500 sm:text-[11px]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                <div key={day} className={index % 2 ? '' : 'opacity-0'}>{day}</div>
              ))}
            </div>
            <div
              className="grid w-full touch-none gap-0.5"
              style={{ gridTemplateColumns: 'repeat(53, 1fr)', gridTemplateRows: 'repeat(7, 1fr)' }}
              onPointerLeave={() => {
                setDragging(false);
                lastPainted.current = null;
              }}
              onPointerMove={(event) => {
                if (!dragging) return;
                const element = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>('[data-date-key]');
                const dateKey = element?.dataset.dateKey;
                if (dateKey && element.dataset.inYear === 'true') paint(dateKey);
              }}
            >
              {grid.map((cell) => (
                <button
                  key={cell.dateKey}
                  data-date-key={cell.dateKey}
                  data-in-year={cell.inYear}
                  title={`${format(cell.date, 'EEEE, MMM d, yyyy')} - ${cell.intensity === 0 ? 'empty' : `level ${cell.intensity}`}`}
                  aria-label={`${cell.dateKey}, intensity ${cell.intensity}`}
                  disabled={!cell.inYear}
                  className={`aspect-square w-full min-w-0 rounded-[2px] border border-black/20 transition hover:ring-2 hover:ring-cyan-200 sm:rounded-[3px] ${
                    cell.inYear ? '' : 'opacity-25'
                  }`}
                  style={{
                    backgroundColor: colors[cell.intensity],
                    gridColumnStart: cell.column + 1,
                    gridRowStart: cell.row + 1,
                  }}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    if (!cell.inYear) return;
                    setDragging(true);
                    paint(cell.dateKey);
                  }}
                  onClick={() => {
                    if (!cell.inYear) return;
                    paint(cell.dateKey);
                  }}
                  onPointerEnter={() => {
                    if (dragging && cell.inYear) paint(cell.dateKey);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
