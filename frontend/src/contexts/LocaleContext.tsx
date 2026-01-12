/**
 * LocaleContext - Provides RTL support and language detection.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

export type Direction = 'ltr' | 'rtl';
export type Locale = 'en' | 'ar';

interface LocaleContextType {
  locale: Locale;
  direction: Direction;
  setLocale: (locale: Locale) => void;
  isRTL: boolean;
  t: (key: string) => string;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

const LOCALE_STORAGE_KEY = 'dms-locale';

// RTL languages
const RTL_LOCALES: Locale[] = ['ar'];

// Simple translations (can be extended with i18n library)
const translations: Record<Locale, Record<string, string>> = {
  en: {
    'app.name': 'Document Management System',
    'nav.home': 'Home',
    'nav.folders': 'Folders',
    'nav.search': 'Search',
    'nav.settings': 'Settings',
    'nav.logout': 'Logout',
    'action.upload': 'Upload',
    'action.download': 'Download',
    'action.delete': 'Delete',
    'action.share': 'Share',
    'action.rename': 'Rename',
    'action.cancel': 'Cancel',
    'action.save': 'Save',
    'action.create': 'Create',
    'action.close': 'Close',
    'folder.new': 'New Folder',
    'folder.empty': 'No folders here',
    'file.upload': 'Upload Files',
    'file.empty': 'No files here',
    'search.placeholder': 'Search files and folders...',
    'search.results': 'Search Results',
    'search.noResults': 'No results found',
    'theme.light': 'Light',
    'theme.dark': 'Dark',
    'theme.system': 'System',
    'loading': 'Loading...',
    'error.generic': 'Something went wrong',
    'error.retry': 'Retry',
  },
  ar: {
    'app.name': 'نظام إدارة الوثائق',
    'nav.home': 'الرئيسية',
    'nav.folders': 'المجلدات',
    'nav.search': 'بحث',
    'nav.settings': 'الإعدادات',
    'nav.logout': 'تسجيل خروج',
    'action.upload': 'رفع',
    'action.download': 'تحميل',
    'action.delete': 'حذف',
    'action.share': 'مشاركة',
    'action.rename': 'إعادة تسمية',
    'action.cancel': 'إلغاء',
    'action.save': 'حفظ',
    'action.create': 'إنشاء',
    'action.close': 'إغلاق',
    'folder.new': 'مجلد جديد',
    'folder.empty': 'لا توجد مجلدات',
    'file.upload': 'رفع الملفات',
    'file.empty': 'لا توجد ملفات',
    'search.placeholder': 'البحث في الملفات والمجلدات...',
    'search.results': 'نتائج البحث',
    'search.noResults': 'لا توجد نتائج',
    'theme.light': 'فاتح',
    'theme.dark': 'داكن',
    'theme.system': 'النظام',
    'loading': 'جاري التحميل...',
    'error.generic': 'حدث خطأ ما',
    'error.retry': 'إعادة المحاولة',
  },
};

/**
 * Get direction for a locale.
 */
function getDirection(locale: Locale): Direction {
  return RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';
}

/**
 * Get saved locale from localStorage or browser.
 */
function getSavedLocale(): Locale {
  if (typeof window === 'undefined') return 'en';

  // Check localStorage first
  const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
  if (saved === 'en' || saved === 'ar') {
    return saved;
  }

  // Fall back to browser language
  const browserLang = navigator.language.split('-')[0];
  if (browserLang === 'ar') return 'ar';

  return 'en';
}

interface LocaleProviderProps {
  children: React.ReactNode;
  defaultLocale?: Locale;
}

export function LocaleProvider({ children, defaultLocale = 'en' }: LocaleProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(() => getSavedLocale() || defaultLocale);

  const direction = useMemo(() => getDirection(locale), [locale]);
  const isRTL = direction === 'rtl';

  // Apply direction to document
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('dir', direction);
    html.setAttribute('lang', locale);

    // Update body class for RTL styling
    document.body.classList.toggle('rtl', isRTL);
  }, [direction, locale, isRTL]);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem(LOCALE_STORAGE_KEY, newLocale);
  }, []);

  // Simple translation function
  const t = useCallback(
    (key: string): string => {
      return translations[locale][key] || translations['en'][key] || key;
    },
    [locale]
  );

  const value = useMemo(
    () => ({
      locale,
      direction,
      setLocale,
      isRTL,
      t,
    }),
    [locale, direction, setLocale, isRTL, t]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/**
 * Hook to access locale context.
 */
export function useLocale() {
  const context = useContext(LocaleContext);
  if (context === undefined) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return context;
}

/**
 * LocaleToggle component - Button to switch between locales.
 */
export function LocaleToggle({ className = '' }: { className?: string }) {
  const { locale, setLocale } = useLocale();

  const toggleLocale = () => {
    setLocale(locale === 'en' ? 'ar' : 'en');
  };

  return (
    <button
      onClick={toggleLocale}
      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
        hover:bg-gray-200 dark:hover:bg-gray-700
        text-gray-700 dark:text-gray-300 ${className}`}
      title={locale === 'en' ? 'Switch to Arabic' : 'التبديل إلى الإنجليزية'}
      aria-label="Toggle language"
    >
      {locale === 'en' ? 'عربي' : 'EN'}
    </button>
  );
}

export default LocaleContext;
