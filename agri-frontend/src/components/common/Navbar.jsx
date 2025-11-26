// src/components/common/Navbar.jsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { FaUser, FaSignOutAlt, FaGlobe } from 'react-icons/fa';
import '../../styles/common/Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { toggleLanguage, language, t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Logo */}
        <Link to={`/${user.role}/dashboard`} className="navbar-logo">
          <span className="logo-icon">🌾</span>
          <span className="logo-text">Agri Connect</span>
        </Link>

        {/* Right Section */}
        <div className="navbar-right">
          {/* Language Toggle */}
          <button className="navbar-btn" onClick={toggleLanguage}>
            <FaGlobe />
            <span>{language === 'ta' ? 'EN' : 'த'}</span>
          </button>

          {/* Profile */}
          <div className="navbar-profile">
            <FaUser />
            <span>{user.name}</span>
          </div>

          {/* Logout */}
          <button className="navbar-btn logout" onClick={handleLogout}>
            <FaSignOutAlt />
            <span>{t('common.logout')}</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;