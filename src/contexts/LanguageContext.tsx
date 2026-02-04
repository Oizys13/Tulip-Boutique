// src/contexts/LanguageContext.tsx
import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from "react";
import i18n from '../lib/i18n'; // Import your i18n instance

type Language = "ar" | "fr" | "en";

interface LanguageContextProps {
  language: Language;
  changeLanguage: (lang: Language) => void; // Renamed setLanguage to changeLanguage
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  // Initialize state from i18next's detected/current language
  // Cast is needed as i18n.language might be more specific (e.g., 'en-US')
  const [currentLanguage, setCurrentLanguage] = useState<Language>(i18n.language as Language || 'ar');

  // Function to change language using i18next and update local state
  const changeLanguage = useCallback((lang: Language) => {
    i18n.changeLanguage(lang).then(() => {
      setCurrentLanguage(lang); // Update state after i18next changes
    });
  }, []);

  // Effect to listen for language changes initiated elsewhere (e.g., detector)
  useEffect(() => {
    const handleLanguageChanged = (lng: string) => {
      setCurrentLanguage(lng as Language);
    };
    i18n.on('languageChanged', handleLanguageChanged);
    return () => {
      i18n.off('languageChanged', handleLanguageChanged);
    };
  }, []);

  return (
    // Provide the current language and the change function
    <LanguageContext.Provider value={{ language: currentLanguage, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

// Hook remains the same but provides different values now
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};