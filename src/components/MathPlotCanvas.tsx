import React, { useMemo, useState } from 'react';

export interface PlotSeries {
  id: string;
  label: string;
  color: string;
  points: Array<{ x: number; y: number }>;
  dashed?: boolean;
  strokeWidth?: number;
}

export interface PlotMarker {
  x: number;
  y: number;
  label?: string;
  color: string;
  radius?: number;
  ring?: boolean;
}

export interface PlotPolygon {
  points: Array<{ x: number; y: number }>;
  fill: string;
  stroke: string;
}

export interface PlotSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  dashed?: boolean;
  strokeWidth?: number;
}

interface MathPlotCanvasProps {
  title: string;
  subtitle?: string;
  series: PlotSeries[];
  markers?: PlotMarker[];
  polygons?: PlotPolygon[];
  segments?: PlotSegment[];
  xBounds?: [number, number];
  yBounds?: [number, number];
  xLabel?: string;
  yLabel?: string;
  height?: number;
}

function niceTicks(min: number, max: number, count = 6): number[] {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return [min];
  const rawStep = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  let step = mag;
  if (norm >= 5) step = 5 * mag;
  else if (norm >= 2) step = 2 * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    ticks.push(Math.abs(v) < 1e-10 ? 0 : Number(v.toFixed(8)));
  }
  return ticks;
}

export const MathPlotCanvas: React.FC<MathPlotCanvasProps> = ({
  title,
  subtitle,
  series,
  markers = [],
  polygons = [],
  segments = [],
  xBounds,
  yBounds,
  xLabel = 'x',
  yLabel = 'y',
  height = 380,
}) => {
  const width = 760;
  const pad = { top: 24, right: 24, bottom: 40, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const [probe, setProbe] = useState<{ x: number; y: number; px: number; py: number } | null>(null);

  const bounds = useMemo(() => {
    const allX: number[] = [];
    const allY: number[] = [];
    series.forEach((s) =>
      s.points.forEach((p) => {
        if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
          allX.push(p.x);
          allY.push(p.y);
        }
      }),
    );
    markers.forEach((m) => {
      if (Number.isFinite(m.x) && Number.isFinite(m.y)) {
        allX.push(m.x);
        allY.push(m.y);
      }
    });
    polygons.forEach((poly) =>
      poly.points.forEach((p) => {
        if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
          allX.push(p.x);
          allY.push(p.y);
        }
      }),
    );

    let xMin = xBounds ? xBounds[0] : allX.length ? Math.min(...allX) : -5;
    let xMax = xBounds ? xBounds[1] : allX.length ? Math.max(...allX) : 5;
    let yMin = yBounds ? yBounds[0] : allY.length ? Math.min(...allY) : -5;
    let yMax = yBounds ? yBounds[1] : allY.length ? Math.max(...allY) : 5;

    if (Math.abs(xMax - xMin) < 1e-9) {
      xMin -= 1;
      xMax += 1;
    } else if (!xBounds) {
      const dx = (xMax - xMin) * 0.08;
      xMin -= dx;
      xMax += dx;
    }

    if (Math.abs(yMax - yMin) < 1e-9) {
      yMin -= 1;
      yMax += 1;
    } else if (!yBounds) {
      const dy = (yMax - yMin) * 0.12;
      yMin -= dy;
      yMax += dy;
    }

    return { xMin, xMax, yMin, yMax };
  }, [series, markers, polygons, xBounds, yBounds]);

  const toPxX = (x: number) => pad.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotW;
  const toPxY = (y: number) => pad.top + ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * plotH;

  const xTicks = useMemo(() => niceTicks(bounds.xMin, bounds.xMax, 7), [bounds]);
  const yTicks = useMemo(() => niceTicks(bounds.yMin, bounds.yMax, 5), [bounds]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    if (px < pad.left || px > width - pad.right || py < pad.top || py > height - pad.bottom) {
      setProbe(null);
      return;
    }
    const x = bounds.xMin + ((px - pad.left) / plotW) * (bounds.xMax - bounds.xMin);
    const y = bounds.yMax - ((py - pad.top) / plotH) * (bounds.yMax - bounds.yMin);
    setProbe({ x, y, px, py });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-3 h-0.5"
                style={{
                  backgroundColor: s.color,
                  borderBottom: s.dashed ? `2px dashed ${s.color}` : undefined,
                }}
              />
              <span>{s.label}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="relative p-2 bg-white">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setProbe(null)}
        >
          <defs>
            <clipPath id="plot-area-clip">
              <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {/* Gridlines */}
          {xTicks.map((tx) => {
            const px = toPxX(tx);
            return (
              <g key={`xt-${tx}`}>
                <line
                  x1={px}
                  y1={pad.top}
                  x2={px}
                  y2={height - pad.bottom}
                  stroke={Math.abs(tx) < 1e-9 ? '#94A3B8' : '#E2E8F0'}
                  strokeWidth={Math.abs(tx) < 1e-9 ? 1.2 : 0.8}
                />
                <text
                  x={px}
                  y={height - pad.bottom + 16}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {Number(tx.toPrecision(4))}
                </text>
              </g>
            );
          })}

          {yTicks.map((ty) => {
            const py = toPxY(ty);
            return (
              <g key={`yt-${ty}`}>
                <line
                  x1={pad.left}
                  y1={py}
                  x2={width - pad.right}
                  y2={py}
                  stroke={Math.abs(ty) < 1e-9 ? '#94A3B8' : '#E2E8F0'}
                  strokeWidth={Math.abs(ty) < 1e-9 ? 1.2 : 0.8}
                />
                <text
                  x={pad.left - 8}
                  y={py + 3}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {Number(ty.toPrecision(4))}
                </text>
              </g>
            );
          })}

          {/* Axis Labels */}
          <text
            x={pad.left + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            className="fill-slate-500 text-[11px] font-medium"
          >
            {xLabel}
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-500 text-[11px] font-medium"
          >
            {yLabel}
          </text>

          <g clipPath="url(#plot-area-clip)">
            {/* Shaded quadrature / areas */}
            {polygons.map((poly, idx) => {
              const pts = poly.points
                .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
                .map((p) => `${toPxX(p.x)},${toPxY(p.y)}`)
                .join(' ');
              if (!pts) return null;
              return (
                <polygon
                  key={`poly-${idx}`}
                  points={pts}
                  fill={poly.fill}
                  stroke={poly.stroke}
                  strokeWidth={1}
                />
              );
            })}

            {/* Auxiliary Segments (e.g., residuals, tangents, secants) */}
            {segments.map((seg, idx) => (
              <line
                key={`seg-${idx}`}
                x1={toPxX(seg.x1)}
                y1={toPxY(seg.y1)}
                x2={toPxX(seg.x2)}
                y2={toPxY(seg.y2)}
                stroke={seg.color}
                strokeWidth={seg.strokeWidth ?? 1.5}
                strokeDasharray={seg.dashed ? '4 4' : undefined}
              />
            ))}

            {/* Curves */}
            {series.map((s) => {
              const valid = s.points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
              if (valid.length < 2) return null;
              const d = valid
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toPxX(p.x).toFixed(2)} ${toPxY(p.y).toFixed(2)}`)
                .join(' ');
              return (
                <path
                  key={s.id}
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.strokeWidth ?? 2}
                  strokeDasharray={s.dashed ? '6 4' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Data Markers */}
            {markers.map((m, idx) => {
              if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return null;
              const cx = toPxX(m.x);
              const cy = toPxY(m.y);
              return (
                <g key={`mk-${idx}`}>
                  {m.ring && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={(m.radius ?? 5) + 4}
                      fill="none"
                      stroke={m.color}
                      strokeWidth={1.5}
                      opacity={0.45}
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={m.radius ?? 4.5}
                    fill={m.color}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  {m.label && (
                    <text
                      x={cx + 8}
                      y={cy - 8}
                      className="fill-slate-800 text-[10px] font-mono font-medium"
                    >
                      {m.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Outer plot border */}
          <rect
            x={pad.left}
            y={pad.top}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth={1}
          />

          {/* Crosshair probe */}
          {probe && (
            <g pointerEvents="none">
              <line
                x1={probe.px}
                y1={pad.top}
                x2={probe.px}
                y2={height - pad.bottom}
                stroke="#64748B"
                strokeWidth={0.8}
                strokeDasharray="3 3"
              />
              <line
                x1={pad.left}
                y1={probe.py}
                x2={width - pad.right}
                y2={probe.py}
                stroke="#64748B"
                strokeWidth={0.8}
                strokeDasharray="3 3"
              />
            </g>
          )}
        </svg>

        {probe && (
          <div className="absolute top-4 right-5 px-2.5 py-1 bg-slate-900/90 text-white text-[11px] font-mono tabular-nums rounded pointer-events-none">
            x = {probe.x.toFixed(4)} · y = {probe.y.toFixed(4)}
          </div>
        )}
      </div>
    </div>
  );
};
