import React from 'react';
import { Link } from 'react-router-dom';
import { GiBee, GiHoneycomb } from 'react-icons/gi';
import Navbar from './Navbar.jsx';
import './NotFound.css';

const NotFound = () => {
  return (
    <div className="notfound-page">
      <Navbar />
      <div className="notfound-bg-grid" />
      <div className="notfound-shell">
        <div className="notfound-art">
          <div className="notfound-art-card">
            <GiHoneycomb className="honeycomb-mark" />
            <div className="oops-badge">Oups!</div>
            <h1 className="error-code">404</h1>
            <p className="error-title">This hive page is missing.</p>
            <p className="error-copy">
              The page may have moved, been deleted, or never existed.
              Let&apos;s get you back to the main hive.
            </p>
            <Link to="/" className="notfound-home-btn">
              <GiBee size={18} />
              Back To Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
