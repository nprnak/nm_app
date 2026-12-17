import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Code2, Pause, Play, Plus, RotateCcw, SkipBack, SkipForward, Trash2 } from 'lucide-react';
import { CHAPTERS, METHODS, MethodDefinition } from '../data/methodCatalog';
import extractedNotebooks from '../data/extractedNotebooks.json';
import { METHOD_THEORIES } from '../data/methodTheories';
import { compileMathExpr, formatNum } from '../lib/mathParser';
import {
  DataPoint,
  IntegrationRuleKind,
  InterpolationKind,
  RootMethodKind,
  compareAllIntegrationRules,
  computeIntegration,
  computeInterpolation,
  computeRegression,
  invertMatrixMethod,
  solveJacobian2D,
  solveLUFactorizationMethod,
  solveLinearSystemMethod,
  solveODEComparison,
  solvePowerEigenMethod,
  solveRootMethod,
} from '../lib/numericalMethods';
import { MathPlotCanvas, PlotMarker, PlotPolygon, PlotSegment, PlotSeries } from './MathPlotCanvas';
import { MathText } from './MathText';

interface NumericalWorkbenchProps {
  selectedMethodId: string;
  onSelectMethod: (id: string) => void;
  exploredMethods: string[];
  onOpenManualSection: (sectionId: string) => void;
}

type BottomTab = 'steps' | 'theory' | 'compare' | 'notebook';

interface RawNotebookEntry {
  file: string;
  cells: Array<{ type: string; source: string }>;
}

const NOTEBOOK_MAP = new Map<string, RawNotebookEntry>(
  (extractedNotebooks as RawNotebookEntry[]).map((nb) => [nb.file, nb]),
);

const DEFAULT_REGRESSION_DATA: Record<string, DataPoint[]> = {
  'linear-regression': [
    { x: 1, y: 10 },
    { x: 2, y: 8 },
    { x: 3, y: 6 },
    { x: 4, y: 5 },
    { x: 5, y: 4 },
  ],
  'exponential-regression': [
    { x: 1, y: 2.7 },
    { x: 2, y: 7.4 },
    { x: 3, y: 20.1 },
    { x: 4, y: 54.6 },
    { x: 5, y: 148.4 },
  ],
  'power-regression': [
    { x: 1, y: 2 },
    { x: 2, y: 8 },
    { x: 3, y: 18 },
    { x: 4, y: 32 },
    { x: 5, y: 50 },
    { x: 6, y: 72 },
  ],
  'quadratic-regression': [
    { x: 1, y: 1 },
    { x: 2, y: 4 },
    { x: 3, y: 9 },
    { x: 4, y: 16 },
    { x: 5, y: 25 },
  ],
};

const DEFAULT_INTERP_DATA: DataPoint[] = [
  { x: 1, y: 10 },
  { x: 2, y: 22 },
  { x: 3, y: 35 },
  { x: 4, y: 49 },
  { x: 5, y: 56 },
];

const DEFAULT_MATRIX_A = [
  [2, 4, -6],
  [1, 3, 1],
  [2, -4, -2],
];
const DEFAULT_VECTOR_B = [-8, 10, -12];

const DEFAULT_POWER_A = [
  [8, -3, 8],
  [-3, 8, -3],
  [8, -3, 8],
];

export const NumericalWorkbench: React.FC<NumericalWorkbenchProps> = ({
  selectedMethodId,
  onSelectMethod,
  onOpenManualSection,
}) => {
  const activeMethod: MethodDefinition = useMemo(
    () => METHODS.find((m) => m.id === selectedMethodId) ?? METHODS[0],
    [selectedMethodId],
  );

  const [bottomTab, setBottomTab] = useState<BottomTab>('steps');
  const [showRawMarkdown, setShowRawMarkdown] = useState<boolean>(false);

  // Regression & Interpolation state
  const [regPoints, setRegPoints] = useState<DataPoint[]>(DEFAULT_REGRESSION_DATA['linear-regression']);
  const [interpPoints, setInterpPoints] = useState<DataPoint[]>(DEFAULT_INTERP_DATA);
  const [interpQueryX, setInterpQueryX] = useState<number>(2.5);

  // Root finding state
  const [rootExpr, setRootExpr] = useState<string>('x * sin(x) + cos(x)');
  const [rootDerivExpr, setRootDerivExpr] = useState<string>('');
  const [rootA, setRootA] = useState<number>(2);
  const [rootB, setRootB] = useState<number>(3);
  const [rootX0, setRootX0] = useState<number>(2.5);
  const [rootX1, setRootX1] = useState<number>(3.0);
  const [rootTol, setRootTol] = useState<number>(1e-5);
  const [rootMaxIter, setRootMaxIter] = useState<number>(30);
  const [playStep, setPlayStep] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Integration state
  const [intExpr, setIntExpr] = useState<string>('1 / (1 + x^2)');
  const [intA, setIntA] = useState<number>(0);
  const [intB, setIntB] = useState<number>(6);
  const [intN, setIntN] = useState<number>(6);

  // Linear Algebra state
  const [matrixSize, setMatrixSize] = useState<number>(3);
  const [matrixA, setMatrixA] = useState<number[][]>(DEFAULT_MATRIX_A);
  const [vectorB, setVectorB] = useState<number[]>(DEFAULT_VECTOR_B);
  const [powerVec, setPowerVec] = useState<number[]>([1, 0, 0]);
  const [matrixStepIdx, setMatrixStepIdx] = useState<number>(0);
  const [jacF1, setJacF1] = useState<string>('x^2 + y^2 - 4');
  const [jacF2, setJacF2] = useState<string>('x - y - 1');
  const [jacX0, setJacX0] = useState<number>(1);
  const [jacY0, setJacY0] = useState<number>(1);
  const [jacIter, setJacIter] = useState<number>(6);

  // ODE state
  const [odeExpr, setOdeExpr] = useState<string>('x + y');
  const [odeExactExpr, setOdeExactExpr] = useState<string>('2 * exp(x) - x - 1');
  const [odeX0, setOdeX0] = useState<number>(0);
  const [odeY0, setOdeY0] = useState<number>(1);
  const [odeH, setOdeH] = useState<number>(0.1);
  const [odeN, setOdeN] = useState<number>(10);
  const [showEuler, setShowEuler] = useState<boolean>(true);
  const [showRK2, setShowRK2] = useState<boolean>(true);
  const [showRK4, setShowRK4] = useState<boolean>(true);
  const [showExact, setShowExact] = useState<boolean>(true);

  // Load sensible method-specific defaults on method switch
  useEffect(() => {
    setIsPlaying(false);
    setMatrixStepIdx(0);
    if (activeMethod.chapter === 'regression' && DEFAULT_REGRESSION_DATA[activeMethod.id]) {
      setRegPoints(DEFAULT_REGRESSION_DATA[activeMethod.id]);
    }
    if (activeMethod.id === 'power-method') {
      setMatrixSize(3);
      setMatrixA(DEFAULT_POWER_A);
      setPowerVec([1, 0, 0]);
    } else if (activeMethod.chapter === 'linalg' && activeMethod.id !== 'jacobian-system') {
      setMatrixSize(3);
      setMatrixA(DEFAULT_MATRIX_A);
      setVectorB(DEFAULT_VECTOR_B);
    }
  }, [activeMethod.id, activeMethod.chapter]);

  // Compute results cleanly
  const regResult = useMemo(() => {
    if (activeMethod.chapter !== 'regression') return null;
    const map: Record<string, 'linear' | 'exponential' | 'power' | 'quadratic'> = {
      'linear-regression': 'linear',
      'exponential-regression': 'exponential',
      'power-regression': 'power',
      'quadratic-regression': 'quadratic',
    };
    return computeRegression(map[activeMethod.id] ?? 'linear', regPoints);
  }, [activeMethod.chapter, activeMethod.id, regPoints]);

  const rootResult = useMemo(() => {
    if (activeMethod.chapter !== 'roots') return null;
    return solveRootMethod(activeMethod.id as RootMethodKind, rootExpr, {
      a: rootA,
      b: rootB,
      x0: rootX0,
      x1: rootX1,
      tol: rootTol,
      maxIter: rootMaxIter,
      dfExpr: rootDerivExpr,
    });
  }, [activeMethod.chapter, activeMethod.id, rootExpr, rootA, rootB, rootX0, rootX1, rootTol, rootMaxIter, rootDerivExpr]);

  useEffect(() => {
    if (rootResult && rootResult.iterations.length > 0) {
      setPlayStep(rootResult.iterations.length);
    } else {
      setPlayStep(1);
    }
  }, [rootResult]);

  useEffect(() => {
    if (!isPlaying || !rootResult) return;
    const maxS = rootResult.iterations.length;
    if (playStep >= maxS) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => setPlayStep((s) => Math.min(maxS, s + 1)), 650);
    return () => clearTimeout(timer);
  }, [isPlaying, playStep, rootResult]);

  const interpResult = useMemo(() => {
    if (activeMethod.chapter !== 'interpolation') return null;
    return computeInterpolation(activeMethod.id as InterpolationKind, interpPoints, interpQueryX);
  }, [activeMethod.chapter, activeMethod.id, interpPoints, interpQueryX]);

  const intResult = useMemo(() => {
    if (activeMethod.chapter !== 'integration') return null;
    return computeIntegration(activeMethod.id as IntegrationRuleKind, intExpr, intA, intB, intN);
  }, [activeMethod.chapter, activeMethod.id, intExpr, intA, intB, intN]);

  const allIntComparison = useMemo(() => {
    if (activeMethod.chapter !== 'integration') return [];
    return compareAllIntegrationRules(intExpr, intA, intB, intN);
  }, [activeMethod.chapter, intExpr, intA, intB, intN]);

  const linalgResult = useMemo(() => {
    if (activeMethod.chapter !== 'linalg') return null;
    if (activeMethod.id === 'gauss-normal' || activeMethod.id === 'gauss-partial' || activeMethod.id === 'gauss-complete' || activeMethod.id === 'gauss-jordan') {
      return solveLinearSystemMethod(activeMethod.id, matrixA, vectorB);
    }
    if (activeMethod.id === 'matrix-inverse') {
      return invertMatrixMethod(matrixA, vectorB);
    }
    if (activeMethod.id === 'lu-factorization') {
      return solveLUFactorizationMethod(matrixA, vectorB);
    }
    if (activeMethod.id === 'power-method') {
      return solvePowerEigenMethod(matrixA, powerVec, 1e-6, 40);
    }
    return solveJacobian2D(jacF1, jacF2, jacX0, jacY0, jacIter);
  }, [activeMethod.chapter, activeMethod.id, matrixA, vectorB, powerVec, jacF1, jacF2, jacX0, jacY0, jacIter]);

  const odeResult = useMemo(() => {
    if (activeMethod.chapter !== 'ode') return null;
    return solveODEComparison(odeExpr, odeExactExpr, odeX0, odeY0, odeH, odeN);
  }, [activeMethod.chapter, odeExpr, odeExactExpr, odeX0, odeY0, odeH, odeN]);

  // Build Plot data for active chapter
  const plotConfig = useMemo(() => {
    const series: PlotSeries[] = [];
    const markers: PlotMarker[] = [];
    const polygons: PlotPolygon[] = [];
    const segments: PlotSegment[] = [];
    let xBounds: [number, number] | undefined;

    if (activeMethod.chapter === 'regression' && regResult) {
      const xs = regPoints.map((p) => p.x);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const span = Math.max(1, maxX - minX);
      const startX = activeMethod.id === 'power-regression' ? Math.max(0.05, minX - span * 0.08) : minX - span * 0.12;
      const endX = maxX + span * 0.12;
      const curvePts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 120; i++) {
        const xv = startX + (i / 120) * (endX - startX);
        const yv = regResult.predict(xv);
        if (Number.isFinite(yv)) curvePts.push({ x: xv, y: yv });
      }
      series.push({ id: 'fit', label: regResult.equation || 'Fitted Curve', color: '#0284C7', points: curvePts });
      regResult.rows.forEach((r) => {
        markers.push({ x: r.x, y: r.y, color: '#0F172A', radius: 4.5 });
        segments.push({ x1: r.x, y1: r.y, x2: r.x, y2: r.yPred, color: '#D97706', dashed: true, strokeWidth: 1.3 });
      });
    }

    if (activeMethod.chapter === 'roots' && rootResult) {
      const { compiled } = compileMathExpr(rootExpr);
      const lo = Math.min(rootA, rootB, rootX0, rootX1) - 1.5;
      const hi = Math.max(rootA, rootB, rootX0, rootX1) + 1.5;
      xBounds = [lo, hi];
      if (compiled) {
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= 160; i++) {
          const xv = lo + (i / 160) * (hi - lo);
          const yv = compiled.evaluate({ x: xv });
          if (Number.isFinite(yv) && Math.abs(yv) < 500) pts.push({ x: xv, y: yv });
        }
        series.push({ id: 'fx', label: `f(x) = ${rootExpr}`, color: '#0284C7', points: pts });

        const clampedStep = Math.max(1, Math.min(playStep, rootResult.iterations.length));
        const row = rootResult.iterations[clampedStep - 1];
        if (row) {
          if ((activeMethod.id === 'bisection' || activeMethod.id === 'false-position') && row.xLeft !== undefined && row.xRight !== undefined) {
            const fa = compiled.evaluate({ x: row.xLeft });
            const fb = compiled.evaluate({ x: row.xRight });
            markers.push({ x: row.xLeft, y: fa, color: '#64748B', label: `a=${row.xLeft.toFixed(3)}` });
            markers.push({ x: row.xRight, y: fb, color: '#64748B', label: `b=${row.xRight.toFixed(3)}` });
            if (activeMethod.id === 'false-position') {
              segments.push({ x1: row.xLeft, y1: fa, x2: row.xRight, y2: fb, color: '#D97706', dashed: true });
            }
          }
          if (activeMethod.id === 'secant' && row.xLeft !== undefined && row.xRight !== undefined) {
            const fx0 = compiled.evaluate({ x: row.xLeft });
            const fx1 = compiled.evaluate({ x: row.xRight });
            segments.push({ x1: row.xLeft, y1: fx0, x2: row.xRight, y2: fx1, color: '#D97706', dashed: true });
            segments.push({ x1: row.xRight, y1: fx1, x2: row.xCurr, y2: 0, color: '#D97706', dashed: true });
          }
          if (activeMethod.id === 'newton-raphson' && row.xLeft !== undefined) {
            const fxk = compiled.evaluate({ x: row.xLeft });
            segments.push({ x1: row.xLeft, y1: fxk, x2: row.xCurr, y2: 0, color: '#D97706', dashed: true });
            markers.push({ x: row.xLeft, y: fxk, color: '#D97706', label: `xₖ=${row.xLeft.toFixed(3)}` });
          }
          markers.push({
            x: row.xCurr,
            y: row.fxCurr,
            color: '#059669',
            radius: 5.5,
            ring: true,
            label: `Step ${row.iter}: ${row.xCurr.toFixed(5)}`,
          });
        }
      }
    }

    if (activeMethod.chapter === 'interpolation' && interpResult && !interpResult.error) {
      const xs = interpPoints.map((p) => p.x);
      const minX = Math.min(...xs, interpQueryX);
      const maxX = Math.max(...xs, interpQueryX);
      const padX = Math.max(0.5, (maxX - minX) * 0.1);
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 150; i++) {
        const xv = minX - padX + (i / 150) * (maxX - minX + 2 * padX);
        const yv = interpResult.evaluate(xv);
        if (Number.isFinite(yv)) pts.push({ x: xv, y: yv });
      }
      series.push({ id: 'poly', label: 'Interpolating Polynomial P(x)', color: '#0284C7', points: pts });
      interpPoints.forEach((p) => markers.push({ x: p.x, y: p.y, color: '#0F172A', radius: 4.5 }));
      markers.push({
        x: interpResult.xVal,
        y: interpResult.yVal,
        color: '#059669',
        radius: 6,
        ring: true,
        label: `P(${interpResult.xVal}) = ${interpResult.yVal.toFixed(4)}`,
      });
    }

    if (activeMethod.chapter === 'integration' && intResult && !intResult.error) {
      const { compiled } = compileMathExpr(intExpr);
      if (compiled) {
        const span = Math.max(0.5, intB - intA);
        const lo = intA - span * 0.08;
        const hi = intB + span * 0.08;
        xBounds = [lo, hi];
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= 180; i++) {
          const xv = lo + (i / 180) * (hi - lo);
          const yv = compiled.evaluate({ x: xv });
          if (Number.isFinite(yv)) pts.push({ x: xv, y: yv });
        }
        series.push({ id: 'integrand', label: `f(x) = ${intExpr}`, color: '#0284C7', points: pts });

        // Quadrature shaded panels
        const nodes = intResult.nodes;
        if (activeMethod.id === 'trapezoidal') {
          for (let i = 0; i < nodes.length - 1; i++) {
            polygons.push({
              points: [
                { x: nodes[i].x, y: 0 },
                { x: nodes[i].x, y: nodes[i].fx },
                { x: nodes[i + 1].x, y: nodes[i + 1].fx },
                { x: nodes[i + 1].x, y: 0 },
              ],
              fill: 'rgba(2, 132, 199, 0.15)',
              stroke: 'rgba(2, 132, 199, 0.45)',
            });
          }
        } else {
          for (let i = 0; i < nodes.length - 1; i++) {
            const subPts: Array<{ x: number; y: number }> = [{ x: nodes[i].x, y: 0 }];
            for (let k = 0; k <= 12; k++) {
              const xk = nodes[i].x + (k / 12) * (nodes[i + 1].x - nodes[i].x);
              subPts.push({ x: xk, y: compiled.evaluate({ x: xk }) });
            }
            subPts.push({ x: nodes[i + 1].x, y: 0 });
            polygons.push({
              points: subPts,
              fill: i % 2 === 0 ? 'rgba(2, 132, 199, 0.18)' : 'rgba(5, 150, 105, 0.14)',
              stroke: 'rgba(2, 132, 199, 0.4)',
            });
          }
        }
        nodes.forEach((n) => markers.push({ x: n.x, y: n.fx, color: '#0F172A', radius: 3.5 }));
      }
    }

    if (activeMethod.id === 'power-method' && linalgResult?.powerIterations) {
      series.push({
        id: 'lambda',
        label: 'Estimated Dominant λ',
        color: '#0284C7',
        points: linalgResult.powerIterations.map((it) => ({ x: it.iter, y: it.eigenvalue })),
      });
      linalgResult.powerIterations.forEach((it) =>
        markers.push({ x: it.iter, y: it.eigenvalue, color: '#0284C7', radius: 3.5 }),
      );
    }

    if (activeMethod.id === 'jacobian-system' && linalgResult?.jacobianIterations) {
      const pts = [
        { x: jacX0, y: jacY0 },
        ...linalgResult.jacobianIterations.map((r) => ({ x: r.x, y: r.y })),
      ];
      series.push({ id: 'jac-path', label: 'Newton 2D Trajectory', color: '#0284C7', points: pts });
      pts.forEach((p, idx) =>
        markers.push({
          x: p.x,
          y: p.y,
          color: idx === pts.length - 1 ? '#059669' : '#0F172A',
          radius: idx === pts.length - 1 ? 5.5 : 4,
          ring: idx === pts.length - 1,
          label: idx === 0 ? 'Start' : idx === pts.length - 1 ? `(${p.x.toFixed(3)}, ${p.y.toFixed(3)})` : undefined,
        }),
      );
    }

    if (activeMethod.chapter === 'ode' && odeResult && !odeResult.error) {
      if (odeResult.hasExact && showExact) {
        series.push({
          id: 'exact',
          label: 'Exact Solution',
          color: '#0F172A',
          points: odeResult.rows.filter((r) => r.exact !== null).map((r) => ({ x: r.x, y: r.exact! })),
          strokeWidth: 2.2,
        });
      }
      if (showRK4) {
        series.push({
          id: 'rk4',
          label: 'RK4 (4th Order)',
          color: '#059669',
          points: odeResult.rows.map((r) => ({ x: r.x, y: r.rk4 })),
        });
      }
      if (showRK2) {
        series.push({
          id: 'rk2',
          label: 'RK2 (Heun)',
          color: '#0284C7',
          points: odeResult.rows.map((r) => ({ x: r.x, y: r.rk2 })),
          dashed: true,
        });
      }
      if (showEuler) {
        series.push({
          id: 'euler',
          label: "Euler's Method",
          color: '#D97706',
          points: odeResult.rows.map((r) => ({ x: r.x, y: r.euler })),
          dashed: true,
        });
      }
    }

    return { series, markers, polygons, segments, xBounds };
  }, [
    activeMethod.chapter,
    activeMethod.id,
    regResult,
    regPoints,
    rootResult,
    rootExpr,
    rootA,
    rootB,
    rootX0,
    rootX1,
    playStep,
    interpResult,
    interpPoints,
    interpQueryX,
    intResult,
    intExpr,
    intA,
    intB,
    linalgResult,
    jacX0,
    jacY0,
    odeResult,
    showExact,
    showRK4,
    showRK2,
    showEuler,
  ]);

  const resizeMatrix = (newSize: number) => {
    setMatrixSize(newSize);
    setMatrixA((prev) =>
      Array.from({ length: newSize }, (_, r) =>
        Array.from({ length: newSize }, (_, c) => prev[r]?.[c] ?? (r === c ? 2 : 1)),
      ),
    );
    setVectorB((prev) => Array.from({ length: newSize }, (_, r) => prev[r] ?? r + 1));
    setPowerVec((prev) => Array.from({ length: newSize }, (_, r) => prev[r] ?? (r === 0 ? 1 : 0)));
  };

  const hasPlot =
    activeMethod.chapter !== 'linalg' ||
    activeMethod.id === 'power-method' ||
    activeMethod.id === 'jacobian-system';

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Control & Method Rail */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        {/* Method Catalog Selector */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Method Catalog
          </h2>
          <div className="space-y-2.5 max-h-[270px] overflow-y-auto pr-1">
            {CHAPTERS.map((chap) => (
              <div key={chap.id} className="space-y-1">
                <p className="text-[11px] font-semibold text-slate-400">
                  {chap.index}. {chap.label}
                </p>
                <div className="space-y-0.5">
                  {METHODS.filter((m) => m.chapter === chap.id).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMethod(m.id)}
                      className={`w-full text-left px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer ${
                        m.id === activeMethod.id
                          ? 'bg-sky-50 text-sky-800 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {m.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Parameter Controls */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Parameters & Inputs
            </h2>
          </div>

          {/* Regression & Interpolation Points Editor */}
          {(activeMethod.chapter === 'regression' || activeMethod.chapter === 'interpolation') && (
            <div className="space-y-3">
              {activeMethod.chapter === 'interpolation' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Query Point x = <span className="font-mono">{interpQueryX}</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={interpQueryX}
                    onChange={(e) => setInterpQueryX(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded focus:outline-none focus:border-sky-600"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <div className="grid grid-cols-12 gap-1.5 text-[11px] font-mono text-slate-500">
                  <span className="col-span-5">x</span>
                  <span className="col-span-5">y</span>
                  <span className="col-span-2" />
                </div>
                {(activeMethod.chapter === 'regression' ? regPoints : interpPoints).map((pt, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="number"
                      step="any"
                      value={pt.x}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const setter = activeMethod.chapter === 'regression' ? setRegPoints : setInterpPoints;
                        setter((prev) => prev.map((p, i) => (i === idx ? { ...p, x: val } : p)));
                      }}
                      className="col-span-5 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                    <input
                      type="number"
                      step="any"
                      value={pt.y}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const setter = activeMethod.chapter === 'regression' ? setRegPoints : setInterpPoints;
                        setter((prev) => prev.map((p, i) => (i === idx ? { ...p, y: val } : p)));
                      }}
                      className="col-span-5 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                    <button
                      type="button"
                      aria-label="Remove point"
                      onClick={() => {
                        const setter = activeMethod.chapter === 'regression' ? setRegPoints : setInterpPoints;
                        setter((prev) => (prev.length > 2 ? prev.filter((_, i) => i !== idx) : prev));
                      }}
                      className="col-span-2 p-1 text-slate-400 hover:text-rose-600 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const setter = activeMethod.chapter === 'regression' ? setRegPoints : setInterpPoints;
                  setter((prev) => {
                    const last = prev[prev.length - 1] ?? { x: 0, y: 0 };
                    return [...prev, { x: last.x + 1, y: Number((last.y * 1.2).toFixed(2)) }];
                  });
                }}
                className="w-full py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200/70 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Data Point</span>
              </button>
            </div>
          )}

          {/* Root Finding Parameters */}
          {activeMethod.chapter === 'roots' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Function f(x)</label>
                <input
                  type="text"
                  value={rootExpr}
                  onChange={(e) => setRootExpr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded focus:outline-none focus:border-sky-600"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {['x*sin(x)+cos(x)', 'x^3 - x - 2', 'exp(x) - 3*x'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRootExpr(preset)}
                      className="text-[11px] font-mono text-sky-700 hover:underline cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {activeMethod.id === 'newton-raphson' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Derivative f′(x) <span className="text-slate-400">(blank = auto)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Auto symbolic derivative"
                    value={rootDerivExpr}
                    onChange={(e) => setRootDerivExpr(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              )}

              {(activeMethod.id === 'bisection' || activeMethod.id === 'false-position') && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Lower a</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rootA}
                      onChange={(e) => setRootA(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Upper b</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rootB}
                      onChange={(e) => setRootB(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                </div>
              )}

              {(activeMethod.id === 'secant' || activeMethod.id === 'newton-raphson') && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Initial x₀</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rootX0}
                      onChange={(e) => setRootX0(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  {activeMethod.id === 'secant' && (
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Second x₁</label>
                      <input
                        type="number"
                        step="0.1"
                        value={rootX1}
                        onChange={(e) => setRootX1(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Tolerance</label>
                  <input
                    type="number"
                    step="any"
                    value={rootTol}
                    onChange={(e) => setRootTol(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Max Iter</label>
                  <input
                    type="number"
                    value={rootMaxIter}
                    onChange={(e) => setRootMaxIter(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Integration Parameters */}
          {activeMethod.chapter === 'integration' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Integrand f(x)</label>
                <input
                  type="text"
                  value={intExpr}
                  onChange={(e) => setIntExpr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {['1/(1+x^2)', 'x^2', 'sin(x)'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setIntExpr(preset)}
                      className="text-[11px] font-mono text-sky-700 hover:underline cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Limit a</label>
                  <input
                    type="number"
                    step="0.5"
                    value={intA}
                    onChange={(e) => setIntA(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Limit b</label>
                  <input
                    type="number"
                    step="0.5"
                    value={intB}
                    onChange={(e) => setIntB(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label className="font-medium text-slate-700">Subintervals (n)</label>
                  <span className="font-mono tabular-nums text-slate-900">
                    {intN}
                    {intResult && intResult.nUsed !== intN ? ` → used ${intResult.nUsed}` : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={36}
                  step={1}
                  value={intN}
                  onChange={(e) => setIntN(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>
            </div>
          )}

          {/* Linear Algebra Parameters */}
          {activeMethod.chapter === 'linalg' && activeMethod.id !== 'jacobian-system' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">Matrix Order</span>
                <div className="flex gap-1 bg-slate-100 p-0.5 rounded">
                  {[2, 3, 4].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => resizeMatrix(sz)}
                      className={`px-2 py-1 text-xs font-mono rounded cursor-pointer ${
                        matrixSize === sz ? 'bg-white text-slate-900 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-600 mb-1.5">Matrix A</p>
                <div className="space-y-1">
                  {matrixA.map((row, r) => (
                    <div
                      key={r}
                      className="grid gap-1"
                      style={{ gridTemplateColumns: `repeat(${matrixSize}, minmax(0, 1fr))` }}
                    >
                      {row.map((val, c) => (
                        <input
                          key={c}
                          type="number"
                          step="any"
                          value={val}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setMatrixA((prev) =>
                              prev.map((rr, ri) => (ri === r ? rr.map((cc, ci) => (ci === c ? v : cc)) : rr)),
                            );
                          }}
                          className="w-full px-1.5 py-1 text-xs font-mono text-center tabular-nums border border-slate-300 rounded"
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {activeMethod.id === 'power-method' ? (
                <div>
                  <p className="text-xs text-slate-600 mb-1.5">Initial Vector x₀</p>
                  <div
                    className="grid gap-1"
                    style={{ gridTemplateColumns: `repeat(${matrixSize}, minmax(0, 1fr))` }}
                  >
                    {powerVec.map((val, idx) => (
                      <input
                        key={idx}
                        type="number"
                        step="any"
                        value={val}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setPowerVec((prev) => prev.map((x, i) => (i === idx ? v : x)));
                        }}
                        className="w-full px-1.5 py-1 text-xs font-mono text-center tabular-nums border border-slate-300 rounded"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-slate-600 mb-1.5">RHS Vector b</p>
                  <div
                    className="grid gap-1"
                    style={{ gridTemplateColumns: `repeat(${matrixSize}, minmax(0, 1fr))` }}
                  >
                    {vectorB.map((val, idx) => (
                      <input
                        key={idx}
                        type="number"
                        step="any"
                        value={val}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setVectorB((prev) => prev.map((x, i) => (i === idx ? v : x)));
                        }}
                        className="w-full px-1.5 py-1 text-xs font-mono text-center tabular-nums border border-slate-300 rounded"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeMethod.id === 'jacobian-system' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">F₁(x, y) = 0</label>
                <input
                  type="text"
                  value={jacF1}
                  onChange={(e) => setJacF1(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">F₂(x, y) = 0</label>
                <input
                  type="text"
                  value={jacF2}
                  onChange={(e) => setJacF2(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">x₀</label>
                  <input
                    type="number"
                    step="0.5"
                    value={jacX0}
                    onChange={(e) => setJacX0(Number(e.target.value))}
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">y₀</label>
                  <input
                    type="number"
                    step="0.5"
                    value={jacY0}
                    onChange={(e) => setJacY0(Number(e.target.value))}
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Iter</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={jacIter}
                    onChange={(e) => setJacIter(Number(e.target.value))}
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ODE Parameters */}
          {activeMethod.chapter === 'ode' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">dy/dx = f(x, y)</label>
                <input
                  type="text"
                  value={odeExpr}
                  onChange={(e) => setOdeExpr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Exact y(x) <span className="text-slate-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={odeExactExpr}
                  onChange={(e) => setOdeExactExpr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOdeExpr('x + y');
                      setOdeExactExpr('2 * exp(x) - x - 1');
                      setOdeX0(0);
                      setOdeY0(1);
                    }}
                    className="text-[11px] font-mono text-sky-700 hover:underline cursor-pointer"
                  >
                    Preset: x + y
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOdeExpr('x^2 + 4*y');
                      setOdeExactExpr('');
                      setOdeX0(0);
                      setOdeY0(1);
                    }}
                    className="text-[11px] font-mono text-sky-700 hover:underline cursor-pointer"
                  >
                    Preset: x² + 4y
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">x₀</label>
                  <input
                    type="number"
                    step="0.1"
                    value={odeX0}
                    onChange={(e) => setOdeX0(Number(e.target.value))}
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">y₀</label>
                  <input
                    type="number"
                    step="0.1"
                    value={odeY0}
                    onChange={(e) => setOdeY0(Number(e.target.value))}
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label className="font-medium text-slate-700">Step size h</label>
                  <span className="font-mono tabular-nums">{odeH}</span>
                </div>
                <input
                  type="range"
                  min={0.02}
                  max={0.5}
                  step={0.02}
                  value={odeH}
                  onChange={(e) => setOdeH(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label className="font-medium text-slate-700">Steps n</label>
                  <span className="font-mono tabular-nums">{odeN}</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={30}
                  step={1}
                  value={odeN}
                  onChange={(e) => setOdeN(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>

              <div className="pt-1 flex flex-wrap gap-3 text-xs">
                {[
                  { label: 'Euler', val: showEuler, set: setShowEuler },
                  { label: 'RK2', val: showRK2, set: setShowRK2 },
                  { label: 'RK4', val: showRK4, set: setShowRK4 },
                  { label: 'Exact', val: showExact, set: setShowExact },
                ].map((tog) => (
                  <label key={tog.label} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tog.val}
                      onChange={(e) => tog.set(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>{tog.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Canvas & Telemetry Area */}
      <main className="lg:col-span-8 xl:col-span-9 space-y-5">
        {/* Method Header + Primary Solution Readout */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {activeMethod.chapterTitle} · <span className="font-mono">{activeMethod.formula}</span>
              </p>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">{activeMethod.title}</h1>
              <p className="text-sm text-slate-600 mt-1">{activeMethod.summary}</p>
            </div>
          </div>

          {/* Computed Metric Strip */}
          <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {activeMethod.chapter === 'regression' && regResult && (
              <>
                <div>
                  <p className="text-xs text-slate-500">Fitted Model</p>
                  <p className="mt-0.5 text-sm font-mono font-semibold text-slate-900">
                    {regResult.error ? 'Error' : regResult.equation}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Coefficient of Determination (R²)</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-sky-700 tabular-nums">
                    {regResult.error ? '—' : regResult.r2.toFixed(6)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Root Mean Square Error</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-slate-900 tabular-nums">
                    {regResult.error ? '—' : formatNum(regResult.rmse, 5)}
                  </p>
                </div>
              </>
            )}

            {activeMethod.chapter === 'roots' && rootResult && (
              <>
                <div>
                  <p className="text-xs text-slate-500">Estimated Root x*</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-sky-700 tabular-nums">
                    {rootResult.root !== null ? formatNum(rootResult.root, 6) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Residual |f(x*)|</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-slate-900 tabular-nums">
                    {rootResult.fRoot !== null ? formatNum(Math.abs(rootResult.fRoot), 6) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Solver Status</p>
                  <p
                    className={`mt-1 text-sm font-semibold ${
                      rootResult.error
                        ? 'text-rose-700'
                        : rootResult.converged
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {rootResult.error
                      ? '✖ Halted'
                      : rootResult.converged
                        ? `● Converged (${rootResult.iterations.length} iter)`
                        : `▲ Max Iterations (${rootResult.iterations.length})`}
                  </p>
                </div>
              </>
            )}

            {activeMethod.chapter === 'interpolation' && interpResult && (
              <>
                <div>
                  <p className="text-xs text-slate-500">Interpolated P({interpResult.xVal})</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-sky-700 tabular-nums">
                    {interpResult.error ? '—' : formatNum(interpResult.yVal, 6)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Polynomial Degree</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-slate-900 tabular-nums">
                    {interpPoints.length - 1}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Node Count</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-slate-900 tabular-nums">
                    {interpPoints.length}
                  </p>
                </div>
              </>
            )}

            {activeMethod.chapter === 'integration' && intResult && (
              <>
                <div>
                  <p className="text-xs text-slate-500">{intResult.name} Result</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-sky-700 tabular-nums">
                    {intResult.error ? '—' : formatNum(intResult.value, 6)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Reference Integral</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-slate-900 tabular-nums">
                    {intResult.error ? '—' : formatNum(intResult.referenceValue, 6)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Absolute Error · Step h</p>
                  <p className="mt-0.5 text-sm font-mono font-semibold text-slate-900 tabular-nums">
                    {intResult.error ? '—' : `${formatNum(intResult.absError, 6)} · h = ${intResult.h.toFixed(4)}`}
                  </p>
                </div>
              </>
            )}

            {activeMethod.chapter === 'linalg' && linalgResult && (
              <>
                <div>
                  <p className="text-xs text-slate-500">
                    {activeMethod.id === 'power-method'
                      ? 'Dominant Eigenvalue λ'
                      : activeMethod.id === 'matrix-inverse'
                        ? 'Solution x = A⁻¹b'
                        : 'Solution Vector'}
                  </p>
                  <p className="mt-0.5 text-sm font-mono font-semibold text-sky-700 tabular-nums">
                    {linalgResult.error
                      ? '—'
                      : activeMethod.id === 'power-method'
                        ? formatNum(linalgResult.eigenvalue ?? NaN, 6)
                        : linalgResult.solutionVector
                          ? `[${linalgResult.solutionVector.map((v) => v.toFixed(4)).join(', ')}]`
                          : 'Computed'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    {activeMethod.id === 'power-method' ? 'Eigenvector' : 'Max Residual ‖Ax − b‖∞'}
                  </p>
                  <p className="mt-0.5 text-sm font-mono font-semibold text-slate-900 tabular-nums">
                    {activeMethod.id === 'power-method' && linalgResult.eigenvector
                      ? `[${linalgResult.eigenvector.map((v) => v.toFixed(4)).join(', ')}]`
                      : linalgResult.residualNorm !== undefined
                        ? linalgResult.residualNorm.toExponential(3)
                        : `${linalgResult.steps.length} matrix steps`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <p className={`mt-0.5 text-sm font-semibold ${linalgResult.error ? 'text-rose-700' : 'text-emerald-700'}`}>
                    {linalgResult.error ? '✖ Singular / Error' : '● Solved'}
                  </p>
                </div>
              </>
            )}

            {activeMethod.chapter === 'ode' && odeResult && (
              <>
                <div>
                  <p className="text-xs text-slate-500">
                    Final y({odeResult.rows[odeResult.rows.length - 1]?.x.toFixed(2)}) — Euler
                  </p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-amber-700 tabular-nums">
                    {formatNum(odeResult.rows[odeResult.rows.length - 1]?.euler ?? NaN, 5)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Final — RK2 (Heun)</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-sky-700 tabular-nums">
                    {formatNum(odeResult.rows[odeResult.rows.length - 1]?.rk2 ?? NaN, 5)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Final — RK4 (4th Order)</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatNum(odeResult.rows[odeResult.rows.length - 1]?.rk4 ?? NaN, 5)}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Inline Error Message if invalid input */}
          {(regResult?.error || rootResult?.error || interpResult?.error || intResult?.error || linalgResult?.error || odeResult?.error) && (
            <div className="mt-4 px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded text-xs font-medium text-rose-800">
              {regResult?.error ||
                rootResult?.error ||
                interpResult?.error ||
                intResult?.error ||
                linalgResult?.error ||
                odeResult?.error}
            </div>
          )}
        </div>

        {/* Interactive Visualization Stage */}
        {hasPlot && (
          <div className="space-y-2">
            <MathPlotCanvas
              title={`${activeMethod.title} — Interactive Visualization`}
              subtitle="Hover anywhere over the coordinate plane to inspect exact (x, y) coordinates"
              series={plotConfig.series}
              markers={plotConfig.markers}
              polygons={plotConfig.polygons}
              segments={plotConfig.segments}
              xBounds={plotConfig.xBounds}
            />

            {/* Root-finding step-by-step playback bar */}
            {activeMethod.chapter === 'roots' && rootResult && rootResult.iterations.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayStep(1);
                    }}
                    className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded cursor-pointer"
                    title="Reset to step 1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayStep((s) => Math.max(1, s - 1));
                    }}
                    className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded cursor-pointer"
                    title="Previous iteration"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlaying && playStep >= rootResult.iterations.length) setPlayStep(1);
                      setIsPlaying((p) => !p);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 rounded hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Animate Steps'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayStep((s) => Math.min(rootResult.iterations.length, s + 1));
                    }}
                    className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded cursor-pointer"
                    title="Next iteration"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-sm">
                  <input
                    type="range"
                    min={1}
                    max={rootResult.iterations.length}
                    value={Math.min(playStep, rootResult.iterations.length)}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setPlayStep(Number(e.target.value));
                    }}
                    className="w-full accent-sky-600"
                  />
                  <span className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    Iter {Math.min(playStep, rootResult.iterations.length)}/{rootResult.iterations.length}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Matrix Step-by-Step Inspector for Linear Algebra */}
        {activeMethod.chapter === 'linalg' && linalgResult && linalgResult.steps.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-sm font-semibold text-slate-900">
                {linalgResult.steps[Math.min(matrixStepIdx, linalgResult.steps.length - 1)]?.title}
              </h3>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={linalgResult.steps.length - 1}
                  value={Math.min(matrixStepIdx, linalgResult.steps.length - 1)}
                  onChange={(e) => setMatrixStepIdx(Number(e.target.value))}
                  className="w-40 accent-sky-600"
                />
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  Step {Math.min(matrixStepIdx, linalgResult.steps.length - 1) + 1}/{linalgResult.steps.length}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="border-collapse font-mono text-xs tabular-nums">
                <tbody>
                  {linalgResult.steps[Math.min(matrixStepIdx, linalgResult.steps.length - 1)]?.matrix.map(
                    (row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3.5 py-2 border border-slate-200 text-right ${
                              cIdx === matrixSize ? 'bg-sky-50/70 font-semibold text-sky-900' : 'bg-white text-slate-800'
                            }`}
                          >
                            {cell.toFixed(4)}
                          </td>
                        ))}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>

            {/* LU Factors L & U or Inverse Matrix A^-1 */}
            {activeMethod.id === 'lu-factorization' && linalgResult.L && linalgResult.U && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
                {[
                  { title: 'Lower Triangular Matrix L', mat: linalgResult.L },
                  { title: 'Upper Triangular Matrix U', mat: linalgResult.U },
                ].map((block) => (
                  <div key={block.title}>
                    <p className="text-xs font-semibold text-slate-700 mb-2">{block.title}</p>
                    <table className="border-collapse font-mono text-xs tabular-nums">
                      <tbody>
                        {block.mat.map((row, r) => (
                          <tr key={r}>
                            {row.map((v, c) => (
                              <td key={c} className="px-3 py-1.5 border border-slate-200 text-right">
                                {v.toFixed(4)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}

            {activeMethod.id === 'matrix-inverse' && linalgResult.inverseMatrix && (
              <div className="pt-3 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-700 mb-2">Computed Inverse Matrix A⁻¹</p>
                <table className="border-collapse font-mono text-xs tabular-nums">
                  <tbody>
                    {linalgResult.inverseMatrix.map((row, r) => (
                      <tr key={r}>
                        {row.map((v, c) => (
                          <td key={c} className="px-3 py-1.5 border border-slate-200 text-right bg-emerald-50/40">
                            {v.toFixed(5)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Bottom Tabbed Telemetry & Notebook Source */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md overflow-x-auto">
              {(
                [
                  { id: 'steps', label: 'Step-by-Step Table' },
                  { id: 'theory', label: 'Theory & Algorithm' },
                  { id: 'compare', label: 'Comparison Summary' },
                  { id: 'notebook', label: `Notebook Source (${activeMethod.notebookFiles.length})` },
                ] as Array<{ id: BottomTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBottomTab(t.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    bottomTab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {bottomTab === 'notebook' && (
              <button
                type="button"
                onClick={() => setShowRawMarkdown((v) => !v)}
                className={`px-3 py-1 text-xs font-medium rounded border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  showRawMarkdown
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showRawMarkdown ? 'Showing Raw Markdown' : 'View Raw Markdown'}</span>
              </button>
            )}
          </div>

          <div className="p-4 overflow-x-auto">
            {bottomTab === 'steps' && (
              <>
                {activeMethod.chapter === 'regression' && regResult && (
                  <table className="w-full text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-right">
                        <th className="py-2 px-3 text-left">i</th>
                        <th className="py-2 px-3">xᵢ</th>
                        <th className="py-2 px-3">yᵢ (Actual)</th>
                        <th className="py-2 px-3">ŷᵢ (Predicted)</th>
                        <th className="py-2 px-3">Residual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {regResult.rows.map((r) => (
                        <tr key={r.i} className="border-b border-slate-100 text-right">
                          <td className="py-2 px-3 text-left text-slate-500">{r.i}</td>
                          <td className="py-2 px-3">{r.x.toFixed(4)}</td>
                          <td className="py-2 px-3">{r.y.toFixed(4)}</td>
                          <td className="py-2 px-3 text-sky-700 font-medium">{r.yPred.toFixed(4)}</td>
                          <td className="py-2 px-3 text-amber-700">{r.residual.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeMethod.chapter === 'roots' && rootResult && (
                  <table className="w-full text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-right">
                        <th className="py-2 px-3 text-left">Iter</th>
                        <th className="py-2 px-3">x_prev / a</th>
                        {activeMethod.id !== 'newton-raphson' && <th className="py-2 px-3">x_1 / b</th>}
                        <th className="py-2 px-3">Estimate x*</th>
                        <th className="py-2 px-3">f(x*)</th>
                        <th className="py-2 px-3">Error</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rootResult.iterations.map((r) => (
                        <tr
                          key={r.iter}
                          onClick={() => setPlayStep(r.iter)}
                          className={`border-b border-slate-100 text-right cursor-pointer hover:bg-slate-50 ${
                            r.iter === playStep ? 'bg-sky-50/70' : ''
                          }`}
                        >
                          <td className="py-2 px-3 text-left text-slate-500">{r.iter}</td>
                          <td className="py-2 px-3">{r.xLeft !== undefined ? r.xLeft.toFixed(6) : '—'}</td>
                          {activeMethod.id !== 'newton-raphson' && (
                            <td className="py-2 px-3">{r.xRight !== undefined ? r.xRight.toFixed(6) : '—'}</td>
                          )}
                          <td className="py-2 px-3 font-semibold text-sky-700">{r.xCurr.toFixed(6)}</td>
                          <td className="py-2 px-3">{r.fxCurr.toExponential(3)}</td>
                          <td className="py-2 px-3">{r.error.toExponential(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeMethod.chapter === 'interpolation' && interpResult && (
                  <div className="space-y-4">
                    {interpResult.diffTable.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-2">
                          {activeMethod.id === 'newton-forward' ? 'Forward Difference Table (Δⁿy)' : 'Backward Difference Table (∇ⁿy)'}
                        </p>
                        <table className="w-full text-xs font-mono tabular-nums border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 text-right">
                              <th className="py-2 px-3 text-left">x</th>
                              <th className="py-2 px-3">y</th>
                              {interpResult.diffTable.slice(1).map((_, idx) => (
                                <th key={idx} className="py-2 px-3">
                                  {activeMethod.id === 'newton-forward' ? `Δ^${idx + 1}y` : `∇^${idx + 1}y`}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {interpResult.diffTable.map((row, rIdx) => (
                              <tr key={rIdx} className="border-b border-slate-100 text-right">
                                <td className="py-2 px-3 text-left text-slate-600">{interpPoints[rIdx]?.x}</td>
                                {row.map((val, cIdx) => {
                                  const valid =
                                    activeMethod.id === 'newton-forward'
                                      ? cIdx <= row.length - 1 - rIdx
                                      : cIdx <= rIdx;
                                  return (
                                    <td key={cIdx} className="py-2 px-3">
                                      {valid ? val.toFixed(4) : ''}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-2">Polynomial Term Contributions</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {interpResult.terms.map((term, idx) => (
                          <div key={idx} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs font-mono flex justify-between">
                            <span className="text-slate-600 truncate pr-2">{term.label}</span>
                            <span className="font-semibold text-slate-900 tabular-nums">{term.value.toFixed(4)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeMethod.chapter === 'integration' && intResult && (
                  <table className="w-full text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-right">
                        <th className="py-2 px-3 text-left">i</th>
                        <th className="py-2 px-3">xᵢ</th>
                        <th className="py-2 px-3">f(xᵢ)</th>
                        <th className="py-2 px-3">Rule Weight wᵢ</th>
                        <th className="py-2 px-3">wᵢ · f(xᵢ)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {intResult.nodes.map((node) => (
                        <tr key={node.i} className="border-b border-slate-100 text-right">
                          <td className="py-2 px-3 text-left text-slate-500">{node.i}</td>
                          <td className="py-2 px-3">{node.x.toFixed(4)}</td>
                          <td className="py-2 px-3">{node.fx.toFixed(6)}</td>
                          <td className="py-2 px-3 text-sky-700 font-semibold">{node.weight}</td>
                          <td className="py-2 px-3">{(node.weight * node.fx).toFixed(6)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeMethod.chapter === 'linalg' && linalgResult && (
                  <>
                    {linalgResult.powerIterations && (
                      <table className="w-full text-xs font-mono tabular-nums border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 text-right">
                            <th className="py-2 px-3 text-left">Iter</th>
                            <th className="py-2 px-3">Eigenvalue λ</th>
                            <th className="py-2 px-3">Eigenvector</th>
                            <th className="py-2 px-3">|Δλ|</th>
                          </tr>
                        </thead>
                        <tbody>
                          {linalgResult.powerIterations.map((it) => (
                            <tr key={it.iter} className="border-b border-slate-100 text-right">
                              <td className="py-2 px-3 text-left text-slate-500">{it.iter}</td>
                              <td className="py-2 px-3 font-semibold text-sky-700">{it.eigenvalue.toFixed(6)}</td>
                              <td className="py-2 px-3">[{it.vector.map((v) => v.toFixed(4)).join(', ')}]</td>
                              <td className="py-2 px-3">{it.diff.toExponential(3)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {linalgResult.jacobianIterations && (
                      <table className="w-full text-xs font-mono tabular-nums border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 text-right">
                            <th className="py-2 px-3 text-left">Iter</th>
                            <th className="py-2 px-3">x</th>
                            <th className="py-2 px-3">y</th>
                            <th className="py-2 px-3">F₁(x,y)</th>
                            <th className="py-2 px-3">F₂(x,y)</th>
                            <th className="py-2 px-3">‖Δ‖</th>
                          </tr>
                        </thead>
                        <tbody>
                          {linalgResult.jacobianIterations.map((it) => (
                            <tr key={it.iter} className="border-b border-slate-100 text-right">
                              <td className="py-2 px-3 text-left text-slate-500">{it.iter}</td>
                              <td className="py-2 px-3 font-semibold text-sky-700">{it.x.toFixed(6)}</td>
                              <td className="py-2 px-3 font-semibold text-sky-700">{it.y.toFixed(6)}</td>
                              <td className="py-2 px-3">{it.f1.toExponential(2)}</td>
                              <td className="py-2 px-3">{it.f2.toExponential(2)}</td>
                              <td className="py-2 px-3">{it.deltaNorm.toExponential(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {!linalgResult.powerIterations && !linalgResult.jacobianIterations && linalgResult.solutionVector && (
                      <div className="text-xs font-mono text-slate-700">
                        <p className="font-semibold text-slate-900 mb-2">Final Variable Values:</p>
                        <div className="flex flex-wrap gap-3">
                          {linalgResult.solutionVector.map((val, i) => (
                            <div key={i} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded">
                              x<sub>{i + 1}</sub> = <span className="font-semibold text-sky-700">{val.toFixed(6)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {activeMethod.chapter === 'ode' && odeResult && (
                  <table className="w-full text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-right">
                        <th className="py-2 px-3 text-left">Step</th>
                        <th className="py-2 px-3">x</th>
                        <th className="py-2 px-3">Euler</th>
                        <th className="py-2 px-3">RK2 (Heun)</th>
                        <th className="py-2 px-3">RK4</th>
                        {odeResult.hasExact && <th className="py-2 px-3">Exact</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {odeResult.rows.map((r) => (
                        <tr key={r.step} className="border-b border-slate-100 text-right">
                          <td className="py-2 px-3 text-left text-slate-500">{r.step}</td>
                          <td className="py-2 px-3">{r.x.toFixed(3)}</td>
                          <td className="py-2 px-3 text-amber-700">{r.euler.toFixed(6)}</td>
                          <td className="py-2 px-3 text-sky-700">{r.rk2.toFixed(6)}</td>
                          <td className="py-2 px-3 text-emerald-700 font-semibold">{r.rk4.toFixed(6)}</td>
                          {odeResult.hasExact && (
                            <td className="py-2 px-3">{r.exact !== null ? r.exact.toFixed(6) : '—'}</td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}

            {bottomTab === 'theory' && (() => {
              const theory = METHOD_THEORIES[activeMethod.id];
              if (!theory) return null;
              return (
                <div className="space-y-6 max-w-4xl">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-200">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Objective
                      </p>
                      <MathText content={theory.objective} className="mt-1" />
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenManualSection(theory.manualSectionId)}
                      className="px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read in Lab Manual</span>
                    </button>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Mathematical Theory & Derivation
                    </h4>
                    <MathText content={theory.theoryMarkdown} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                        Step-by-Step Algorithm
                      </h4>
                      <ol className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                        {theory.algorithmSteps.map((step, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="font-mono text-slate-400 shrink-0">{i + 1}.</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                          Conditions & Order of Error
                        </h4>
                        <MathText content={theory.conditionsAndError} className="text-xs" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                          Common Pitfalls
                        </h4>
                        <p className="text-xs text-slate-700 leading-relaxed">{theory.pitfalls}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {bottomTab === 'compare' && (
              <div className="space-y-3">
                {activeMethod.chapter === 'integration' ? (
                  <table className="w-full text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-right">
                        <th className="py-2 px-3 text-left">Quadrature Rule</th>
                        <th className="py-2 px-3">n Used</th>
                        <th className="py-2 px-3">Integral Estimate</th>
                        <th className="py-2 px-3">Reference</th>
                        <th className="py-2 px-3">Abs Error</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allIntComparison.map((res) => (
                        <tr
                          key={res.rule}
                          className={`border-b border-slate-100 text-right ${
                            res.rule === activeMethod.id ? 'bg-sky-50/70 font-semibold' : ''
                          }`}
                        >
                          <td className="py-2 px-3 text-left font-sans text-slate-900">{res.name}</td>
                          <td className="py-2 px-3">{res.nUsed}</td>
                          <td className="py-2 px-3 text-sky-700">{formatNum(res.value, 6)}</td>
                          <td className="py-2 px-3">{formatNum(res.referenceValue, 6)}</td>
                          <td className="py-2 px-3 text-amber-700">{res.absError.toExponential(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-xs text-slate-600">
                    Open the <strong className="font-semibold text-slate-900">Compare Suite</strong> in the top
                    navigation bar to benchmark all Root-Finding solvers, all 5 Quadrature rules, and Euler vs RK2 vs RK4
                    side-by-side with error charts.
                  </p>
                )}
              </div>
            )}

            {bottomTab === 'notebook' && (
              <div className="space-y-6">
                {activeMethod.notebookFiles.map((fileName) => {
                  const nb = NOTEBOOK_MAP.get(fileName);
                  if (!nb) return null;
                  return (
                    <div key={fileName} className="space-y-3 border-b border-slate-200 pb-6 last:border-b-0">
                      <p className="text-xs font-mono font-semibold text-sky-700">
                        Source Notebook: {fileName}
                      </p>
                      {nb.cells.map((cell, idx) =>
                        cell.type === 'markdown' ? (
                          <div key={idx} className="bg-white p-4 rounded border border-slate-200">
                            <MathText content={cell.source} showRawMarkdown={showRawMarkdown} />
                          </div>
                        ) : (
                          <pre
                            key={idx}
                            className="text-xs font-mono text-slate-50 bg-slate-950 border border-slate-700 p-3.5 rounded overflow-x-auto leading-relaxed"
                          >
                            <code>{cell.source}</code>
                          </pre>
                        ),
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
