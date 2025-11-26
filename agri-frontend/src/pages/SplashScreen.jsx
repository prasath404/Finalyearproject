import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import '../styles/SplashScreen.css';

/**
 * Splash Screen Component
 * Landing page with language selection
 * Redirects logged-in users to their dashboard
 */
const SplashScreen = () => {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage(); // Use setLanguage instead
  const { isAuthenticated, user } = useAuth();

  /**
   * Redirect authenticated users to their dashboard
   */
  useEffect(() => {
    if (isAuthenticated && user) {
      const dashboardPath = `/${user.role}/dashboard`;
      navigate(dashboardPath);
    }
  }, [isAuthenticated, user, navigate]);

  /**
   * Handle language selection
   * @param {string} lang - Selected language code
   */
  const handleLanguageSelect = (lang) => {
    setLanguage(lang); // Use setLanguage directly
    // Navigate to login after 500ms
    setTimeout(() => {
      navigate('/login');
    }, 500);
  };

  return (
    <div className="splash-screen">
      {/* Logo Section */}
      <div className="splash-logo">
        <div className="logo-icon">🌾</div>
        <h1 className="app-title">Agri Connect</h1>
        <p className="app-subtitle">விவசாயிகளுக்கான AI தீர்வு</p>
        <p className="app-subtitle-en">AI Solution for Farmers</p>
      </div>

      {/* Language Selection */}
      <div className="language-selection">
        <h2 className="selection-title">
          Select Language / மொழியைத் தேர்ந்தெடுக்கவும்
        </h2>

        <div className="language-buttons">
          {/* Tamil Button */}
          <button
            className={`language-btn ${language === 'ta' ? 'active' : ''}`}
            onClick={() => handleLanguageSelect('ta')}
          >
            <span className="language-emoji">🇮🇳</span>
            <span className="language-name">தமிழ்</span>
            <span className="language-name-en">Tamil</span>
          </button>

          {/* English Button */}
          <button
            className={`language-btn ${language === 'en' ? 'active' : ''}`}
            onClick={() => handleLanguageSelect('en')}
          >
            <span className="language-emoji">🌐</span>
            <span className="language-name">English</span>
            <span className="language-name-en">ஆங்கிலம்</span>
          </button>
        </div>
      </div>

      {/* Features Highlight */}
      <div className="features-preview">
        <div className="feature-item">
          <span className="feature-icon">📊</span>
          <span className="feature-text">MSP Prediction</span>
        </div>
        <div className="feature-item">
          <span className="feature-icon">🌾</span>
          <span className="feature-text">Waste Management</span>
        </div>
        <div className="feature-item">
          <span className="feature-icon">🚜</span>
          <span className="feature-text">Tractor Pooling</span>
        </div>
        <div className="feature-item">
          <span className="feature-icon">👥</span>
          <span className="feature-text">Community</span>
        </div>
      </div>

      {/* Footer */}
      <div className="splash-footer">
        <p>© 2024 Agri Connect. All rights reserved.</p>
      </div>
    </div>
  );
};

export default SplashScreen;
