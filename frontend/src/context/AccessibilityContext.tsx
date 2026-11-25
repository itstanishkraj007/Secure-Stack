import type React from 'react';
import { createContext, useContext, useEffect, useState } from 'react';

export type FontScale = 'small' | 'normal' | 'large';
export type PortalLanguage = 'en' | 'hi';

interface AccessibilityContextValue {
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  language: PortalLanguage;
  toggleLanguage: () => void;
  t: (enText: string, hiText: string) => string;
}

const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(undefined);

const ROOT_FONT_PX: Record<FontScale, string> = {
  small: '14px',
  normal: '16px',
  large: '18px',
};

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fontScale, setFontScale] = useState<FontScale>(() => {
    try {
      const saved = localStorage.getItem('secure_stack_font_scale') as FontScale;
      return saved && ROOT_FONT_PX[saved] ? saved : 'normal';
    } catch {
      return 'normal';
    }
  });

  const [language, setLanguage] = useState<PortalLanguage>(() => {
    try {
      const saved = localStorage.getItem('secure_stack_lang') as PortalLanguage;
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.style.fontSize = ROOT_FONT_PX[fontScale];
    try {
      localStorage.setItem('secure_stack_font_scale', fontScale);
    } catch {
      // ignore storage quota errors
    }
  }, [fontScale]);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('secure_stack_lang', language);
    } catch {
      // ignore
    }
  }, [language]);

  const toggleLanguage = () => setLanguage((prev) => (prev === 'en' ? 'hi' : 'en'));
  const t = (enText: string, hiText: string) => (language === 'hi' ? hiText : enText);

  return (
    <AccessibilityContext.Provider value={{ fontScale, setFontScale, language, toggleLanguage, t }}>
      {children}
    </AccessibilityContext.Provider>
  );
};

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
}
