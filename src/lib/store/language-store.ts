import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import en from '../i18n/dictionaries/en.json';
import hi from '../i18n/dictionaries/hi.json';
import es from '../i18n/dictionaries/es.json';
import te from '../i18n/dictionaries/te.json';
import ta from '../i18n/dictionaries/ta.json';
import kn from '../i18n/dictionaries/kn.json';
import ml from '../i18n/dictionaries/ml.json';
import bn from '../i18n/dictionaries/bn.json';
import mr from '../i18n/dictionaries/mr.json';
import gu from '../i18n/dictionaries/gu.json';

type Language = 'en' | 'hi' | 'es' | 'te' | 'ta' | 'kn' | 'ml' | 'bn' | 'mr' | 'gu';

const dictionaries = {
  en,
  hi,
  es,
  te,
  ta,
  kn,
  ml,
  bn,
  mr,
  gu,
};

interface LanguageState {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: 'en',
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'healthy-family-language', // stored in localStorage
    }
  )
);

// Helper hook to get translations
export const useTranslation = () => {
  const language = useLanguageStore((state) => state.language);
  const dict = dictionaries[language];

  // A simple function to get nested keys like "nav.dashboard"
  const t = (key: string) => {
    const keys = key.split('.');
    let value: any = dict;
    for (const k of keys) {
      if (value[k] === undefined) {
        return key; // return key if translation is missing
      }
      value = value[k];
    }
    return value as string;
  };

  return { t, language };
};
