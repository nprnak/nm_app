import React from 'react';
import { ArrowRight, BookOpen, Calculator, CheckCircle2, Layers } from 'lucide-react';
import { CHAPTERS, METHODS, ChapterId } from '../data/methodCatalog';
import { PYTHON_MODULES, PYTHON_STAGES } from '../data/pythonCurriculum';
import { AppSection } from './TopBar';

interface RoadmapViewProps {
  completedModules: string[];
  exploredMethods: string[];
  onNavigateSection: (section: AppSection) => void;
  onOpenPythonModule: (moduleId: string) => void;
  onOpenNumericalMethod: (methodId: string) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  completedModules,
  exploredMethods,
  onNavigateSection,
  onOpenPythonModule,
  onOpenNumericalMethod,
}) => {
  const totalPython = PYTHON_MODULES.length;
  const totalMethods = METHODS.length;
  const overallPct = Math.round(
    ((completedModules.length + exploredMethods.length) / (totalPython + totalMethods)) * 100,
  );

  const chapterFirstMethod = (chapterId: ChapterId) =>
    METHODS.find((m) => m.chapter === chapterId)?.id ?? METHODS[0].id;

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-10">
      {/* Hero / Orientation Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-sky-700 mb-2">
              Complete Course Curriculum · 19 Python Modules · 25 Numerical Solvers
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 max-w-xl [text-wrap:balance]">
              From Python fundamentals to interactive numerical analysis
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 max-w-2xl">
              Progress through the complete lab curriculum at your own pace. Master loops, functions,
              NumPy arrays, and SciPy in the Python workbook, then experiment live with curve fitting,
              root finding, interpolation, quadrature, matrix elimination, and ODE trajectories.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenPythonModule('01')}
              className="px-4 py-2 text-sm font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Start Python Module 01</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('numerical')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/80 transition-colors whitespace-nowrap cursor-pointer"
            >
              Open Numerical Workbench
            </button>
          </div>
        </div>

        {/* Progress Summary Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Your Lab Progress</h2>
              <span className="text-sm font-mono font-semibold text-sky-700 tabular-nums">
                {overallPct}%
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-600 transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Python Modules</p>
              <p className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {completedModules.length}
                <span className="text-sm font-normal text-slate-400">/{totalPython}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Numerical Labs</p>
              <p className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {exploredMethods.length}
                <span className="text-sm font-normal text-slate-400">/{totalMethods}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Compare Modes</p>
              <p className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                3
                <span className="text-sm font-normal text-slate-400"> suites</span>
              </p>
            </div>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Progress is saved locally in your browser as you complete self-checks and explore solvers.
          </p>
        </div>
      </section>

      {/* Track 1: Python Foundations */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <BookOpen className="w-3.5 h-3.5 text-sky-600" />
              <span>Track 01 · Basic to Scientific Python</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">Python Programming Labs (Modules 01–19)</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('python')}
            className="text-sm font-medium text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Browse all 19 modules</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PYTHON_STAGES.map((stage) => {
            const stageMods = PYTHON_MODULES.filter((m) => stage.moduleIds.includes(m.id));
            const doneCount = stageMods.filter((m) => completedModules.includes(m.id)).length;
            return (
              <div key={stage.id} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                  <span>{stage.index}</span>
                  <span className="font-mono tabular-nums">
                    {doneCount}/{stageMods.length} done
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">{stage.title}</h3>
                <ul className="space-y-1.5 flex-1">
                  {stageMods.map((mod) => {
                    const done = completedModules.includes(mod.id);
                    return (
                      <li key={mod.id}>
                        <button
                          type="button"
                          onClick={() => onOpenPythonModule(mod.id)}
                          className="w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between gap-2 hover:bg-slate-50 text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
                        >
                          <span className="truncate">
                            <span className="font-mono text-slate-400 mr-1.5">{mod.id}.</span>
                            {mod.title}
                          </span>
                          {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Track 2: Numerical Methods */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Calculator className="w-3.5 h-3.5 text-sky-600" />
              <span>Track 02 · Interactive Solvers & Visualizations</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">Numerical Methods Lab (Chapters 01–06)</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('compare')}
            className="text-sm font-medium text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>Open Side-by-Side Compare Suite</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHAPTERS.map((chap) => {
            const chapMethods = METHODS.filter((m) => m.chapter === chap.id);
            const exploredCount = chapMethods.filter((m) => exploredMethods.includes(m.id)).length;
            return (
              <div key={chap.id} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Chapter {chap.index}</span>
                  <span className="font-mono tabular-nums">
                    {exploredCount}/{chapMethods.length} explored
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 mb-3">{chap.label}</h3>

                <ul className="space-y-1.5 flex-1">
                  {chapMethods.map((m) => {
                    const visited = exploredMethods.includes(m.id);
                    return (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => onOpenNumericalMethod(m.id)}
                          className="w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between gap-2 hover:bg-slate-50 text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
                        >
                          <span className="truncate">{m.title}</span>
                          {visited && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenNumericalMethod(chapterFirstMethod(chap.id))}
                  className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-sky-700 hover:text-sky-800 flex items-center justify-between cursor-pointer"
                >
                  <span>Launch Chapter Workbench</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
