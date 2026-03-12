import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../src/LanguageContext.jsx';
import Navbar from './Navbar.jsx';
import { useToast } from './ToastSystem.jsx';
import './Register.css';

const Register = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const toast = useToast();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [message, setMessage] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, label: '', color: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mascotState, setMascotState] = useState('idle');
  const [fieldErrors, setFieldErrors] = useState({});
  const mascotRef = useRef(null);

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  const validatePasswordStrong = (password) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(String(password || ''));

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (mascotRef.current) {
        const mascotRect = mascotRef.current.getBoundingClientRect();
        const mascotCenterX = mascotRect.left + mascotRect.width / 2;
        const mascotCenterY = mascotRect.top + mascotRect.height / 2;
        const distance = Math.sqrt(
          Math.pow(e.clientX - mascotCenterX, 2) + Math.pow(e.clientY - mascotCenterY, 2)
        );

        if (distance < 150) {
          setMascotState('watching');
        } else {
          setMascotState('idle');
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleMascotClick = () => {
    setMascotState('excited');
    setTimeout(() => setMascotState('idle'), 1000);
  };

  const handleSocialLogin = (provider) => {
    // Redirect to social login endpoint
    window.location.href = `http://localhost:5000/api/auth/${provider}`;
  };

  const calculatePasswordStrength = (password) => {
    let score = 0;

    // Length check
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;

    // Character variety checks
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    // Determine strength level
    let label, color;
    if (score <= 2) {
      label = 'Weak';
      color = '#ff6b6b';
    } else if (score <= 4) {
      label = 'Fair';
      color = '#ffa500';
    } else if (score <= 5) {
      label = 'Good';
      color = '#FFC83D';
    } else {
      label = 'Strong';
      color = '#4CAF50';
    }

    return { score, label, color };
  };

  const handleChange = async (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));

    if (name === 'password') {
      const strength = calculatePasswordStrength(value);
      setPasswordStrength(strength);
    }

    if (name === 'username' && value.trim()) {
      // Check for username suggestions when typing username
      try {
        const response = await fetch(`http://localhost:5000/api/suggestions?email=${encodeURIComponent(formData.email || 'temp@example.com')}`);
        const data = await response.json();
        if (response.ok) {
          setSuggestions(data.suggestions);
        } else {
          setSuggestions([]);
        }
      } catch (error) {
        console.error('Error fetching suggestions:', error);
        setSuggestions([]);
      }
    } else if (name === 'username') {
      setSuggestions([]);
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (name === 'email' && !validateEmail(value)) next.email = t('validation.email');
      if (name === 'password' && !validatePasswordStrong(value)) next.password = t('validation.passwordWeak');
      if (name === 'confirmPassword' && value !== formData.password) next.confirmPassword = t('validation.passwordMismatch');
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setSuggestions([]);
    const errors = {
      username: formData.username.trim().length < 3 ? t('validation.usernameShort') : '',
      email: !validateEmail(formData.email) ? t('validation.email') : '',
      password: !validatePasswordStrong(formData.password) ? t('validation.passwordWeak') : '',
      confirmPassword: formData.password !== formData.confirmPassword ? t('validation.passwordMismatch') : ''
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    try {
      const response = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: data.message });
        toast.success(data.message || 'Registration successful');
        // Redirect to OTP verification page
        setTimeout(() => {
          navigate('/verify-otp', { state: { email: formData.email } });
        }, 2000);
      } else {
        setMessage({ type: 'error', text: data.error });
        toast.error(data.error || t('common.networkError'));
        if (data.suggestions) {
          setSuggestions(data.suggestions);
        }
      }
    } catch {
      setMessage({ type: 'error', text: t('common.networkError') });
      toast.error(t('common.networkError'));
    }
  };

  return (
    <div className="register-page">
      <div className="floating-particles">
        {[...Array(20)].map((_, i) => (
          <div key={i} className="particle"></div>
        ))}
      </div>
      <Navbar />
      <div className="register-container">
        <div className="register-content">
          <div className="register-image">
            <img
              ref={mascotRef}
              src="../pictures/fyhive mascot.jpeg"
              alt="FyHive Mascot"
              className={`mascot-${mascotState}`}
              onClick={handleMascotClick}
            />
          </div>
          <div className="register-form-wrapper">
            <h1>{t('register.title')}</h1>
            <p>{t('register.subtitle')}</p>
            <div className="register-benefits">
              <h3>{t('register.whyJoin')}</h3>
              <ul>
                <li>{t('register.benefit1')}</li>
                <li>{t('register.benefit2')}</li>
                <li>{t('register.benefit3')}</li>
                <li>{t('register.benefit4')}</li>
                <li>{t('register.benefit5')}</li>
              </ul>
            </div>
          <form className="register-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">{t('register.username')}</label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder={t('register.enterUsername')}
              />
              {!!fieldErrors.username && <div className="inline-error">{fieldErrors.username}</div>}
              {suggestions.length > 0 && (
                <div className="username-suggestions">
                  <span className="suggestions-label">{t('register.suggestionsLabel')}</span>
                  <div className="suggestions-pills">
                    {suggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        type="button"
                        className="suggestion-pill"
                        onClick={() => setFormData({ ...formData, username: suggestion })}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="email">{t('register.emailAddress')}</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder={t('register.enterEmail')}
              />
              {!!fieldErrors.email && <div className="inline-error">{fieldErrors.email}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="password">{t('register.password')}</label>
              <div className="password-input-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  placeholder={t('register.createPassword')}
                  minLength="6"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? t('common.hidePassword') : t('common.showPassword')}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {formData.password && (
                <div className="password-strength">
                  <div className="strength-bar">
                    <div
                      className="strength-fill"
                      style={{
                        width: `${(passwordStrength.score / 5) * 100}%`,
                        backgroundColor: passwordStrength.color
                      }}
                    ></div>
                  </div>
                  <span className="strength-label" style={{ color: passwordStrength.color }}>
                    {passwordStrength.label}
                  </span>
                </div>
              )}
              {!!fieldErrors.password && <div className="inline-error">{fieldErrors.password}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="confirmPassword">{t('register.confirmPassword')}</label>
              <div className="password-input-container">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  placeholder={t('register.confirmYourPassword')}
                  minLength="6"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? t('common.hidePassword') : t('common.showPassword')}
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {!!fieldErrors.confirmPassword && <div className="inline-error">{fieldErrors.confirmPassword}</div>}
            </div>
            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  required
                />
                <span className="checkmark"></span>
                {t('register.iAgreeTo')}
                {' '}
                <Link to="/terms-of-service" target="_blank">{t('register.termsOfServiceLabel')}</Link>
                {' '}
                {t('common.and')}
                {' '}
                <Link to="/privacy-policy" target="_blank">{t('register.privacyPolicyLabel')}</Link>
              </label>
            </div>
            <button type="submit" className="btn-register" disabled={!acceptTerms}>{t('register.register')}</button>
          </form>
          {message && (
            <div className={`register-message ${message.type}`}>
              {message.text}
            </div>
          )}
          <div className="social-login">
            <p>{t('register.orRegisterWith')}</p>
            <div className="social-login-buttons">
              <button className="btn-social btn-google" onClick={() => handleSocialLogin('google')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                {t('register.continueGoogle')}
              </button>
              <button className="btn-social btn-apple" onClick={() => handleSocialLogin('apple')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" fill="currentColor"/>
                </svg>
                {t('register.continueApple')}
              </button>
            </div>
          </div>
          <p className="login-link">
            {t('register.alreadyHaveAccount')} <Link to="/login">{t('register.loginHereNow')}</Link>
          </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
