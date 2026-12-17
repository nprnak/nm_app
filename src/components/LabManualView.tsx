import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Download, FileText, Search } from 'lucide-react';
import rawManualSections from '../data/manualSections.json';
import { MathText } from './MathText';

export interface ManualPage {
  page: number;
  text: string;
}

export interface ManualSection {
  id: string;
  part: string;
  title: string;
  startPage: number;
  endPage: number;
  pages: ManualPage[];
}

export const MANUAL_SECTIONS: ManualSection[] = rawManualSections as ManualSection[];

const MANUAL_TO_METHOD_ID: Record<string, string> = {
  'num-1': 'linear-regression',
  'num-2': 'exponential-regression',
  'num-3': 'power-regression',
  'num-4': 'quadratic-regression',
  'num-5': 'bisection',
  'num-6': 'false-position',
  'num-7': 'secant',
  'num-8': 'newton-raphson',
  'num-9': 'newton-forward',
  'num-10': 'newton-forward',
  'num-11': 'newton-backward',
  'num-12': 'newton-backward',
  'num-13': 'lagrange',
  'num-14': 'trapezoidal',
  'num-15': 'simpson-13',
  'num-16': 'simpson-38',
  'num-17': 'weddle',
  'num-18': 'boole',
  'num-19': 'trapezoidal',
  'num-20': 'gauss-jordan',
  'num-21': 'gauss-normal',
  'num-22': 'gauss-normal',
  'num-23': 'gauss-partial',
  'num-24': 'gauss-complete',
  'num-25': 'matrix-inverse',
  'num-27': 'jacobian-system',
  'num-29': 'lu-factorization',
  'num-30': 'power-method',
  'num-31': 'ode-euler-rk',
  'num-32': 'ode-euler-rk',
  'num-33': 'ode-euler-rk',
};

const MANUAL_TO_PYTHON_ID: Record<string, string> = {
  'py-1': '01',
  'py-2': '02',
  'py-3': '03',
  'py-4': '04',
  'py-5': '05',
  'py-6': '06',
  'py-7': '07',
  'py-8': '08',
  'py-9': '09',
  'py-10': '10',
  'py-11': '11',
  'py-12': '12',
  'py-13': '13',
  'lib-1': '16',
  'lib-2': '15',
  'lib-3': '14',
  'lib-4': '18',
  'lib-5': '19',
};

interface LabManualViewProps {
  selectedSectionId: string;
  onSelectSection: (id: string) => void;
  onOpenNumericalMethod: (methodId: string) => void;
  onOpenPythonModule: (moduleId: string) => void;
}

function isPythonStartLine(line: string): boolean {
  const t = line.trim();
  if (!t) return false;
  if (/^#\s*(Python Lab|Numerical Lab|Library Lab|Example|Step|Part)/.test(t)) return true;
  if (/^(import |from |def |class |for |while |if |elif |else:|print\(|return |raise |try:|except|with )/.test(t)) {
    return true;
  }
  if (/^(np\.|plt\.|pd\.|sp\.|#|"""|''')/.test(t)) return true;
  return false;
}

function isProseStopLine(line: string): boolean {
  const t = line.trim();
  return /^(Objective:|Theory:|Algorithm:|Output:|Result:|Part [ABCD]\b|Numerical Labs?\s+\d|Python Lab\s+\d|Library Lab\s+\d|Appendix\s+[ABC])/.test(
    t,
  );
}

export const ManualPageRenderer: React.FC<{ text: string; sectionId?: string }> = ({
  text,
  sectionId = '',
}) => {
  const disableCodeHeuristic =
    sectionId === 'overview' || sectionId.startsWith('app-');

  const blocks = useMemo(() => {
    const lines = text.split('\n');
    const out: Array<{ kind: 'code' | 'output' | 'prose'; content: string }> = [];
    let currentKind: 'code' | 'output' | 'prose' = 'prose';
    let buffer: string[] = [];

    const flush = () => {
      if (buffer.length > 0) {
        out.push({ kind: currentKind, content: buffer.join('\n') });
        buffer = [];
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (!disableCodeHeuristic) {
        if (trimmed === 'Output:' || trimmed.startsWith('Output:')) {
          flush();
          currentKind = 'output';
          const rest = trimmed.slice('Output:'.length).trim();
          if (rest) buffer.push(rest);
          continue;
        }

        if (isProseStopLine(trimmed)) {
          flush();
          currentKind = 'prose';
          const formatted = trimmed.replace(
            /^(Objective:|Theory:|Algorithm:|Result:)/,
            '**$1**',
          );
          buffer.push(formatted);
          continue;
        }

        if (currentKind === 'output') {
          if (isPythonStartLine(trimmed)) {
            flush();
            currentKind = 'code';
            buffer.push(line);
          } else {
            buffer.push(line);
          }
          continue;
        }

        if (currentKind === 'prose' && isPythonStartLine(trimmed)) {
          flush();
          currentKind = 'code';
          buffer.push(line);
          continue;
        }

        if (currentKind === 'code') {
          buffer.push(line);
          continue;
        }
      }

      // Prose line
      if (/\\(frac|sum|int|begin\{|Delta|nabla)/.test(trimmed) && !trimmed.includes('$')) {
        buffer.push(`$$${trimmed}$$`);
      } else {
        buffer.push(
          trimmed.replace(/^(Objective:|Theory:|Algorithm:|Result:)/, '**$1**'),
        );
      }
    }
    flush();
    return out;
  }, [text, disableCodeHeuristic]);

  return (
    <div className="space-y-3">
      {blocks.map((blk, i) => {
        if (blk.kind === 'code') {
          return (
            <pre
              key={i}
              className="p-3.5 bg-slate-950 text-slate-50 border border-slate-700 rounded-md text-xs font-mono overflow-x-auto leading-relaxed"
            >
              <code>{blk.content}</code>
            </pre>
          );
        }
        if (blk.kind === 'output') {
          return (
            <div key={i} className="border border-slate-200 rounded-md overflow-hidden bg-slate-50">
              <div className="px-3 py-1 bg-slate-100 border-b border-slate-200 text-[11px] font-mono font-semibold text-slate-600">
                Program Output
              </div>
              <pre className="p-3 text-xs font-mono text-slate-800 overflow-x-auto leading-relaxed whitespace-pre-wrap">
                {blk.content}
              </pre>
            </div>
          );
        }
        return <MathText key={i} content={blk.content} />;
      })}
    </div>
  );
};

export const LabManualView: React.FC<LabManualViewProps> = ({
  selectedSectionId,
  onSelectSection,
  onOpenNumericalMethod,
  onOpenPythonModule,
}) => {
  const [viewMode, setViewMode] = useState<'reader' | 'pdf'>('reader');
  const [searchQuery, setSearchQuery] = useState('');

  const partsOrder = useMemo(() => {
    const order: string[] = [];
    for (const sec of MANUAL_SECTIONS) {
      if (!order.includes(sec.part)) order.push(sec.part);
    }
    return order;
  }, []);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MANUAL_SECTIONS;
    return MANUAL_SECTIONS.filter(
      (sec) =>
        sec.title.toLowerCase().includes(q) ||
        sec.part.toLowerCase().includes(q) ||
        sec.pages.some((p) => p.text.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  const activeSection = useMemo(
    () =>
      MANUAL_SECTIONS.find((s) => s.id === selectedSectionId) ??
      filteredSections[0] ??
      MANUAL_SECTIONS[0],
    [selectedSectionId, filteredSections],
  );

  const linkedMethodId = MANUAL_TO_METHOD_ID[activeSection.id];
  const linkedPythonId = MANUAL_TO_PYTHON_ID[activeSection.id];

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-4">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 font-medium">
            Complete Course Textbook · 131 Pages · Parts A–D & Appendices A–C
          </p>
          <h1 className="text-xl font-bold text-slate-900 mt-0.5">
            Python & Numerical Methods Lab Manual
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('reader')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'reader'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Structured Reader</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pdf')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'pdf'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Original PDF</span>
            </button>
          </div>

          <a
            href="/lab-manual.pdf"
            download="Python & Numerical Methods Lab Manual.pdf"
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      {viewMode === 'pdf' ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <iframe
            src="/lab-manual.pdf"
            title="Python and Numerical Methods Lab Manual PDF"
            className="w-full h-[78vh] border-0"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Contents + Search */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg p-4 space-y-4 lg:sticky lg:top-20 max-h-[calc(100vh-6.5rem)] overflow-y-auto">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search labs, formulas, topics..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>

            <div className="space-y-4">
              {partsOrder.map((part) => {
                const secs = filteredSections.filter((s) => s.part === part);
                if (secs.length === 0) return null;
                return (
                  <div key={part} className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-400 tracking-wide">{part}</p>
                    <div className="space-y-0.5">
                      {secs.map((sec) => {
                        const active = sec.id === activeSection.id;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => onSelectSection(sec.id)}
                            className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'bg-sky-50 text-sky-800 font-semibold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="truncate">{sec.title}</span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                              p.{sec.startPage}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {filteredSections.length === 0 && (
                <p className="text-xs text-slate-500">No manual sections matched “{searchQuery}”.</p>
              )}
            </div>
          </aside>

          {/* Main Section Reader */}
          <main className="lg:col-span-8 xl:col-span-9 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  {activeSection.part} · Pages {activeSection.startPage}–{activeSection.endPage}
                </p>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">{activeSection.title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {linkedPythonId && (
                  <button
                    type="button"
                    onClick={() => onOpenPythonModule(linkedPythonId)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Open Python Module {linkedPythonId}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {linkedMethodId && (
                  <button
                    type="button"
                    onClick={() => onOpenNumericalMethod(linkedMethodId)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Launch Interactive Solver</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-6">
              {activeSection.pages.map((p) => (
                <section
                  key={p.page}
                  className="pb-6 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-3"
                >
                  <p className="text-[11px] font-mono text-slate-400">Page {p.page} of 131</p>
                  <ManualPageRenderer text={p.text} sectionId={activeSection.id} />
                </section>
              ))}
            </div>
          </main>
        </div>
      )}
    </div>
  );
};
