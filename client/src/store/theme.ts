import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  toggle: () => void;
  set: (t: Theme) => void;
}

const apply = (t: Theme) => document.documentElement.classList.toggle('dark', t === 'dark');

const initial: Theme =
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light';

export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: initial,
      toggle: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        apply(next);
        set({ theme: next });
      },
      set: (t) => {
        apply(t);
        set({ theme: t });
      },
    }),
    { name: 'tz-theme', onRehydrateStorage: () => (state) => state && apply(state.theme) },
  ),
);
