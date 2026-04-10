import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LanguageCode, TranslationResult, TranslationHistory, UserSettings } from '@/types';

interface TranslationState {
  // 当前翻译
  sourceText: string;
  targetText: string;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  isTranslating: boolean;
  error: string | null;
  
  // 历史记录
  history: TranslationHistory[];
  
  // 用户设置
  settings: UserSettings;
  
  // Actions
  setSourceText: (text: string) => void;
  setTargetText: (text: string) => void;
  setSourceLang: (lang: LanguageCode) => void;
  setTargetLang: (lang: LanguageCode) => void;
  swapLanguages: () => void;
  setIsTranslating: (isTranslating: boolean) => void;
  setError: (error: string | null) => void;
  addToHistory: (result: TranslationResult) => void;
  toggleFavorite: (id: string) => void;
  clearHistory: () => void;
  updateSettings: (settings: Partial<UserSettings>) => void;
}

const defaultSettings: UserSettings = {
  sourceLang: 'zh',
  targetLang: 'my',
  autoPlay: false,
  speechRate: 1,
  offlineMode: false,
  highContrast: false,
  largeFont: false,
};

export const useTranslationStore = create<TranslationState>()(
  persist(
    (set, get) => ({
      sourceText: '',
      targetText: '',
      sourceLang: 'zh',
      targetLang: 'my',
      isTranslating: false,
      error: null,
      history: [],
      settings: defaultSettings,

      setSourceText: (text) => set({ sourceText: text }),
      setTargetText: (text) => set({ targetText: text }),
      setSourceLang: (lang) => set({ sourceLang: lang }),
      setTargetLang: (lang) => set({ targetLang: lang }),
      swapLanguages: () => {
        const { sourceLang, targetLang, sourceText, targetText } = get();
        set({
          sourceLang: targetLang,
          targetLang: sourceLang,
          sourceText: targetText,
          targetText: sourceText,
        });
      },
      setIsTranslating: (isTranslating) => set({ isTranslating }),
      setError: (error) => set({ error }),
      addToHistory: (result) => {
        const historyItem: TranslationHistory = {
          id: result.id,
          sourceText: result.sourceText,
          targetText: result.targetText,
          sourceLang: result.sourceLang,
          targetLang: result.targetLang,
          timestamp: result.timestamp,
          isFavorite: result.isFavorite,
        };
        set((state) => ({
          history: [historyItem, ...state.history].slice(0, 100),
        }));
      },
      toggleFavorite: (id) => {
        set((state) => ({
          history: state.history.map((item) =>
            item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
          ),
        }));
      },
      clearHistory: () => set({ history: [] }),
      updateSettings: (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        }));
      },
    }),
    {
      name: 'translation-storage',
      partialize: (state) => ({
        history: state.history,
        settings: state.settings,
      }),
    }
  )
);
