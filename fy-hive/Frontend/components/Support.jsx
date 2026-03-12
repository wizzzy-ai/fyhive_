import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import './Support.css';

const Support = () => {
  return (
    <div className="support-page">
      <Navbar />
      <div className="support-wrap">
        <header className="support-hero">
          <h1>Support</h1>
          <Link to="/" className="support-back-btn">Back to Welcome to FyHive</Link>
        </header>

        <section className="support-block center">
          <h2>How Can We Help?</h2>
          <p>Find answers fast, contact the support team, and learn how to make the most of FyHive.</p>
          <div className="support-mini-stats">
            <div><h3>24/7</h3><p>Help Center Access</p></div>
            <div><h3>48h</h3><p>Typical Email Response</p></div>
            <div><h3>99%</h3><p>Resolved Tickets</p></div>
          </div>
        </section>

        <section className="support-block">
          <h2>Top FAQs</h2>
          <div className="support-grid two">
            <article className="plain-card"><h3>How do I create an account?</h3><p>Tap Register, fill your details, and verify your email to get started.</p></article>
            <article className="plain-card"><h3>How do I join a community?</h3><p>Visit Communities, open a hive, then click Join to become a member.</p></article>
            <article className="plain-card"><h3>Can I change my username?</h3><p>Yes. Open Settings, then update your profile handle.</p></article>
            <article className="plain-card"><h3>How do I report content?</h3><p>Use the options menu on any post/comment and choose Report.</p></article>
          </div>
        </section>

        <section className="support-block soft">
          <h2>Contact Support</h2>
          <div className="support-grid three">
            <article className="support-card"><h3>Email Support</h3><p>support@fyhive.com</p></article>
            <article className="support-card"><h3>Live Chat</h3><p>Available 9 AM - 6 PM EST</p></article>
            <article className="support-card"><h3>Help Center</h3><p>Guides and resources available 24/7</p></article>
          </div>
        </section>

        <section className="support-block accent">
          <h2>Helpful Guides</h2>
          <div className="support-grid four">
            <article className="quote-card"><h3>Getting Started</h3><p>Learn the essentials quickly.</p></article>
            <article className="quote-card"><h3>Messaging Guide</h3><p>Master direct and hive chats.</p></article>
            <article className="quote-card"><h3>Privacy and Safety</h3><p>Protect your account and activity.</p></article>
            <article className="quote-card"><h3>Creator Best Practices</h3><p>Create content that performs better.</p></article>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Support;
