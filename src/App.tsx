import { useCallback, useMemo, useState } from 'react';
import { AssignmentsView } from './components/AssignmentsView';
import { CalendarView } from './components/CalendarView';
import { DashboardView } from './components/DashboardView';
import { GradesView } from './components/GradesView';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ScholarshipView } from './components/ScholarshipView';
import { SettingsModal } from './components/SettingsModal';
import { SimulatorView } from './components/SimulatorView';
import { TimetableView } from './components/TimetableView';
import { ToastContainer, type ToastItem, type ToastTone } from './components/ui/Toast';
import { useStudentData } from './hooks/useStudentData';
import { useTheme } from './hooks/useTheme';
import type { ViewId } from './types';
import { downloadGradesCsv } from './utils/csv';
import { getCountdownInfo } from './utils/dates';
import { createId } from './utils/id';

export function App() {
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addSubjectTrigger, setAddSubjectTrigger] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const { theme, toggleTheme } = useTheme();
  const {
    data,
    summary,
    semesterSummaries,
    gradeDistribution,
    scholarshipEvaluations,
    addSubject,
    updateSubject,
    deleteSubject,
    addExam,
    updateExam,
    deleteExam,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    addClass,
    updateClass,
    deleteClass,
    addScholarship,
    updateScholarship,
    deleteScholarship,
    setSimulatedCourses,
    updateSettings,
    importData,
    resetToSeed,
    clearAllData,
  } = useStudentData();

  const notify = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleExportCsv = useCallback(() => {
    if (data.subjects.length === 0) {
      notify('Add at least one subject before exporting CSV', 'info');
      return;
    }
    downloadGradesCsv(data.subjects, summary, data.settings);
    notify('Grades exported to CSV', 'success');
  }, [data.subjects, data.settings, summary, notify]);

  const handleSelectView = useCallback((view: ViewId) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenAddSubject = useCallback(() => {
    handleSelectView('grades');
    setAddSubjectTrigger((n) => n + 1);
  }, [handleSelectView]);

  const handleToggleAssignmentDone = useCallback(
    (id: string) => {
      const target = data.assignments.find((a) => a.id === id);
      if (!target) return;
      const nextStatus = target.status === 'done' ? 'todo' : 'done';
      updateAssignment(id, { status: nextStatus });
      notify(nextStatus === 'done' ? `Completed "${target.title}"` : `Reopened "${target.title}"`, 'success');
    },
    [data.assignments, updateAssignment, notify],
  );

  const pendingAssignmentsCount = useMemo(
    () => data.assignments.filter((a) => a.status !== 'done').length,
    [data.assignments],
  );

  const upcomingExamsCount = useMemo(
    () => data.exams.filter((e) => !getCountdownInfo(e.date, e.time).isPast).length,
    [data.exams],
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        summary={summary}
        settings={data.settings}
        pendingAssignmentsCount={pendingAssignmentsCount}
        upcomingExamsCount={upcomingExamsCount}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
          onExportCsv={handleExportCsv}
        />

        <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-10">
          {activeView === 'dashboard' && (
            <DashboardView
              summary={summary}
              semesterSummaries={semesterSummaries}
              gradeDistribution={gradeDistribution}
              scholarshipEvaluations={scholarshipEvaluations}
              exams={data.exams}
              assignments={data.assignments}
              classes={data.classes}
              settings={data.settings}
              theme={theme}
              onNavigate={handleSelectView}
              onToggleAssignmentDone={handleToggleAssignmentDone}
              onOpenAddSubject={handleOpenAddSubject}
            />
          )}

          {activeView === 'grades' && (
            <GradesView
              subjects={data.subjects}
              summary={summary}
              semesterSummaries={semesterSummaries}
              settings={data.settings}
              openAddTrigger={addSubjectTrigger}
              onAddSubject={addSubject}
              onUpdateSubject={updateSubject}
              onDeleteSubject={deleteSubject}
              onToggleIncludeFailed={(include) =>
                updateSettings({ includeFailedInGpa: include })
              }
              onExportCsv={handleExportCsv}
              onNotify={notify}
            />
          )}

          {activeView === 'simulator' && (
            <SimulatorView
              subjects={data.subjects}
              summary={summary}
              settings={data.settings}
              scholarships={data.scholarships}
              simulatedCourses={data.simulatedCourses}
              theme={theme}
              onSetSimulatedCourses={setSimulatedCourses}
              onNotify={notify}
            />
          )}

          {activeView === 'scholarships' && (
            <ScholarshipView
              summary={summary}
              scholarships={data.scholarships}
              settings={data.settings}
              onAddScholarship={addScholarship}
              onUpdateScholarship={updateScholarship}
              onDeleteScholarship={deleteScholarship}
              onNotify={notify}
            />
          )}

          {activeView === 'calendar' && (
            <CalendarView
              exams={data.exams}
              subjects={data.subjects}
              onAddExam={addExam}
              onUpdateExam={updateExam}
              onDeleteExam={deleteExam}
              onNotify={notify}
            />
          )}

          {activeView === 'assignments' && (
            <AssignmentsView
              assignments={data.assignments}
              subjects={data.subjects}
              onAddAssignment={addAssignment}
              onUpdateAssignment={updateAssignment}
              onDeleteAssignment={deleteAssignment}
              onNotify={notify}
            />
          )}

          {activeView === 'timetable' && (
            <TimetableView
              classes={data.classes}
              subjects={data.subjects}
              onAddClass={addClass}
              onUpdateClass={updateClass}
              onDeleteClass={deleteClass}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <MobileNav activeView={activeView} onSelectView={handleSelectView} />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        data={data}
        onUpdateSettings={updateSettings}
        onImportData={importData}
        onResetSeed={resetToSeed}
        onClearAll={clearAllData}
        onExportCsv={handleExportCsv}
        onNotify={notify}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
