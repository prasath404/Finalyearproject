import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { FaPhone, FaLock, FaUser, FaMapMarkerAlt, FaEye, FaEyeSlash } from 'react-icons/fa';
import '../styles/Register.css';

/**
 * Register Page Component
 * Handles new user registration for all roles
 */
const Register = () => {
  const navigate = useNavigate();
  const { register, isAuthenticated, user } = useAuth();
  const { t, language, toggleLanguage } = useLanguage();

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'farmer',
    district: '',
    village: '',
    pincode: '',
    preferredLanguage: 'ta',
  });

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated && user) {
      const dashboardPath = `/${user.role}/dashboard`;
      navigate(dashboardPath);
    }
  }, [isAuthenticated, user, navigate]);

  /**
   * Handle input changes
   */
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  /**
   * Validate form data
   */
  const validateForm = () => {
    // Name validation
    if (formData.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters');
      return false;
    }
    // Phone validation
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone)) {
      toast.error('Please enter a valid 10-digit phone number');
      return false;
    }
    // Password validation
    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return false;
    }
    // Password match validation
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return false;
    }
    // District validation
    if (!formData.district.trim()) {
      toast.error('District is required');
      return false;
    }
    // Village validation for farmers
    if (formData.role === 'farmer' && !formData.village.trim()) {
      toast.error('Village is required for farmers');
      return false;
    }
    // Pincode validation
    const pincodeRegex = /^\d{6}$/;
    if (!pincodeRegex.test(formData.pincode)) {
      toast.error('Please enter a valid 6-digit pincode');
      return false;
    }
    return true;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Prepare registration data
      const registrationData = {
        name: formData.name.trim(),
        phone: formData.phone,
        password: formData.password,
        role: formData.role,
        location: {
          district: formData.district.trim(),
          village: formData.village.trim(),
          pincode: formData.pincode,
        },
        preferredLanguage: formData.preferredLanguage,
      };

      // Call register function from AuthContext
      const result = await register(registrationData);

      if (result.success && result.user && result.user.name && result.user.role) {
        toast.success(`Welcome, ${result.user.name}!`);
        // Navigate to appropriate dashboard
        const dashboardPath = `/${result.user.role}/dashboard`;
        navigate(dashboardPath);
      } else {
        toast.error(result.message || 'Registration failed');
      }
    } catch (error) {
      toast.error('An error occurred during registration');
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      {/* Background Pattern */}
      <div className="register-background"></div>

      {/* Register Container */}
      <div className="register-container">
        {/* Logo Section */}
        <div className="register-logo">
          <div className="logo-icon">🌾</div>
          <h1 className="app-name">Agri Connect</h1>
        </div>

        {/* Language Toggle */}
        <button 
          className="language-toggle"
          onClick={toggleLanguage}
          type="button"
        >
          {language === 'ta' ? 'English' : 'தமிழ்'}
        </button>

        {/* Register Form */}
        <form className="register-form" onSubmit={handleSubmit}>
          <h2 className="form-title">{t('auth.registerTitle')}</h2>
          <p className="form-subtitle">
            {language === 'ta' 
              ? 'புதிய கணக்கை உருவாக்கவும்' 
              : 'Create your new account'
            }
          </p>

          {/* Name Input */}
          <div className="form-group">
            <label htmlFor="name">{t('auth.name')}</label>
            <div className="input-with-icon">
              <FaUser className="input-icon" />
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />
            </div>
          </div>

          {/* Phone Number Input */}
          <div className="form-group">
            <label htmlFor="phone">{t('auth.phone')}</label>
            <div className="input-with-icon">
              <FaPhone className="input-icon" />
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="10-digit mobile number"
                maxLength="10"
                required
              />
            </div>
          </div>

          {/* Role Selection */}
          <div className="form-group">
            <label htmlFor="role">{t('auth.selectRole')}</label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="role-select"
            >
              <option value="farmer">👨‍🌾 {t('auth.farmer')}</option>
              <option value="buyer">🏪 {t('auth.buyer')}</option>
              <option value="admin">👑 {t('auth.admin')}</option>
            </select>
          </div>

          {/* Two Column Layout for Location */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="district">{t('auth.district')}</label>
              <div className="input-with-icon">
                <FaMapMarkerAlt className="input-icon" />
                <input
                  type="text"
                  id="district"
                  name="district"
                  value={formData.district}
                  onChange={handleChange}
                  placeholder="District"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="pincode">{t('auth.pincode')}</label>
              <input
                type="text"
                id="pincode"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                placeholder="6-digit pincode"
                maxLength="6"
                required
              />
            </div>
          </div>

          {/* Village Input (Only for Farmers) */}
          {formData.role === 'farmer' && (
            <div className="form-group">
              <label htmlFor="village">{t('auth.village')}</label>
              <input
                type="text"
                id="village"
                name="village"
                value={formData.village}
                onChange={handleChange}
                placeholder="Village name"
                required
              />
            </div>
          )}

          {/* Password Input */}
          <div className="form-group">
            <label htmlFor="password">{t('auth.password')}</label>
            <div className="input-with-icon">
              <FaLock className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min. 6 characters"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input */}
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <div className="input-with-icon">
              <FaLock className="input-icon" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          {/* Language Preference */}
          <div className="form-group">
            <label>Preferred Language</label>
            <div className="language-options">
              <label className="radio-label">
                <input
                  type="radio"
                  name="preferredLanguage"
                  value="ta"
                  checked={formData.preferredLanguage === 'ta'}
                  onChange={handleChange}
                />
                <span>தமிழ் (Tamil)</span>
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="preferredLanguage"
                  value="en"
                  checked={formData.preferredLanguage === 'en'}
                  onChange={handleChange}
                />
                <span>English</span>
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="submit-btn"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : t('common.register')}
          </button>

          {/* Login Link */}
          <p className="form-footer">
            {t('auth.alreadyHaveAccount')}{' '}
            <Link to="/login" className="link">
              {t('common.login')}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;
