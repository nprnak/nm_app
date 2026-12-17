import { useEffect, useState } from 'react';
import { CompareSuiteView } from './components/CompareSuiteView';
import { LabManualView } from './components/LabManualView';
import { NumericalWorkbench } from './components/NumericalWorkbench';
import { PythonLabsView } from './components/PythonLabsView';
import { RoadmapView } from './components/RoadmapView';
import { AppSection, TopBar } from './components/TopBar';

const STORAGE_KEY_PYTHON = 'nmlab_completed_python_v1';
const STORAGE_KEY_METHODS = 'nmlab_explored_methods_v1';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('roadmap');
  const [selectedPythonModule, setSelectedPythonModule] = useState<string>('01');
  const [selectedMethodId, setSelectedMethodId] = useState<string>('linear-regression');
  const [selectedManualSectionId, setSelectedManualSectionId] = useState<string>('overview');

  const [completedModules, setCompletedModules] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PYTHON);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [exploredMethods, setExploredMethods] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_METHODS);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PYTHON, JSON.stringify(completedModules));
    } catch {
      // ignore storage quota errors
    }
  }, [completedModules]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_METHODS, JSON.stringify(exploredMethods));
    } catch {
      // ignore storage quota errors
    }
  }, [exploredMethods]);

  const markMethodExplored = (methodId: string) => {
    setSelectedMethodId(methodId);
    setExploredMethods((prev) => (prev.includes(methodId) ? prev : [...prev, methodId]));
  };

  const handleToggleModuleComplete = (moduleId: string, forceComplete?: boolean) => {
    setCompletedModules((prev) => {
      const exists = prev.includes(moduleId);
      if (forceComplete === true) {
        return exists ? prev : [...prev, moduleId];
      }
      return exists ? prev.filter((id) => id !== moduleId) : [...prev, moduleId];
    });
  };

  const openManualSection = (sectionId: string) => {
    setSelectedManualSectionId(sectionId);
    setActiveSection('manual');
  };

  const handleResetWorkspace = () => {
    setSelectedPythonModule('01');
    setSelectedMethodId('linear-regression');
    setSelectedManualSectionId('overview');
    setCompletedModules([]);
    setExploredMethods([]);
    setActiveSection('roadmap');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <TopBar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          if (sec === 'numerical') {
            setExploredMethods((prev) =>
              prev.includes(selectedMethodId) ? prev : [...prev, selectedMethodId],
            );
          }
        }}
        onResetWorkspace={handleResetWorkspace}
      />

      <div className="flex-1">
        {activeSection === 'roadmap' && (
          <RoadmapView
            completedModules={completedModules}
            exploredMethods={exploredMethods}
            onNavigateSection={setActiveSection}
            onOpenPythonModule={(id) => {
              setSelectedPythonModule(id);
              setActiveSection('python');
            }}
            onOpenNumericalMethod={(id) => {
              markMethodExplored(id);
              setActiveSection('numerical');
            }}
            onOpenManualSection={openManualSection}
          />
        )}

        {activeSection === 'python' && (
          <PythonLabsView
            selectedModuleId={selectedPythonModule}
            onSelectModule={setSelectedPythonModule}
            completedModules={completedModules}
            onToggleComplete={handleToggleModuleComplete}
            onJumpToNumerical={() => {
              markMethodExplored(selectedMethodId);
              setActiveSection('numerical');
            }}
            onOpenManualSection={openManualSection}
          />
        )}

        {activeSection === 'numerical' && (
          <NumericalWorkbench
            selectedMethodId={selectedMethodId}
            onSelectMethod={markMethodExplored}
            exploredMethods={exploredMethods}
            onOpenManualSection={openManualSection}
          />
        )}

        {activeSection === 'compare' && <CompareSuiteView />}

        {activeSection === 'manual' && (
          <LabManualView
            selectedSectionId={selectedManualSectionId}
            onSelectSection={setSelectedManualSectionId}
            onOpenNumericalMethod={(id) => {
              markMethodExplored(id);
              setActiveSection('numerical');
            }}
            onOpenPythonModule={(id) => {
              setSelectedPythonModule(id);
              setActiveSection('python');
            }}
          />
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white py-4 px-6 mt-12">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Numerical Methods Lab · Interactive Python & Computational Mathematics Curriculum</span>
          <span>19 Python Modules · 6 Numerical Method Chapters · 131-Page Lab Manual</span>
        </div>
      </footer>
    </div>
  );
}
