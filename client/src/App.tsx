import { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Home from './pages/Home';
import Scanner from './pages/Scanner';
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import Rules from './pages/Rules';
import About from './pages/About';
import Footer from './components/Footer';
import { samples } from './data/samples';
import { syncOfflineScans } from './services/storage';

function toScannerSample(index: number) {
  const sample = samples[index] ?? samples[0];
  const color = sample.score >= 85 ? '#16A34A' : sample.score >= 65 ? '#F59E0B' : '#DC2626';
  const bgColor =
    sample.score >= 85
      ? 'rgba(22, 163, 74, 0.10)'
      : sample.score >= 65
        ? 'rgba(245, 158, 11, 0.12)'
        : 'rgba(220, 38, 38, 0.10)';

  return {
    ...sample,
    isDemo: true,
    brand: 'PackCheck Demo Sample',
    category: 'Packaged Food',
    harmfulItems: [],
    healthyAlternatives: [],
    ingredients: [],
    nutritionTable: [],
    declarations: sample.fields.map((field) => ({
      name: field.name,
      details: field.value,
      status: field.status,
    })),
    verdict: {
      title: `${sample.status} (DEMO)`,
      subtext: sample.notes,
      color,
      bgColor,
      borderColor: color,
    },
    fssaiLicense: 'Demo Data',
    batchNumber: 'Demo Data',
  };
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Default to clean commercial White + Emerald SaaS theme
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('packcheck_theme') as 'light' | 'dark') || 'light';
  });

  const [language, setLanguage] = useState<string>(() => {
    return localStorage.getItem('packcheck_language') || 'English';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('packcheck_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('packcheck_language', language);
  }, [language]);

  // Auto-sync queued offline scans when internet connection returns
  useEffect(() => {
    const handleOnline = () => {
      syncOfflineScans().catch(() => {});
    };
    window.addEventListener('online', handleOnline);
    if (navigator.onLine) {
      handleOnline();
    }
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  // Scroll to top immediately on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const loadSample = (index: number) => {
    localStorage.setItem('packcheck_demo_sample', JSON.stringify(toScannerSample(index)));
    navigate('/scanner');
  };

  return (
    <div className="app">
      <Navbar
        theme={theme}
        toggleTheme={toggleTheme}
        currentPath={location.pathname}
        language={language}
        setLanguage={setLanguage}
      />

      <Routes>
        <Route path="/" element={<Home nav={navigate} loadSample={loadSample} />} />
        <Route path="/scanner" element={<Scanner />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/history" element={<Dashboard />} />
        <Route path="/analytics" element={<Dashboard />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/reports/:id" element={<Reports />} />
        <Route path="/rules" element={<Rules />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Home nav={navigate} loadSample={loadSample} />} />
      </Routes>

      <Footer nav={navigate} />
    </div>
  );
}
