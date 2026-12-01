import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storageService, STORAGE_KEYS } from '../services/storageService';

const ThemeContext = createContext(null);
const THEME_COLORS = { light: '#1f6f5c', dark: '#111715' };
const darkQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)');

/**
 * Global theme state.
 *  - preference: 'system' (default) | 'light' | 'dark' — saved via storageService;
 *  - theme: the resolved 'light' | 'dark' that is applied as <html data-theme>.
 * 'system' follows the OS setting live.
 */
export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() => {
    const saved = storageService.getJSON(STORAGE_KEYS.theme, 'system');
    return ['light', 'dark', 'system'].includes(saved) ? saved : 'system';
  });
  const [systemDark, setSystemDark] = useState(() => Boolean(darkQuery()?.matches));

  // Follow OS changes while the preference is "system".
  useEffect(() => {
    const mq = darkQuery();
    if (!mq) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const theme = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  }, [theme]);

  const setTheme = useCallback((value) => {
    setPreference(value);
    storageService.setJSON(STORAGE_KEYS.theme, value);
  }, []);

  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);

  const value = useMemo(() => ({ theme, preference, setTheme, toggleTheme }), [theme, preference, setTheme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Custom hook: { theme, preference, setTheme, toggleTheme }. */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
