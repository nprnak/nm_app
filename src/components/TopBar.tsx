import React from 'react';

export type AppSection = 'roadmap' | 'python' | 'numerical' | 'compare' | 'manual';

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  onResetWorkspace: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  onResetWorkspace,
}) => {
  const navItems: Array<{ id: AppSection; label: string }> = [
    { id: 'roadmap', label: 'Curriculum' },
    { id: 'python', label: 'Python Labs' },
    { id: 'numerical', label: 'Numerical Lab' },
    { id: 'compare', label: 'Compare Suite' },
    { id: 'manual', label: 'Lab Manual' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('roadmap');
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Numerical Methods Lab
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-sky-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-sky-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onResetWorkspace}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset Defaults
          </button>
        </div>
      </div>
    </header>
  );
};
