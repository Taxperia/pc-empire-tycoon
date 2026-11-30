/**
 * Localisation. All UI text comes from the dictionaries in this folder; components call
 * `t(key, params)`. Turkish and English are complete; other languages fall back to English
 * until their dictionaries are added (see ROADMAP).
 */
import { create } from 'zustand';
import { en } from './en';
import { tr } from './tr';

export type Lang = 'tr' | 'en';
export const LANGS: Record<Lang, { label: string; locale: string; dict: Record<string, string> }> = {
  tr: { label: 'Türkçe', locale: 'tr-TR', dict: tr },
  en: { label: 'English', locale: 'en-US', dict: en },
};

const stored = (typeof localStorage !== 'undefined' && localStorage.getItem('pcet.lang')) as Lang | null;

export const useLang = create<{ lang: Lang; setLang: (l: Lang) => void }>((set) => ({
  lang: stored && stored in LANGS ? stored : 'tr',
  setLang: (lang) => {
    localStorage.setItem('pcet.lang', lang);
    document.documentElement.lang = lang;
    set({ lang });
  },
}));

export const getLocale = (): string => LANGS[useLang.getState().lang].locale;

export type Params = Record<string, string | number | undefined>;

export function translate(lang: Lang, key: string, params?: Params): string {
  const raw = LANGS[lang].dict[key] ?? en[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (_: string, k: string) => {
    const v = params[k];
    return v === undefined ? '' : String(v);
  });
}

export const t = (key: string, params?: Params): string => translate(useLang.getState().lang, key, params);

/** Hook form: re-renders the component when the language changes. */
export function useT(): (key: string, params?: Params) => string {
  const lang = useLang((s) => s.lang);
  return (key, params) => translate(lang, key, params);
}
