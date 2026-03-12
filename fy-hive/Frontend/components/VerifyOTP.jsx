import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import './VerifyOTP.css';

// localStorage key for verification state
const VERIFICATION_STORAGE_KEY = 'fyhive_verification_state';

// Helper functions for localStorage
const saveVerificationState = (state, customCooldownEndTime) => {
  try {
    localStorage.setItem(VERIFICATION_STORAGE_KEY, JSON.stringify({
      ...state,
      cooldownEndTime: customCooldownEndTime !== undefined ? customCooldownEndTime : (state.isCooldown ? Date.now() + state.cooldownTimeLeft * 1000 : undefined)
    }));
  } catch (error) {
    console.warn('Failed to save verification state to localStorage:', error);
  }
};

const loadVerificationState = () => {
  try {
    const stored = localStorage.getItem(VERIFICATION_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.warn('Failed to load verification state from localStorage:', error);
    return null;
  }
};

const clearVerificationState = () => {
  try {
    localStorage.removeItem(VERIFICATION_STORAGE_KEY);
  } catch (error) {
    console.warn('Failed to clear verification state from localStorage:', error);
  }
};

const VerifyOTP = () => {
  const [formData, setFormData] = useState({
    email: '',
    otp: ''
  });
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes in seconds
  const [resendCount, setResendCount] = useState(0);
  const [isCooldown, setIsCooldown] = useState(false);
  const [cooldownTimeLeft, setCooldownTimeLeft] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  // Load persisted verification state on component mount
  useEffect(() => {
    const persistedState = loadVerificationState();
    if (persistedState) {
      const now = Date.now();
      const { email, timeLeft: savedTimeLeft, timeLeftTimestamp, resendCount: savedResendCount, isCooldown: savedIsCooldown, cooldownEndTime } = persistedState;

      // Calculate remaining time for OTP timer
      let calculatedTimeLeft = 120; // default
      if (savedTimeLeft && timeLeftTimestamp) {
        const elapsed = Math.floor((now - timeLeftTimestamp) / 1000);
        calculatedTimeLeft = Math.max(0, savedTimeLeft - elapsed);
      }

      // Calculate remaining time for cooldown timer
      let calculatedCooldownTimeLeft = 0;
      let calculatedIsCooldown = false;
      if (savedIsCooldown && cooldownEndTime) {
        calculatedCooldownTimeLeft = Math.max(0, Math.floor((cooldownEndTime - now) / 1000));
        calculatedIsCooldown = calculatedCooldownTimeLeft > 0;
      }

      // Update state with persisted values
      setFormData(prev => ({ ...prev, email: email || prev.email }));
      setTimeLeft(calculatedTimeLeft);
      setResendCount(savedResendCount || 0);
      setIsCooldown(calculatedIsCooldown);
      setCooldownTimeLeft(calculatedCooldownTimeLeft);
    }
  }, []);

  // Pre-fill email if passed from registration (only if not already set from persistence)
  React.useEffect(() => {
    const email = location.state?.email;
    if (email && !formData.email) {
      setFormData(prev => ({ ...prev, email }));
      // Save initial state when email is set from registration
      saveVerificationState({
        email: email,
        timeLeft: 120,
        timeLeftTimestamp: Date.now(),
        resendCount: 0,
        isCooldown: false,
        cooldownTimeLeft: 0
      });
    }
  }, [location.state, formData.email]);

  // Timer countdown effect
  React.useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  // Cooldown countdown effect
  React.useEffect(() => {
    if (!isCooldown) return;

    const cooldownTimer = setInterval(() => {
      setCooldownTimeLeft(prev => {
        if (prev <= 1) {
          setIsCooldown(false);
          setResendCount(0); // Reset resend count after cooldown
          // Save reset state
          saveVerificationState({
            email: formData.email,
            timeLeft: timeLeft,
            timeLeftTimestamp: Date.now(),
            resendCount: 0,
            isCooldown: false,
            cooldownTimeLeft: 0
          });
          return 0;
        }
        const newTime = prev - 1;
        // Save updated cooldown time
        saveVerificationState({
          email: formData.email,
          timeLeft: timeLeft,
          timeLeftTimestamp: Date.now(),
          resendCount: resendCount,
          isCooldown: true,
          cooldownTimeLeft: newTime
        });
        return newTime;
      });
    }, 1000);

    return () => clearInterval(cooldownTimer);
  }, [isCooldown, formData.email, resendCount]);



  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setIsLoading(true);
    setIsSuccess(false);

    if (!formData.email || !formData.otp) {
      setMessage({ type: 'error', text: 'Please fill in all fields.' });
      setIsLoading(false);
      return;
    }

    if (formData.otp.length !== 6 || !/^\d{6}$/.test(formData.otp)) {
      setMessage({ type: 'error', text: 'Please enter a valid 6-digit OTP code.' });
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          otp: formData.otp
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsSuccess(true);
        setMessage({ type: 'success', text: data.message });
        // Clear persisted state on successful verification
        clearVerificationState();
        // Redirect to login page after successful verification
        setTimeout(() => {
          navigate('/login'); // Assuming there's a login page
        }, 2000);
      } else {
        setMessage({ type: 'error', text: data.error });
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error. Please try again later.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!formData.email) {
      setMessage({ type: 'error', text: 'Please enter your email address first.' });
      return;
    }

    // Check if user is in cooldown
    if (isCooldown) {
      setMessage({ type: 'error', text: `Please wait ${Math.floor(cooldownTimeLeft / 60)}:${(cooldownTimeLeft % 60).toString().padStart(2, '0')} before requesting another code.` });
      return;
    }

    setIsResending(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: data.message });
        // Reset timer on successful resend
        setTimeLeft(120);
        setFormData(prev => ({ ...prev, otp: '' }));

        // Update resend count from server response
        setResendCount(5 - data.attemptsRemaining);

        // Save state after resend
        saveVerificationState({
          email: formData.email,
          timeLeft: 120,
          timeLeftTimestamp: Date.now(),
          resendCount: 5 - data.attemptsRemaining,
          isCooldown: false,
          cooldownTimeLeft: 0
        });
      } else if (response.status === 429) {
        // Cooldown active
        setIsCooldown(true);
        setCooldownTimeLeft(data.cooldownRemaining);
        setMessage({ type: 'error', text: data.error });
        // Save state with cooldown - pass the absolute end time as 2nd parameter
        saveVerificationState({
          email: formData.email,
          timeLeft: timeLeft,
          timeLeftTimestamp: Date.now(),
          resendCount: resendCount,
          isCooldown: true,
          cooldownTimeLeft: data.cooldownRemaining
        }, Date.now() + data.cooldownRemaining * 1000);
      } else {
        setMessage({ type: 'error', text: data.error });
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to resend OTP. Please try again.' });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="verify-otp-page">
      <Navbar />
      <div className="verify-background">
        <div className="gradient-orb orb-1"></div>
        <div className="gradient-orb orb-2"></div>
        <div className="gradient-orb orb-3"></div>
      </div>
      {/* Honeycomb Pattern */}
      <div className="honeycomb-pattern">
        <div className="hexagon hex-1"></div>
        <div className="hexagon hex-2"></div>
        <div className="hexagon hex-3"></div>
        <div className="hexagon hex-4"></div>
        <div className="hexagon hex-5"></div>
        <div className="hexagon hex-6"></div>
        <div className="hexagon hex-7"></div>
        <div className="hexagon hex-8"></div>
      </div>
      {/* Floating Particles */}
      <div className="floating-particles">
        <div className="particle particle-1"></div>
        <div className="particle particle-2"></div>
        <div className="particle particle-3"></div>
        <div className="particle particle-4"></div>
        <div className="particle particle-5"></div>
        <div className="particle particle-6"></div>
      </div>
      <div className="verify-container">
        {/* Left Side - Info Section */}
        <div className="verify-info">
          <div className="info-content">
            <div className="verify-image-wrapper">
              <img
                src="../pictures/fyhive verify.jpeg"
                alt="FyHive Verification"
                className="verify-hero-image"
              />
            </div>
            <h1 className="info-title">Secure Verification</h1>
            <p className="info-description">
              Your account security is our top priority. We've sent a verification code to your email address to ensure your account remains protected.
            </p>
            <div className="security-features">
              <div className="feature-item">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                End-to-end encryption
              </div>
              <div className="feature-item">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Secure authentication
              </div>
              <div className="feature-item">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Privacy protection
              </div>
            </div>

            <div className="otp-security-tips">
              <h3 className="tips-title">OTP Security Tips</h3>
              <div className="tips-list">
                <div className="tip-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Never share your verification code with anyone
                </div>
                <div className="tip-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Use a secure internet connection
                </div>
                <div className="tip-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Be cautious of phishing attempts
                </div>
                <div className="tip-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Don't reuse verification codes
                </div>
                <div className="tip-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Codes expire quickly - use them immediately
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Verification Card */}
        <div className={`verify-card ${isLoading ? 'loading' : ''} ${isSuccess ? 'success' : ''}`}>
          <div className="back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <Link to="/register">Back to Registration</Link>
          </div>

          <div className="card-header">
            <div className="mail-icon-wrapper">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h2 className="card-title">Verify Your Email</h2>
            <p className="card-subtitle">Enter the 6-digit code we sent to</p>
            <p className="email-display">{formData.email || 'your email address'}</p>
            <div className="timer-display">
              <p className="timer-text">
                Time remaining: {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </p>
            </div>
          </div>

          {timeLeft <= 0 && (
            <div className="alert alert-danger">
              OTP has expired. Please request a new code.
            </div>
          )}

          {message && (
            <div className={`alert ${message.type === 'error' ? 'alert-danger' : 'alert-success'}`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="otp-section">
              <label className="otp-label" htmlFor="otp">Verification Code</label>
              <div className="otp-input-container">
                <input
                  type="text"
                  className="otp-input-single"
                  maxLength="6"
                  value={formData.otp}
                  onChange={(e) => {
                    const value = e.target.value.replace(/[^0-9]/g, '');
                    if (value.length <= 6) {
                      setFormData({ ...formData, otp: value });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSubmit(e);
                    } else if (e.key === 'Escape') {
                      setFormData({ ...formData, otp: '' });
                    }
                  }}
                  placeholder="Enter 6-digit code"
                  ref={(el) => el && el.focus()}
                  disabled={timeLeft <= 0}
                />
              </div>
              {formData.otp.length !== 6 && formData.otp.length > 0 && (
                <p className="error-message">Please enter a complete 6-digit code</p>
              )}
            </div>

            <button type="submit" className="verify-btn" disabled={isLoading || formData.otp.length !== 6}>
              {isLoading ? (
                <>
                  <div className="spinner-border spinner-border-sm"></div>
                  Verifying...
                </>
              ) : (
                'Verify Account'
              )}
            </button>
          </form>

          <div className="resend-section">
            <p className="resend-text">Didn't receive the code?</p>
            <button
              type="button"
              className="resend-btn"
              onClick={handleResendOTP}
              disabled={isResending || isCooldown}
            >
              {isResending ? 'Sending...' : isCooldown ? `Try again in ${Math.floor(cooldownTimeLeft / 60)}:${(cooldownTimeLeft % 60).toString().padStart(2, '0')}` : 'Resend Code'}
            </button>
          </div>

          <div className="help-section">
            <p className="help-text">
              Need help? <a href="#" className="help-link">Contact Support</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;
