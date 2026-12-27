import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OpeningSplash } from './components/OpeningSplash';
import { WelcomeScreen } from './components/WelcomeScreen';
import { OnboardingGate } from './components/OnboardingGate';
import { AppShell } from './components/AppShell';
import { ToastContainer } from './components/ui/Primitives';
import { OfflineIndicator } from './components/PWAControls';
import { OverviewModule } from './components/modules/OverviewModule';
import { StudentsModule } from './components/modules/StudentsModule';
import { TeachersModule, ParentsModule } from './components/modules/TeachersParentsModule';
import { AttendanceModule } from './components/modules/AttendanceModule';
import { AcademicsModule, TimetableModule } from './components/modules/AcademicsModule';
import { HomeworkModule, ExamsModule } from './components/modules/HomeworkExamsModule';
import { FinanceModule } from './components/modules/FinanceModule';
import { CommunicationModule } from './components/modules/CommunicationModule';
import { LibraryModule, TransportModule, OperationsModule } from './components/modules/CampusModules';
import { AutomationModule } from './components/modules/AutomationModule';
import { AiAssistantModule } from './components/modules/AiAssistantModule';
import { AnalyticsModule, SettingsModule } from './components/modules/AnalyticsSettingsModule';

function SchoolNexRouter() {
  const {
    data,
    user,
    isPreviewMode,
    onboardingComplete,
    authReady,
    activeModule,
    toasts,
    dismissToast,
  } = useSchool();

  const [showSplash, setShowSplash] = useState(true);
  const [gateVisible, setGateVisible] = useState(false);

  const isEntered = Boolean(user || isPreviewMode);
  const needsOnboarding = isEntered && (!onboardingComplete || gateVisible);

  const renderModule = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewModule />;
      case 'students':
        return <StudentsModule />;
      case 'teachers':
        return <TeachersModule />;
      case 'parents':
        return <ParentsModule />;
      case 'attendance':
        return <AttendanceModule />;
      case 'academics':
        return <AcademicsModule />;
      case 'timetable':
        return <TimetableModule />;
      case 'homework':
        return <HomeworkModule />;
      case 'exams':
        return <ExamsModule />;
      case 'finance':
        return <FinanceModule />;
      case 'communication':
        return <CommunicationModule />;
      case 'library':
        return <LibraryModule />;
      case 'transport':
        return <TransportModule />;
      case 'operations':
        return <OperationsModule />;
      case 'automation':
        return <AutomationModule />;
      case 'ai':
        return <AiAssistantModule />;
      case 'analytics':
        return <AnalyticsModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <OverviewModule />;
    }
  };

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <OpeningSplash
            schoolName={data.school.name}
            onComplete={() => setShowSplash(false)}
          />
        )}
      </AnimatePresence>

      {!authReady && !isPreviewMode && !showSplash ? (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-background)]">
          <div className="h-8 w-8 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
        </div>
      ) : isEntered ? (
        <>
          <AppShell>{renderModule()}</AppShell>
          {needsOnboarding && (
            <OnboardingGate
              onFinish={() => setGateVisible(false)}
            />
          )}
        </>
      ) : (
        <WelcomeScreen />
      )}

      <OfflineIndicator />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SchoolProvider>
        <SchoolNexRouter />
      </SchoolProvider>
    </ErrorBoundary>
  );
}
