import React, { useMemo, useState } from 'react';
import { BookOpen, Check, CheckCircle2, ChevronRight, Code2, Copy, Eye, EyeOff } from 'lucide-react';
import {
  MODULE_QUIZZES,
  NotebookCell,
  PYTHON_MODULES,
  PYTHON_STAGES,
} from '../data/pythonCurriculum';
import { MANUAL_SECTIONS, ManualPageRenderer } from './LabManualView';
import { MathText } from './MathText';

interface PythonLabsViewProps {
  selectedModuleId: string;
  onSelectModule: (id: string) => void;
  completedModules: string[];
  onToggleComplete: (id: string, forceComplete?: boolean) => void;
  onJumpToNumerical: () => void;
  onOpenManualSection: (sectionId: string) => void;
}

type LabTab = 'workbook' | 'manual' | 'solutions' | 'quiz';

const MODULE_TO_MANUAL_ID: Record<string, string> = {
  '01': 'py-1',
  '02': 'py-2',
  '03': 'py-3',
  '04': 'py-4',
  '05': 'py-5',
  '06': 'py-6',
  '07': 'py-7',
  '08': 'py-8',
  '09': 'py-9',
  '10': 'py-10',
  '11': 'py-11',
  '12': 'py-12',
  '13': 'py-13',
  '14': 'lib-3',
  '15': 'lib-2',
  '16': 'lib-1',
  '17': 'lib-4',
  '18': 'lib-4',
  '19': 'lib-5',
};



const CodeCellBlock: React.FC<{ cell: NotebookCell; index: number; hiddenByDefault?: boolean }> = ({
  cell,
  index,
  hiddenByDefault = false,
}) => {
  const [revealed, setRevealed] = useState(!hiddenByDefault);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(cell.source);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!revealed) {
    return (
      <div className="border border-slate-200 rounded-md bg-slate-50 px-4 py-3 flex items-center justify-between">
        <span className="text-xs font-mono text-slate-600">
          Solution Cell [{index + 1}] — Attempt the lab exercise before revealing
        </span>
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="px-3 py-1.5 text-xs font-medium text-sky-700 bg-white border border-slate-200 rounded hover:bg-sky-50 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Reveal Solution</span>
        </button>
      </div>
    );
  }

  return (
    <div className="border border-slate-700 rounded-md overflow-hidden bg-slate-950 shadow-xs">
      <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-700 flex items-center justify-between text-[11px] font-mono text-slate-200">
        <span>In [{index + 1}]</span>
        <div className="flex items-center gap-2">
          {hiddenByDefault && (
            <button
              type="button"
              onClick={() => setRevealed(false)}
              className="inline-flex items-center gap-1 text-slate-200 hover:text-white cursor-pointer"
            >
              <EyeOff className="w-3 h-3" />
              <span>Hide</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-slate-200 hover:text-white cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="p-3.5 text-xs font-mono text-slate-50 overflow-x-auto leading-relaxed">
        <code>{cell.source}</code>
      </pre>
      {cell.outputs && cell.outputs.length > 0 && (
        <div className="px-3.5 py-2.5 bg-slate-950 border-t border-slate-800 text-xs font-mono text-emerald-300 whitespace-pre-wrap">
          {cell.outputs.join('\n')}
        </div>
      )}
    </div>
  );
};

export const PythonLabsView: React.FC<PythonLabsViewProps> = ({
  selectedModuleId,
  onSelectModule,
  completedModules,
  onToggleComplete,
  onJumpToNumerical,
  onOpenManualSection,
}) => {
  const [activeTab, setActiveTab] = useState<LabTab>('workbook');
  const [showRawMarkdown, setShowRawMarkdown] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const activeModule = useMemo(
    () => PYTHON_MODULES.find((m) => m.id === selectedModuleId) ?? PYTHON_MODULES[0],
    [selectedModuleId],
  );
  const manualSection = useMemo(
    () => MANUAL_SECTIONS.find((s) => s.id === MODULE_TO_MANUAL_ID[activeModule.id]),
    [activeModule.id],
  );

  const questions = MODULE_QUIZZES[activeModule.id] ?? [];
  const isCompleted = completedModules.includes(activeModule.id);
  const currentIdx = PYTHON_MODULES.findIndex((m) => m.id === activeModule.id);
  const nextModule = currentIdx >= 0 && currentIdx < PYTHON_MODULES.length - 1 ? PYTHON_MODULES[currentIdx + 1] : null;

  const handleSelectAnswer = (qId: string, optionIdx: number, correctIdx: number) => {
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
    if (optionIdx === correctIdx) {
      const allAnsweredCorrect = questions.every((q) =>
        q.id === qId ? true : quizAnswers[q.id] === q.correctIndex,
      );
      if (allAnsweredCorrect) {
        onToggleComplete(activeModule.id, true);
      }
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sidebar: 19 Python Modules */}
      <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-4 space-y-5 lg:sticky lg:top-20 max-h-[calc(100vh-6.5rem)] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Python Curriculum</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {completedModules.length} of {PYTHON_MODULES.length} completed
            </p>
          </div>
        </div>

        {PYTHON_STAGES.map((stage) => {
          const mods = PYTHON_MODULES.filter((m) => stage.moduleIds.includes(m.id));
          return (
            <div key={stage.id} className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-400 tracking-wide">
                {stage.index} · {stage.title}
              </p>
              <div className="space-y-0.5">
                {mods.map((mod) => {
                  const active = mod.id === activeModule.id;
                  const done = completedModules.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        onSelectModule(mod.id);
                        setActiveTab('workbook');
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-md text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-50 text-sky-800 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono text-slate-400 mr-1.5">{mod.id}</span>
                        {mod.title}
                      </span>
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </aside>

      {/* Main Module Reader */}
      <main className="lg:col-span-9 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500 font-mono">
                Module {activeModule.id} · {activeModule.labFile}
              </p>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                {activeModule.title}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onToggleComplete(activeModule.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isCompleted
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
              </button>
              {nextModule ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectModule(nextModule.id);
                    setActiveTab('workbook');
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span>Next: {nextModule.id}. {nextModule.title}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onJumpToNumerical}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span>Proceed to Numerical Lab</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Segmented Tabs + Markdown Code Toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit overflow-x-auto">
              {(
                [
                  { id: 'workbook', label: `Lab Workbook (${activeModule.labCells.length})` },
                  { id: 'manual', label: 'Manual & Theory' },
                  { id: 'solutions', label: `Solutions (${activeModule.solutionCells.length})` },
                  { id: 'quiz', label: `Concept Check (${questions.length})` },
                ] as Array<{ id: LabTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {(activeTab === 'workbook' || activeTab === 'solutions') && (
              <button
                type="button"
                onClick={() => setShowRawMarkdown((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  showRawMarkdown
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showRawMarkdown ? 'Showing Raw Markdown' : 'View Raw Markdown'}</span>
              </button>
            )}
          </div>

          {/* Tab Content */}
          <div className="mt-6 space-y-5">
            {activeTab === 'workbook' &&
              activeModule.labCells.map((cell, idx) =>
                cell.type === 'markdown' ? (
                  <MathText
                    key={`lab-md-${idx}`}
                    content={cell.source}
                    showRawMarkdown={showRawMarkdown}
                  />
                ) : (
                  <CodeCellBlock key={`lab-code-${idx}`} cell={cell} index={idx} />
                ),
              )}

            {activeTab === 'manual' && manualSection && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-mono text-slate-500">
                      {manualSection.part} · Pages {manualSection.startPage}–{manualSection.endPage}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                      {manualSection.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenManualSection(manualSection.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open in Full Manual</span>
                  </button>
                </div>
                {manualSection.pages.map((p) => (
                  <div key={p.page} className="space-y-3 pb-4 border-b border-slate-100 last:border-b-0">
                    <p className="text-[11px] font-mono text-slate-400">Page {p.page} of 131</p>
                    <ManualPageRenderer text={p.text} sectionId={manualSection.id} />
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'solutions' &&
              activeModule.solutionCells.map((cell, idx) =>
                cell.type === 'markdown' ? (
                  <MathText
                    key={`sol-md-${idx}`}
                    content={cell.source}
                    showRawMarkdown={showRawMarkdown}
                  />
                ) : (
                  <CodeCellBlock
                    key={`sol-code-${idx}`}
                    cell={cell}
                    index={idx}
                    hiddenByDefault
                  />
                ),
              )}

            {activeTab === 'quiz' && (
              <div className="space-y-6">
                {questions.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Review the lab workbook and mark this module complete once finished.
                  </p>
                ) : (
                  questions.map((q, qIdx) => {
                    const selected = quizAnswers[q.id];
                    const hasAnswered = selected !== undefined;
                    const isCorrect = selected === q.correctIndex;
                    return (
                      <div key={q.id} className="border border-slate-200 rounded-lg p-5 space-y-3 bg-slate-50/40">
                        <p className="text-sm font-semibold text-slate-900">
                          Question {qIdx + 1}: {q.prompt}
                        </p>
                        {q.code && (
                          <pre className="p-3 bg-slate-900 text-slate-100 rounded text-xs font-mono overflow-x-auto">
                            <code>{q.code}</code>
                          </pre>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          {q.options.map((opt, optIdx) => {
                            const chosen = selected === optIdx;
                            let btnStyle = 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50';
                            if (hasAnswered) {
                              if (optIdx === q.correctIndex) {
                                btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-medium';
                              } else if (chosen) {
                                btnStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                              }
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => handleSelectAnswer(q.id, optIdx, q.correctIndex)}
                                className={`text-left px-3.5 py-2.5 text-xs font-mono border rounded-md transition-colors cursor-pointer ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {hasAnswered && (
                          <p
                            className={`text-xs pt-1 font-medium ${
                              isCorrect ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {isCorrect ? '● Correct — ' : '✖ Not quite — '}
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
