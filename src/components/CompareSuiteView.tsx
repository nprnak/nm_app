import React, { useMemo, useState } from 'react';
import { formatNum } from '../lib/mathParser';
import {
  compareAllIntegrationRules,
  solveODEComparison,
  solveRootMethod,
} from '../lib/numericalMethods';
import { MathPlotCanvas } from './MathPlotCanvas';

type CompareMode = 'roots' | 'integration' | 'ode';

export const CompareSuiteView: React.FC = () => {
  const [mode, setMode] = useState<CompareMode>('roots');

  // Roots shared parameters
  const [rootExpr, setRootExpr] = useState('x * sin(x) + cos(x)');
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [tol, setTol] = useState(1e-6);

  // Integration shared parameters
  const [intExpr, setIntExpr] = useState('1 / (1 + x^2)');
  const [intA, setIntA] = useState(0);
  const [intB, setIntB] = useState(6);
  const [intN, setIntN] = useState(6);

  // ODE shared parameters
  const [odeExpr, setOdeExpr] = useState('x + y');
  const [exactExpr, setExactExpr] = useState('2 * exp(x) - x - 1');
  const [h, setH] = useState(0.1);
  const [steps, setSteps] = useState(10);

  const rootComparison = useMemo(() => {
    const bis = solveRootMethod('bisection', rootExpr, { a, b, x0: a, x1: b, tol, maxIter: 60 });
    const fp = solveRootMethod('false-position', rootExpr, { a, b, x0: a, x1: b, tol, maxIter: 60 });
    const sec = solveRootMethod('secant', rootExpr, { a, b, x0: a, x1: b, tol, maxIter: 60 });
    const nr = solveRootMethod('newton-raphson', rootExpr, { a, b, x0: (a + b) / 2, x1: b, tol, maxIter: 60 });
    return [
      { name: 'Bisection', color: '#64748B', res: bis },
      { name: 'False Position', color: '#D97706', res: fp },
      { name: 'Secant', color: '#0284C7', res: sec },
      { name: 'Newton-Raphson', color: '#059669', res: nr },
    ];
  }, [rootExpr, a, b, tol]);

  const intComparison = useMemo(() => compareAllIntegrationRules(intExpr, intA, intB, intN), [intExpr, intA, intB, intN]);

  const odeComparison = useMemo(() => solveODEComparison(odeExpr, exactExpr, 0, 1, h, steps), [odeExpr, exactExpr, h, steps]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Side-by-Side Method Comparison Suite</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Benchmark convergence speed, step counts, and numerical error across algorithms on identical inputs.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'roots', label: 'Root Solvers (4)' },
              { id: 'integration', label: 'Quadrature Rules (5)' },
              { id: 'ode', label: 'ODE Solvers (Euler / RK2 / RK4)' },
            ] as Array<{ id: CompareMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'roots' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Shared Root Problem</h2>
            <div>
              <label className="block text-xs text-slate-600 mb-1">f(x)</label>
              <input
                type="text"
                value={rootExpr}
                onChange={(e) => setRootExpr(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-slate-600 mb-1">a / x₀</label>
                <input
                  type="number"
                  step="0.1"
                  value={a}
                  onChange={(e) => setA(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">b / x₁</label>
                <input
                  type="number"
                  step="0.1"
                  value={b}
                  onChange={(e) => setB(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Tol</label>
                <input
                  type="number"
                  step="any"
                  value={tol}
                  onChange={(e) => setTol(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>

            <table className="w-full text-xs font-mono tabular-nums border-collapse pt-2">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-right">
                  <th className="py-2 text-left">Method</th>
                  <th className="py-2">Iter</th>
                  <th className="py-2">Root</th>
                </tr>
              </thead>
              <tbody>
                {rootComparison.map((item) => (
                  <tr key={item.name} className="border-b border-slate-100 text-right">
                    <td className="py-2 text-left font-sans font-medium text-slate-900">{item.name}</td>
                    <td className="py-2">{item.res.iterations.length}</td>
                    <td className="py-2 text-sky-700">
                      {item.res.root !== null ? item.res.root.toFixed(6) : 'Err'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-8">
            <MathPlotCanvas
              title="Convergence Speed (Log₁₀ Error vs Iteration)"
              subtitle="Steeper downward slopes indicate faster convergence order (quadratic for Newton-Raphson vs linear for Bisection)"
              xLabel="Iteration"
              yLabel="log10(Error)"
              series={rootComparison.map((item) => ({
                id: item.name,
                label: item.name,
                color: item.color,
                points: item.res.iterations.map((it) => ({
                  x: it.iter,
                  y: Math.log10(Math.max(1e-15, it.error)),
                })),
              }))}
            />
          </div>
        </div>
      )}

      {mode === 'integration' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Shared Quadrature Problem</h2>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Integrand f(x)</label>
              <input
                type="text"
                value={intExpr}
                onChange={(e) => setIntExpr(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-slate-600 mb-1">a</label>
                <input
                  type="number"
                  step="0.5"
                  value={intA}
                  onChange={(e) => setIntA(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">b</label>
                <input
                  type="number"
                  step="0.5"
                  value={intB}
                  onChange={(e) => setIntB(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">n</label>
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={intN}
                  onChange={(e) => setIntN(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              All 5 Newton-Cotes Rules vs High-Precision Reference
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-right">
                    <th className="py-2.5 px-3 text-left">Rule</th>
                    <th className="py-2.5 px-3">n Used</th>
                    <th className="py-2.5 px-3">Estimate</th>
                    <th className="py-2.5 px-3">Reference</th>
                    <th className="py-2.5 px-3">Abs Error</th>
                  </tr>
                </thead>
                <tbody>
                  {intComparison.map((r) => (
                    <tr key={r.rule} className="border-b border-slate-100 text-right">
                      <td className="py-2.5 px-3 text-left font-sans font-semibold text-slate-900">{r.name}</td>
                      <td className="py-2.5 px-3">{r.nUsed}</td>
                      <td className="py-2.5 px-3 text-sky-700 font-semibold">{formatNum(r.value, 6)}</td>
                      <td className="py-2.5 px-3">{formatNum(r.referenceValue, 6)}</td>
                      <td className="py-2.5 px-3 text-amber-700">{r.absError.toExponential(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {mode === 'ode' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Shared IVP Settings (y(0) = 1)</h2>
            <div>
              <label className="block text-xs text-slate-600 mb-1">dy/dx = f(x, y)</label>
              <input
                type="text"
                value={odeExpr}
                onChange={(e) => setOdeExpr(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Exact y(x)</label>
              <input
                type="text"
                value={exactExpr}
                onChange={(e) => setExactExpr(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Step size h</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.01"
                  value={h}
                  onChange={(e) => setH(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Steps n</label>
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={steps}
                  onChange={(e) => setSteps(Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <MathPlotCanvas
              title="Euler vs RK2 vs RK4 vs Exact Analytical Trajectory"
              subtitle="Notice how RK4 tracks the exact curve while Euler drifts linearly as x increases"
              series={[
                ...(odeComparison.hasExact
                  ? [
                      {
                        id: 'exact',
                        label: 'Exact',
                        color: '#0F172A',
                        points: odeComparison.rows.filter((r) => r.exact !== null).map((r) => ({ x: r.x, y: r.exact! })),
                      },
                    ]
                  : []),
                {
                  id: 'rk4',
                  label: 'RK4',
                  color: '#059669',
                  points: odeComparison.rows.map((r) => ({ x: r.x, y: r.rk4 })),
                },
                {
                  id: 'rk2',
                  label: 'RK2',
                  color: '#0284C7',
                  dashed: true,
                  points: odeComparison.rows.map((r) => ({ x: r.x, y: r.rk2 })),
                },
                {
                  id: 'euler',
                  label: 'Euler',
                  color: '#D97706',
                  dashed: true,
                  points: odeComparison.rows.map((r) => ({ x: r.x, y: r.euler })),
                },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
};
