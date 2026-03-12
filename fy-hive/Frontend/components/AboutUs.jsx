import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import './AboutUs.css';

const AboutUs = () => {
  return (
    <div className="about-page">
      <Navbar />
      <div className="about-us-container">
        <header className="about-hero">
          <h1>About Us</h1>
          <Link to="/" className="about-back-btn">Back to Welcome to FyHive</Link>
        </header>

        <section className="about-block center">
          <h2>Mission and Values</h2>
          <p>
            Our mission is to build an exceptional social hive with a focus on availability,
            reliability, and community support for everyone.
          </p>
          <div className="mini-stats">
            <div>
              <h3>85+</h3>
              <p>Community Specialists</p>
            </div>
            <div>
              <h3>25+</h3>
              <p>Years of Collective Experience</p>
            </div>
          </div>
        </section>

        <section className="about-block vision">
          <h2>Our Vision</h2>
          <p>
            Community anytime, anywhere. We aim to make meaningful connection and collaboration
            accessible to every creator and every hive.
          </p>
        </section>

        <section className="about-block center">
          <h2>Our Hive Specialties</h2>
          <div className="card-grid four">
            <article className="honey-card"><h3>Creator Circles</h3></article>
            <article className="honey-card"><h3>Real-Time Messaging</h3></article>
            <article className="honey-card"><h3>Community Discovery</h3></article>
            <article className="honey-card"><h3>Safe Social Spaces</h3></article>
          </div>
        </section>

        <section className="about-block soft">
          <h2>State-of-the-Art Technology</h2>
          <div className="card-grid two">
            <article className="plain-card">
              <h3>Smart Feed Ranking</h3>
              <p>We surface high-quality posts faster using behavior-aware ranking.</p>
            </article>
            <article className="plain-card">
              <h3>Live Hive Chat</h3>
              <p>Chat with your hives instantly with low-latency messaging.</p>
            </article>
            <article className="plain-card">
              <h3>Content Safety Layer</h3>
              <p>Automated and manual moderation to keep your community protected.</p>
            </article>
            <article className="plain-card">
              <h3>Secure Profiles</h3>
              <p>Modern account security and flexible privacy controls for every user.</p>
            </article>
          </div>
        </section>

        <section className="about-block center">
          <h2>Committed to Your Growth and Happiness</h2>
          <div className="card-grid four">
            <article className="honey-card"><h3>Start a Hive</h3></article>
            <article className="honey-card"><h3>Informed Support</h3></article>
            <article className="honey-card"><h3>Healthy Community</h3></article>
            <article className="honey-card"><h3>Get Guidance</h3></article>
          </div>
        </section>

        <section className="about-block vision">
          <h2>Community Testimonials</h2>
          <div className="card-grid three">
            <article className="quote-card">
              <p>"FyHive made it easy to build my tribe and keep everyone engaged."</p>
              <h3>- Creator A</h3>
            </article>
            <article className="quote-card">
              <p>"The hive model feels natural. Discoverability and chat are excellent."</p>
              <h3>- Creator B</h3>
            </article>
            <article className="quote-card">
              <p>"The platform is clean, supportive, and seriously fun to use daily."</p>
              <h3>- Creator C</h3>
            </article>
          </div>
        </section>

        <section className="about-block center">
          <h2>Get Answers to Your Most Asked Questions</h2>
          <div className="faq-list">
            <article className="faq-item">
              <h3>How do I create a hive?</h3>
              <p>Go to Communities, choose Create, and configure your hive settings in minutes.</p>
            </article>
            <article className="faq-item">
              <h3>How do I grow my audience?</h3>
              <p>Post consistently, engage in related hives, and use clear topic tags.</p>
            </article>
            <article className="faq-item">
              <h3>Is my data protected?</h3>
              <p>Yes. We use secure authentication and privacy controls to protect your account.</p>
            </article>
          </div>
        </section>

        <footer className="about-footer">
          <p>&copy; Copyright FyHive. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

export default AboutUs;
