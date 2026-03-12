import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../src/LanguageContext.jsx';
import './Home.css';

const Home = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const testimonials = [
    {
      quote: 'FyHive helped me find niche creator communities in days. It feels like the right bees always find your hive.',
      name: 'Sarah M.',
      role: 'Startup Founder',
      avatar: 'https://images.unsplash.com/photo-1665686307516-1915b9616526?auto=format&fit=crop&w=120&q=80',
    },
    {
      quote: 'The hive structure keeps discussions focused and friendly. We launched our campaign and got real engagement fast.',
      name: 'Daniel S.',
      role: 'Business Owner',
      avatar: 'https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?auto=format&fit=crop&w=120&q=80',
    },
    {
      quote: 'From onboarding to daily posting, everything feels smooth. The honey-themed UI is beautiful and memorable.',
      name: 'Laura P.',
      role: 'Marketing Manager',
      avatar: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=120&q=80',
    },
    {
      quote: 'I migrated my audience to FyHive and retention improved almost immediately. Community tools are excellent.',
      name: 'James L.',
      role: 'Frontend Engineer',
      avatar: 'https://images.unsplash.com/photo-1473830394358-91588751b241?auto=format&fit=crop&w=120&q=80',
    },
    {
      quote: 'FyHive gives our product updates a real home. Posts, comments, and feedback now flow like one connected swarm.',
      name: 'Lisa T.',
      role: 'Tech Founder',
      avatar: 'https://images.unsplash.com/photo-1665686308827-eb62e4f6604d?auto=format&fit=crop&w=120&q=80',
    },
    {
      quote: 'The design language feels premium and playful. It is a social platform that actually has personality.',
      name: 'Kevin H.',
      role: 'Digital Marketer',
      avatar: 'https://images.unsplash.com/photo-1480455624313-e29b44bbfde1?auto=format&fit=crop&w=120&q=80',
    },
    {
      quote: 'We used to chase conversations across apps. FyHive pulled everything into one clean, honeycomb-style workflow.',
      name: 'Ethan F.',
      role: 'Lead Developer',
      avatar: 'https://images.unsplash.com/photo-1442328166075-47fe7153c128?auto=format&fit=crop&w=120&q=80',
    },
  ];
  const testimonialTopRow = [...testimonials, ...testimonials];
  const testimonialBottomRow = [...testimonials.slice().reverse(), ...testimonials.slice().reverse()];

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/newsletter/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: data.message });
        setEmail('');
      } else {
        setMessage({ type: 'error', text: data.error });
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to subscribe. Please try again.' });
    }
  };

  return (
    <div className="landing-page">
      <section className="hive-showcase">
        <div className="hive-bg-layer"></div>

        <header className="hive-showcase-nav">
          <div className="hive-brand">
            <img src="../pictures/fyhive logo.jpeg" alt="FyHive Logo" />
            <span>FYHIVE</span>
          </div>
          <ul className="hive-menu">
            <li><Link to="/about-us">About</Link></li>
            <li><Link to="/features">Services</Link></li>
            <li><Link to="/communities">Hives</Link></li>
            <li><Link to="/support">How To</Link></li>
          </ul>
          <div className="hive-top-actions">
            <Link to="/login" className="hive-outline-btn">Login</Link>
            <Link to="/register" className="hive-fill-btn">Join Hive</Link>
          </div>
        </header>

        <section className="hive-hero">
          <div className="hive-hero-copy">
            <span className="hive-kicker">HONEYCOMB NETWORK</span>
            <h1>
              <span>CONNECT</span> OR BE
              <br />
              LEFT OUTSIDE <span>THE HIVE</span>
            </h1>
            <p>
              Step into a living social hive where creators, communities, and
              conversations flow like honey. Build your world, share your buzz,
              and grow your colony.
            </p>
            <div className="hive-hero-actions">
              <Link to="/register" className="hive-fill-btn">Build Your World</Link>
              <Link to="/features" className="hive-outline-btn">Learn More</Link>
            </div>

            <div className="hive-stat-row">
              <div>
                <strong>50K+</strong>
                <span>Active Bees</span>
              </div>
              <div>
                <strong>1M+</strong>
                <span>Posts Shared</span>
              </div>
              <div>
                <strong>500+</strong>
                <span>Hives</span>
              </div>
            </div>
          </div>

          <div className="hive-hero-visual">
            <div className="hive-hero-image-wrap">
              <img src="../pictures/fyhive mascot.jpeg" alt="FyHive mascot" />
              <div className="hive-image-badge">Coming 2026</div>
            </div>
          </div>
        </section>

        <section className="hive-feature-grid">
          <article>
            <span>01</span>
            <h3>Buzz Feed Engine</h3>
            <p>Discover trending stories, clips, and voices from every corner of the hive in real time.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Live Hive Chats</h3>
            <p>Jump into fast, focused conversations with your groups and followers without losing context.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Creator Colonies</h3>
            <p>Launch your own hive, grow your audience, and keep your community connected in one place.</p>
          </article>
        </section>

        <section className="hive-contact-strip">
          <article>
            <h3>Pay Us a Visit</h3>
            <p>Union St, Seattle, WA 98101, United States</p>
          </article>
          <article>
            <h3>Give Us a Call</h3>
            <p>(110) 1111-1010</p>
          </article>
          <article>
            <h3>Follow The Buzz</h3>
            <p>Instagram, LinkedIn, X, TikTok</p>
          </article>
        </section>

        <section className="hive-testimonials" aria-label="Client testimonials">
          <div className="hive-testimonials-heading">
            <p>Words That Matter</p>
            <h3>See Why Clients Keep Coming Back</h3>
          </div>

          <div className="hive-testimonials-track-mask">
            <div className="hive-testimonials-track hive-testimonials-track-reverse">
              {testimonialTopRow.map((item, index) => (
                <article className="hive-testimonial-card" key={`top-${item.name}-${index}`}>
                  <p>{item.quote}</p>
                  <footer>
                    <div className="hive-testimonial-author">
                      <img src={item.avatar} alt={`${item.name} avatar`} loading="lazy" />
                      <div>
                        <h5>{item.name}</h5>
                        <span>{item.role}</span>
                      </div>
                    </div>
                    <span className="hive-buzz-badge">Bee Approved</span>
                  </footer>
                </article>
              ))}
            </div>
          </div>

          <div className="hive-testimonials-track-mask">
            <div className="hive-testimonials-track">
              {testimonialBottomRow.map((item, index) => (
                <article className="hive-testimonial-card" key={`bottom-${item.name}-${index}`}>
                  <p>{item.quote}</p>
                  <footer>
                    <div className="hive-testimonial-author">
                      <img src={item.avatar} alt={`${item.name} avatar`} loading="lazy" />
                      <div>
                        <h5>{item.name}</h5>
                        <span>{item.role}</span>
                      </div>
                    </div>
                    <span className="hive-buzz-badge">Hive Favorite</span>
                  </footer>
                </article>
              ))}
            </div>
          </div>
        </section>
      </section>

      {/* Footer */}
      <footer className="footer hive-footer">
        <div className="hive-footer-inner">
          <div className="hive-footer-grid">
            <div className="hive-newsletter">
              <h3>Stay in the swarm with our quarterly hive letter, "You&apos;ve got pollen."</h3>
              <form className="hive-newsletter-form" onSubmit={handleSubmit}>
                <input
                  type="email"
                  className="hive-newsletter-input"
                  placeholder={t('home.emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <button type="submit" className="hive-subscribe-btn">
                  {t('home.subscribe')}
                  <svg xmlns="http://www.w3.org/2000/svg" className="hive-arrow-icon" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L12.586 11H5a1 1 0 110-2h7.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </form>
              {message && (
                <div className={`newsletter-message ${message.type}`}>
                  {message.text}
                </div>
              )}
            </div>
            <div className="hive-links-wrap">
              <div className="hive-link-column">
                <h4>Get in Touch</h4>
                <ul>
                  <li><Link to="/support">Start a Project</Link></li>
                  <li><Link to="/register">Join the Team</Link></li>
                  <li><Link to="/about-us">Press and Media</Link></li>
                  <li><Link to="/support">Drop Us a Note</Link></li>
                </ul>
              </div>
              <div className="hive-link-column">
                <h4>{t('footer.quickLinks')}</h4>
                <ul>
                  <li><Link to="/">Home</Link></li>
                  <li><Link to="/features">{t('footer.features')}</Link></li>
                  <li><Link to="/communities">{t('footer.communities')}</Link></li>
                  <li><Link to="/about-us">{t('footer.aboutUs')}</Link></li>
                  <li><Link to="/support">{t('footer.support')}</Link></li>
                </ul>
              </div>
              <div className="hive-link-column">
                <h4>{t('footer.followUs')}</h4>
                <ul className="hive-social-list">
                  <li>
                    <a href="#" aria-label="Instagram" className="hive-social-link">
                      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <rect x="2.5" y="2.5" width="19" height="19" rx="5" stroke="currentColor" strokeWidth="2" />
                        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                        <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" />
                      </svg>
                      <span>Instagram</span>
                    </a>
                  </li>
                  <li>
                    <a href="#" aria-label="LinkedIn" className="hive-social-link">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M6.94 8.5a1.56 1.56 0 1 1 0-3.12 1.56 1.56 0 0 1 0 3.12ZM5.5 10h2.9v8.5H5.5V10Zm4.7 0h2.78v1.16h.04c.39-.73 1.33-1.5 2.74-1.5 2.94 0 3.48 1.93 3.48 4.44v4.4h-2.9v-3.9c0-.93-.02-2.13-1.3-2.13-1.3 0-1.5 1.02-1.5 2.06v3.97h-2.9V10Z" />
                      </svg>
                      <span>LinkedIn</span>
                    </a>
                  </li>
                  <li>
                    <a href="#" aria-label="X" className="hive-social-link">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M18.24 3H21l-6.54 7.47L22.2 21h-6.07l-4.75-6.2L5.95 21H3.2l7-8-7.4-10h6.2l4.3 5.66L18.24 3Zm-1.06 16.17h1.68L8.08 4.75H6.3l10.88 14.42Z" />
                      </svg>
                      <span>X</span>
                    </a>
                  </li>
                  <li>
                    <a href="#" aria-label="TikTok" className="hive-social-link">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M14.5 3.5h2.2c.22 1.8 1.25 3.05 3.03 3.33v2.18c-1.32-.04-2.55-.45-3.53-1.2v6.42c0 3.18-2.6 5.77-5.8 5.77a5.79 5.79 0 0 1-5.8-5.77 5.79 5.79 0 0 1 5.8-5.77c.33 0 .66.03.97.08v2.32a3.5 3.5 0 0 0-.97-.14 3.5 3.5 0 0 0-3.51 3.5 3.5 3.5 0 0 0 3.5 3.5 3.5 3.5 0 0 0 3.52-3.5V3.5Z" />
                      </svg>
                      <span>TikTok</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="hive-footer-bottom">
            <div className="hive-footer-legal">
              <Link to="/">Sitemap</Link>
              <Link to="/privacy-policy">{t('footer.privacyPolicy')}</Link>
            </div>
            <p>&copy; {new Date().getFullYear()} FyHive. {t('footer.copyright')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
