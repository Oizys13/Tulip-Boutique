// src/lib/i18n.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import resources from your locale files
import translationEN from '../locales/en';
import translationFR from '../locales/fr';
import translationAR from '../locales/ar';

// Structure resources correctly
const resources = {
  en: translationEN, // Use the entire imported object (which contains 'translation' key)
  fr: translationFR,
  ar: translationAR,
};

i18n
  .use(LanguageDetector) // Detect user language
  .use(initReactI18next) // Pass i18n down to react-i18next
  .init({
    resources,
    fallbackLng: 'fr', // Default language if detection fails or language not available
    debug: process.env.NODE_ENV === 'development', // Enable logs in development
    interpolation: {
      escapeValue: false, // React already safes from xss
    },
    // Optional: Configure language detector
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'], // Order of detection methods
      caches: ['localStorage'], // Cache detection in localStorage
    }
  });

export default i18n;