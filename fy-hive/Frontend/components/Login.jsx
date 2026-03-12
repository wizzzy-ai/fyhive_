import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../src/LanguageContext.jsx';
import Navbar from './Navbar.jsx';
import { useToast } from './ToastSystem.jsx';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const toast = useToast();
  const [formData, setFormData] = useState(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    return {
      email: rememberedEmail || '',
      password: '',
      rememberMe: !!rememberedEmail
    };
  });
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mascotState, setMascotState] = useState('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const mascotRef = useRef(null);

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  const validatePassword = (password) => String(password || '').length >= 8;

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
    window.location.href = `http://localhost:5001/api/auth/${provider}`;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (name === 'email' && !validateEmail(value)) next.email = t('validation.email');
      if (name === 'password' && !validatePassword(value)) next.password = t('validation.passwordMin');
      return next;
    });
  };

  const handleTwoFactorSubmit = async () => {
    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/two-factor/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          token: twoFactorCode,
          rememberMe: formData.rememberMe
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: data.message });
        toast.success(data.message || 'Logged in successfully');
        // Save token to localStorage
        localStorage.setItem('token', data.token);
        // Save email to localStorage if rememberMe is checked
        if (formData.rememberMe) {
          localStorage.setItem('rememberedEmail', formData.email);
        } else {
          localStorage.removeItem('rememberedEmail');
        }
        // Redirect to user profile after successful login
        setTimeout(() => {
          navigate('/profile');
        }, 2000);
      } else {
        setMessage({ type: 'error', text: data.error });
        toast.error(data.error || t('common.networkError'));
      }
    } catch {
      setMessage({ type: 'error', text: t('common.networkError') });
      toast.error(t('common.networkError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setIsLoading(true);
    if (!validateEmail(formData.email) || !validatePassword(formData.password)) {
      setFieldErrors({
        email: !validateEmail(formData.email) ? t('validation.email') : '',
        password: !validatePassword(formData.password) ? t('validation.passwordMin') : ''
      });
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          rememberMe: formData.rememberMe
        }),
      });

      const data = await response.json();

      if (response.ok) {
        if (data.requiresTwoFactor) {
          setRequiresTwoFactor(true);
          setMessage({ type: 'info', text: t('login.twoFactorPrompt') });
          toast.info(t('login.twoFactorPrompt'));
        } else {
          setMessage({ type: 'success', text: data.message });
          toast.success(data.message || 'Logged in successfully');
          // Save token to localStorage
          localStorage.setItem('token', data.token);
          // Save email to localStorage if rememberMe is checked
          if (formData.rememberMe) {
            localStorage.setItem('rememberedEmail', formData.email);
          } else {
            localStorage.removeItem('rememberedEmail');
          }
          // Redirect to user profile after successful login
          setTimeout(() => {
            navigate('/profile');
          }, 2000);
        }
      } else {
        setMessage({ type: 'error', text: data.error });
        toast.error(data.error || t('common.networkError'));
      }
    } catch {
      setMessage({ type: 'error', text: t('common.networkError') });
      toast.error(t('common.networkError'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="floating-particles">
        {[...Array(20)].map((_, i) => (
          <div key={i} className="particle"></div>
        ))}
      </div>
      <Navbar />
      <div className="login-container">
        <div className="login-content">
          <div className="login-image">
            <img
              ref={mascotRef}
              src="../pictures/fyhive login.jpeg"
              alt="FyHive Mascot"
              className={`mascot-${mascotState}`}
              onClick={handleMascotClick}
            />
          </div>
          <div className="login-form-wrapper">
            <h1>{t('login.title')}</h1>
            <p>{t('login.subtitle')}</p>
            <form className="login-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="email">{t('login.emailAddress')}</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  placeholder={t('login.enterEmail')}
                />
                {!!fieldErrors.email && <div className="inline-error">{fieldErrors.email}</div>}
              </div>
              <div className="form-group">
                <label htmlFor="password">{t('login.password')}</label>
                <div className="password-input-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    placeholder={t('login.enterPassword')}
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
                {!!fieldErrors.password && <div className="inline-error">{fieldErrors.password}</div>}
              </div>
              {requiresTwoFactor && (
                <div className="form-group">
                  <label htmlFor="twoFactorCode">{t('login.twoFactorCode')}</label>
                  <input
                    type="text"
                    id="twoFactorCode"
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    placeholder={t('login.twoFactorPlaceholder')}
                    maxLength={6}
                  />
                </div>
              )}
              <div className="form-group remember-me">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                  />
                  <span className="checkmark"></span>
                  {t('login.rememberMeLabel')}
                </label>
              </div>
              {requiresTwoFactor ? (
                <button
                  type="button"
                  className="btn-login"
                  disabled={isLoading || twoFactorCode.length !== 6}
                  onClick={handleTwoFactorSubmit}
                >
                  {isLoading ? t('login.verifying') : t('login.verifyAndLogin')}
                </button>
              ) : (
                <button type="submit" className="btn-login" disabled={isLoading}>
                  {isLoading ? t('login.loading') : t('login.logIn')}
                </button>
              )}
            </form>
            {message && (
              <div className={`login-message ${message.type}`}>
                {message.text}
              </div>
            )}
            <div className="social-login">
              <p>{t('login.orLoginWith')}</p>
              <div className="social-login-buttons">
                <button className="btn-social btn-google" onClick={() => handleSocialLogin('google')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  {t('login.continueGoogle')}
                </button>
                <button className="btn-social btn-apple" onClick={() => handleSocialLogin('apple')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" fill="currentColor"/>
                  </svg>
                  {t('login.continueApple')}
                </button>
              </div>
            </div>
            <p className="register-link">
              <Link to="/forgot-password">{t('login.forgotPasswordLink')}</Link>
            </p>
            <p className="register-link">
              {t('login.noAccountCta')} <Link to="/register">{t('login.registerHere')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
