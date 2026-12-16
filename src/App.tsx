import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import BottomNav from './components/common/BottomNav';
import ErrorBoundary from './components/common/ErrorBoundary';
import DashboardPage from './pages/DashboardPage';
import CalendarPage from './pages/CalendarPage';
import CapturePage from './pages/CapturePage';
import SettingsPage from './pages/SettingsPage';
import { useDataStore } from './stores/dataStore';

export default function App() {
  const load = useDataStore((s) => s.load);
  const refreshQuotes = useDataStore((s) => s.refreshQuotes);

  // 앱 실행 시 1회: 저장된 데이터를 먼저 보여준 채로 시트 데이터 갱신 → 이어서 현재가 갱신
  useEffect(() => {
    load().then(refreshQuotes);
  }, [load, refreshQuotes]);

  return (
    <div className="bg-dark-bg min-h-screen">
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/capture" element={<ErrorBoundary><CapturePage /></ErrorBoundary>} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </ErrorBoundary>
      <BottomNav />
    </div>
  );
}
