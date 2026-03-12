import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../src/LanguageContext.jsx';
import Navbar from './Navbar.jsx';
import './TermsOfService.css';

const TermsOfService = () => {
  const { t } = useLanguage();
  return (
    <div className="landing-page">
      <Navbar />
      <div className="terms-of-service-container">
        <div className="terms-of-service-content">
          <div className="terms-of-service-header">
            <Link to="/" className="back-button">
              ← {t('common.back')} {t('home.title')}
            </Link>
            <h1>{t('terms.title')}</h1>
            <p className="last-updated">Last updated: {new Date().toLocaleDateString()}</p>
          </div>

          <section>
            <h2>1. Acceptance of Terms</h2>
            <p>Welcome to FyHive ("we," "our," or "us"). These Terms of Service ("Terms") govern your use of our social media platform and services. By accessing or using FyHive, you agree to be bound by these Terms. If you do not agree to these Terms, please do not use our services.</p>
          </section>

          <section>
            <h2>2. Description of Service</h2>
            <p>FyHive is a social media platform that allows users to:</p>
            <ul>
              <li>Create and share posts, photos, videos, and other content</li>
              <li>Join and participate in communities</li>
              <li>Connect with other users through messaging</li>
              <li>Discover trending topics and content</li>
              <li>Customize profiles and preferences</li>
            </ul>
          </section>

          <section>
            <h2>3. User Eligibility</h2>
            <p>To use FyHive, you must:</p>
            <ul>
              <li>Be at least 13 years old</li>
              <li>Provide accurate and complete registration information</li>
              <li>Maintain the security of your account credentials</li>
              <li>Be responsible for all activities under your account</li>
            </ul>
            <p>We reserve the right to terminate accounts that violate these requirements.</p>
          </section>

          <section>
            <h2>4. User Conduct</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Post harmful, offensive, or illegal content</li>
              <li>Harass, bully, or intimidate other users</li>
              <li>Share false or misleading information</li>
              <li>Violate intellectual property rights</li>
              <li>Attempt to hack, spam, or disrupt our services</li>
              <li>Create fake accounts or impersonate others</li>
              <li>Use our platform for commercial purposes without permission</li>
            </ul>
          </section>

          <section>
            <h2>5. Content Ownership and Rights</h2>

            <h3>5.1 Your Content</h3>
            <p>You retain ownership of content you post on FyHive. However, by posting content, you grant us a non-exclusive, royalty-free, worldwide license to use, display, and distribute your content on our platform.</p>

            <h3>5.2 Our Content</h3>
            <p>All FyHive branding, logos, and platform features are our intellectual property. You may not use them without our written permission.</p>

            <h3>5.3 Content Moderation</h3>
            <p>We reserve the right to remove or restrict access to content that violates these Terms or our community guidelines.</p>
          </section>

          <section>
            <h2>6. Privacy and Data</h2>
            <p>Your privacy is important to us. Please review our Privacy Policy, which explains how we collect, use, and protect your personal information. By using FyHive, you consent to our data practices as described in the Privacy Policy.</p>
          </section>

          <section>
            <h2>7. Account Suspension and Termination</h2>
            <p>We may suspend or terminate your account if you violate these Terms. You may also terminate your account at any time. Upon termination, your right to use FyHive ceases immediately, though some provisions of these Terms may survive.</p>
          </section>

          <section>
            <h2>8. Disclaimers and Limitations</h2>

            <h3>8.1 Service Availability</h3>
            <p>FyHive is provided "as is" and "as available." We do not guarantee uninterrupted service and are not liable for any downtime or technical issues.</p>

            <h3>8.2 User-Generated Content</h3>
            <p>We are not responsible for the accuracy, completeness, or reliability of user-generated content. Users are solely responsible for their own content and interactions.</p>

            <h3>8.3 Limitation of Liability</h3>
            <p>To the maximum extent permitted by law, FyHive's liability is limited to the amount you paid us in the past 12 months, if any.</p>
          </section>

          <section>
            <h2>9. Indemnification</h2>
            <p>You agree to indemnify and hold FyHive harmless from any claims, damages, or expenses arising from your use of our services or violation of these Terms.</p>
          </section>

          <section>
            <h2>10. Governing Law</h2>
            <p>These Terms are governed by the laws of [Your Jurisdiction]. Any disputes will be resolved in the courts of [Your Jurisdiction].</p>
          </section>

          <section>
            <h2>11. Changes to Terms</h2>
            <p>We may update these Terms from time to time. We will notify you of material changes by posting the updated Terms on our platform and updating the "Last updated" date. Your continued use of FyHive after changes constitutes acceptance of the new Terms.</p>
          </section>

          <section>
            <h2>12. Contact Information</h2>
            <p>If you have questions about these Terms, please contact us at:</p>
            <p>Email: legal@fyhive.com</p>
            <p>Address: [Your Business Address]</p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
