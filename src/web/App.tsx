import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';
import { Globe, User as UserIcon } from 'lucide-react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home, History, Settings, BookOpen, BarChart2, Sun, Moon } from 'lucide-react';
import HomePage from './pages/Home';
import HistoryPage from './pages/History';
import SettingsPage from './pages/Settings';
import VideoDetailPage from './pages/VideoDetail';
import VocabularyPage from './pages/Vocabulary';
import StatsPage from './pages/Stats';
import { useTheme } from './hooks/useTheme';
import { useState, useEffect } from 'react';
import { settingsApi } from './lib/api';

function Layout({ children }: { children: React.ReactNode }) {
  const { t, lang, toggleLang } = useLanguage();

  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const [profile, setProfile] = useState({ username: '本地极客', avatarUrl: '' });

  const fetchProfile = () => {
    settingsApi.getSettings().then(data => {
      setProfile({
        username: data.username || '本地极客',
        avatarUrl: data.avatarUrl || ''
      });
    }).catch(console.error);
  };

  useEffect(() => {
    fetchProfile();
    window.addEventListener('settingsUpdated', fetchProfile);
    return () => window.removeEventListener('settingsUpdated', fetchProfile);
  }, []);
  
  const navItems = [
    { path: '/', icon: Home, label: t('home') },
    { path: '/history', icon: History, label: t('history') },
    { path: '/vocabulary', icon: BookOpen, label: t('vocab') },
    { path: '/stats', icon: BarChart2, label: t('stats') },
    { path: '/settings', icon: Settings, label: t('settings') },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#0a0a0a] text-zinc-900 dark:text-zinc-200 flex transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-zinc-200 dark:border-zinc-800/60 p-4 bg-white dark:bg-[#0a0a0a]">
        <div className="mb-8 px-4 py-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">{t('app_title')}</h1>
            <div className="flex gap-1">
              <button 
                onClick={toggleLang}
                className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors"
                title="Toggle Language"
              >
                <Globe size={18} />
              </button>
              <button 
                onClick={toggleTheme}
                className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors"
              >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-zinc-200 dark:border-zinc-800">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="Avatar" className="w-8 h-8 rounded-full object-cover border border-zinc-200 dark:border-zinc-700" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <UserIcon size={16} />
              </div>
            )}
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {profile.username}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-500 truncate">
                {t('local_user')}
              </p>
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-colors text-sm font-medium ${
                  isActive 
                    ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100' 
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        
        {/* User Manual Link */}
        <div className="p-4 mt-auto">
          <a 
            href="https://github.com/your-username/IanAILang#readme" 
            target="_blank" 
            rel="noreferrer"
            className="flex items-center gap-2 text-sm text-zinc-500 hover:text-indigo-500 transition-colors"
          >
            <BookOpen size={16} />
            <span>使用手册 / GitHub</span>
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Mobile Header with Theme Toggle */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800/60 bg-white dark:bg-[#0a0a0a]">
          <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">{t('app_title')}</h1>
          <div className="flex gap-1">
            <button 
              onClick={toggleLang}
              className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors"
              title="Toggle Language"
            >
              <Globe size={18} />
            </button>
            <button 
              onClick={toggleTheme}
              className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-4xl mx-auto">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Bottom Tab */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800/60 flex justify-around p-2 pb-safe z-50">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                isActive ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-500 dark:text-zinc-500'
              }`}
            >
              <Icon size={20} className={isActive ? 'stroke-[2.5px]' : 'stroke-2'} />
              <span className="text-[10px] mt-1 font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/vocabulary" element={<VocabularyPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/video/:id" element={<VideoDetailPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<div className="text-center mt-20 text-zinc-500">页面开发中...</div>} />
            </Routes>
          </Layout>
        </Router>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;