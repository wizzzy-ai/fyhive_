import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import './Communities.css';

const Communities = () => {
  return (
    <div className="communities-page">
      <Navbar />
      <div className="communities-wrap">
        <header className="communities-hero">
          <h1>Communities</h1>
          <Link to="/" className="communities-back-btn">Back to Welcome to FyHive</Link>
        </header>

        <section className="communities-block center">
          <h2>Find Your Hive</h2>
          <p>Explore focused communities, exchange ideas, and grow with people who share your interests.</p>
          <div className="community-mini-stats">
            <div><h3>500+</h3><p>Live Hives</p></div>
            <div><h3>18K+</h3><p>Largest Hive Size</p></div>
            <div><h3>24/7</h3><p>Always Active</p></div>
          </div>
        </section>

        <section className="communities-block">
          <h2>Trending Hives</h2>
          <div className="community-grid four">
            <article className="community-card"><h3>Tech Innovators</h3><p>Discuss AI, web engineering, product design, and emerging tools.</p></article>
            <article className="community-card"><h3>Creative Arts</h3><p>Show your work, exchange feedback, and collaborate with other artists.</p></article>
            <article className="community-card"><h3>Gaming Hub</h3><p>Meet players, share highlights, and form teams for your favorite titles.</p></article>
            <article className="community-card"><h3>Music Makers</h3><p>Post tracks, trade production tips, and find creative collaborators.</p></article>
          </div>
        </section>

        <section className="communities-block soft">
          <h2>Create Your Own Community</h2>
          <div className="community-grid three">
            <article className="plain-card"><h3>Easy Setup</h3><p>Launch your hive in minutes with customizable settings and branding.</p></article>
            <article className="plain-card"><h3>Moderation Tools</h3><p>Maintain healthy discussions with reporting, rules, and admin controls.</p></article>
            <article className="plain-card"><h3>Growth Support</h3><p>Reach new members through discovery and relevance ranking.</p></article>
          </div>
        </section>

        <section className="communities-block accent">
          <h2>Community Guidelines</h2>
          <div className="community-grid two">
            <article className="quote-card"><h3>Respect</h3><p>Treat every member with dignity and avoid harmful behavior.</p></article>
            <article className="quote-card"><h3>Authenticity</h3><p>Share real ideas and meaningful contributions to each hive.</p></article>
            <article className="quote-card"><h3>Collaboration</h3><p>Support each other and build value as a community.</p></article>
            <article className="quote-card"><h3>Quality Content</h3><p>Post relevant, useful content that helps your hive thrive.</p></article>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Communities;
