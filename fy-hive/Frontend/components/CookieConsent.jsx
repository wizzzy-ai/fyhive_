import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './CookieConsent.css';

const CONSENT_KEY = 'cookie-consent-accepted';

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const accepted = localStorage.getItem(CONSENT_KEY) === 'true';
    setVisible(!accepted);
  }, []);

  if (!visible || location.pathname === '/cookie-policy') return null;

  const acceptCookies = () => {
    localStorage.setItem(CONSENT_KEY, 'true');
    setVisible(false);
  };

  return (
    <div className="cookie-consent" id="gdpr" role="dialog" aria-live="polite" aria-label="Cookie consent">
      <div className="cookie-consent-content">
        <div className="cookie-consent-text">
          We use cookies to improve your experience.
          <Link to="/cookie-policy" className="cookie-consent-link"> Learn more</Link>
        </div>
        <button type="button" className="cookie-consent-btn" onClick={acceptCookies}>
          Accept
        </button>
      </div>
    </div>
  );
};

export default CookieConsent;
