import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { GiBee } from 'react-icons/gi';
import './RouteLoader.css';

const MIN_VISIBLE_MS = 550;

const RouteLoader = () => {
  const location = useLocation();
  const [visible, setVisible] = useState(true);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      firstRenderRef.current = false;
    }, firstRenderRef.current ? MIN_VISIBLE_MS + 150 : MIN_VISIBLE_MS);

    return () => clearTimeout(timer);
  }, [location.pathname, location.search, location.hash]);

  if (!visible) return null;

  return (
    <div className="route-loader-overlay" aria-live="polite" role="status">
      <div className="route-loader-inner">
        <GiBee className="route-loader-bee" />
        <div className="route-loader-text">Loading...</div>
      </div>
    </div>
  );
};

export default RouteLoader;
