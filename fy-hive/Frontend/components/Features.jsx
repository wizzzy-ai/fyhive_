import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import './Features.css';

const Features = () => {
  return (
    <div className="features-page">
      <Navbar />
      <div className="features-wrap">
        <header className="features-hero">
          <h1>Features</h1>
          <Link to="/" className="features-back-btn">Back to Welcome to FyHive</Link>
        </header>

        <section className="features-block center">
          <h2>Core Hive Features</h2>
          <p>Everything you need to connect, create, discover, and grow in one honey-powered platform.</p>
          <div className="features-mini-stats">
            <div><h3>50K+</h3><p>Active Users</p></div>
            <div><h3>1M+</h3><p>Posts Shared</p></div>
            <div><h3>500+</h3><p>Active Hives</p></div>
          </div>
        </section>

        <section className="features-block">
          <h2>Main Experiences</h2>
          <div className="features-grid four">
            <article className="feature-card"><h3>Instant Messaging</h3><p>Real-time conversations with smooth delivery and threaded replies.</p></article>
            <article className="feature-card"><h3>Video Posts</h3><p>Share short and long-form video content with rich engagement.</p></article>
            <article className="feature-card"><h3>Communities</h3><p>Join topic-focused hives and build meaningful network effects.</p></article>
            <article className="feature-card"><h3>Trending Topics</h3><p>See what is buzzing now with dynamic trend surfacing.</p></article>
          </div>
        </section>

        <section className="features-block soft">
          <h2>Advanced Capabilities</h2>
          <div className="features-grid two">
            <article className="plain-card"><h3>Cross-Platform Sync</h3><p>Continue your activity seamlessly across desktop and mobile.</p></article>
            <article className="plain-card"><h3>Smart Discovery</h3><p>Personalized content and people suggestions based on your interests.</p></article>
            <article className="plain-card"><h3>Privacy Controls</h3><p>Granular controls for visibility, interactions, and profile access.</p></article>
            <article className="plain-card"><h3>Performance Insights</h3><p>Track post and audience performance with easy analytics panels.</p></article>
          </div>
        </section>

        <section className="features-block accent">
          <h2>Coming Soon</h2>
          <div className="features-grid three">
            <article className="quote-card"><h3>Gaming Integration</h3><p>Share gameplay highlights and organize game hives.</p></article>
            <article className="quote-card"><h3>Hive Marketplace</h3><p>Offer and discover digital products and creator services.</p></article>
            <article className="quote-card"><h3>Music Sharing</h3><p>Publish tracks, collaborate, and grow your listener hive.</p></article>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Features;
