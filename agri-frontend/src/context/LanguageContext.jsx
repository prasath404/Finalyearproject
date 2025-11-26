import React, { createContext, useState, useContext, useEffect } from 'react';
import { translations } from '../utils/translations';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('ta'); // Default: Tamil

  // Load preferred language on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setLanguage(user.preferredLanguage || 'ta');
      } catch (error) {
        console.error('Failed to load language preference:', error);
      }
    }
  }, []);

  // Set language and update localStorage
  const changeLanguage = (lang) => {
    setLanguage(lang);
    
    // Update in localStorage
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        user.preferredLanguage = lang;
        localStorage.setItem('user', JSON.stringify(user));
      } catch (error) {
        console.error('Failed to save language preference:', error);
      }
    }
  };

  // Toggle between Tamil and English
  const toggleLanguage = () => {
    const newLang = language === 'ta' ? 'en' : 'ta';
    changeLanguage(newLang);
  };

  // Get translated text with support for nested keys (e.g., 'auth.loginTitle')
  const t = (key) => {
    if (!key) return '';
    
    // Split key by dots (e.g., 'auth.loginTitle' -> ['auth', 'loginTitle'])
    const keys = key.split('.');
    let value = translations[language];
    
    // Navigate through nested object
    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        value = undefined;
        break;
      }
    }
    
    // If translation not found, log warning and return the key
    if (value === undefined) {
      console.warn(`Translation missing for key: "${key}" in language: "${language}"`);
      return key;
    }
    
    return value;
  };

  const value = {
    language,
    setLanguage: changeLanguage,
    toggleLanguage,
    t,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

// Custom hook to use language context
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};

export default LanguageContext;
