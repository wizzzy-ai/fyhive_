import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../src/LanguageContext.jsx';
import Navbar from './Navbar.jsx';
import './CookiePolicy.css';

const CookiePolicy = () => {
  const { t } = useLanguage();
  return (
    <div className="landing-page">
      <Navbar />
      <div className="cookie-policy-container">
        <div className="cookie-policy-content">
          <div className="cookie-policy-header">
            <Link to="/" className="back-button">
              ← {t('common.back')} {t('home.title')}
            </Link>
            <h1>{t('cookies.title')}</h1>
            <p className="last-updated">Last updated: {new Date().toLocaleDateString()}</p>
          </div>

          <section>
            <h2>1. What Are Cookies</h2>
            <p>Cookies are small text files that are stored on your device when you visit our website. They help us provide you with a better browsing experience by remembering your preferences and understanding how you use our platform.</p>
          </section>

          <section>
            <h2>2. How We Use Cookies</h2>
            <p>We use cookies for the following purposes:</p>
            <ul>
              <li><strong>Essential Cookies:</strong> Required for the website to function properly</li>
              <li><strong>Analytics Cookies:</strong> Help us understand how visitors use our site</li>
              <li><strong>Functional Cookies:</strong> Remember your preferences and settings</li>
              <li><strong>Marketing Cookies:</strong> Used to deliver relevant advertisements</li>
            </ul>
          </section>

          <section>
            <h2>3. Types of Cookies We Use</h2>

            <h3>3.1 Essential Cookies</h3>
            <p>These cookies are necessary for our website to function and cannot be disabled. They include:</p>
            <ul>
              <li>Session management cookies</li>
              <li>Security cookies</li>
              <li>Load balancing cookies</li>
            </ul>

            <h3>3.2 Analytics Cookies</h3>
            <p>These cookies help us understand how visitors interact with our website:</p>
            <ul>
              <li>Google Analytics cookies</li>
              <li>Usage tracking cookies</li>
              <li>Performance monitoring cookies</li>
            </ul>

            <h3>3.3 Functional Cookies</h3>
            <p>These cookies remember your preferences:</p>
            <ul>
              <li>Language preferences</li>
              <li>Theme settings</li>
              <li>Location-based preferences</li>
            </ul>

            <h3>3.4 Marketing Cookies</h3>
            <p>These cookies are used to deliver personalized advertisements:</p>
            <ul>
              <li>Social media pixels</li>
              <li>Retargeting cookies</li>
              <li>Advertising platform cookies</li>
            </ul>
          </section>

          <section>
            <h2>4. Third-Party Cookies</h2>
            <p>We may use third-party services that set their own cookies:</p>
            <ul>
              <li><strong>Google Analytics:</strong> For website analytics and reporting</li>
              <li><strong>Social Media Platforms:</strong> For social sharing and engagement</li>
              <li><strong>Advertising Networks:</strong> For targeted advertising</li>
            </ul>
          </section>

          <section>
            <h2>5. Cookie Management</h2>
            <p>You can control and manage cookies in several ways:</p>

            <h3>5.1 Browser Settings</h3>
            <p>Most web browsers allow you to control cookies through their settings. You can:</p>
            <ul>
              <li>Block all cookies</li>
              <li>Block third-party cookies</li>
              <li>Delete existing cookies</li>
              <li>Receive notifications when cookies are set</li>
            </ul>

            <h3>5.2 Our Cookie Preferences</h3>
            <p>You can manage your cookie preferences through our cookie consent banner or settings panel.</p>
          </section>

          <section>
            <h2>6. Impact of Disabling Cookies</h2>
            <p>If you disable certain cookies, some features of our website may not function properly:</p>
            <ul>
              <li>Difficulty logging in or staying logged in</li>
              <li>Loss of personalized settings</li>
              <li>Reduced website performance</li>
              <li>Limited access to certain features</li>
            </ul>
          </section>

          <section>
            <h2>7. Updates to This Policy</h2>
            <p>We may update this Cookie Policy from time to time. We will notify you of any material changes by posting the new policy on our platform and updating the "Last updated" date.</p>
          </section>

          <section>
            <h2>8. Contact Us</h2>
            <p>If you have any questions about our use of cookies, please contact us at:</p>
            <p>Email: privacy@fyhive.com</p>
            <p>Address: [Your Business Address]</p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default CookiePolicy;
