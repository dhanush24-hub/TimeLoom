import { useState } from 'react';
import { ThemeProvider } from '@/context/ThemeContext';
import { DataProvider } from '@/context/DataContext';
import { Shell } from '@/components/Shell';
import { Dashboard } from '@/pages/Dashboard';
import { LogEntry } from '@/pages/LogEntry';
import { Timeline } from '@/pages/Timeline';
import { Categories } from '@/pages/Categories';
import { Reports } from '@/pages/Reports';
import { Settings } from '@/pages/Settings';
import type { ViewKey } from '@/types';

function App() {
  const [view, setView] = useState<ViewKey>('dashboard');

  return (
    <ThemeProvider>
      <DataProvider>
        <Shell view={view} setView={setView}>
          {view === 'dashboard' && <Dashboard setView={setView} />}
          {view === 'log' && <LogEntry />}
          {view === 'timeline' && <Timeline />}
          {view === 'categories' && <Categories />}
          {view === 'reports' && <Reports />}
          {view === 'settings' && <Settings />}
        </Shell>
      </DataProvider>
    </ThemeProvider>
  );
}

export default App;
