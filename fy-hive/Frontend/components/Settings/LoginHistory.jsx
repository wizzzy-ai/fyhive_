import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, History, MapPin, Monitor, Clock, Trash2 } from 'lucide-react';
import './LoginHistory.css';

const LoginHistory = ({ onClose }) => {
  const navigate = useNavigate();
  const [loginHistory, setLoginHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  // Function to check if JWT token is expired
  const isTokenExpired = (token) => {
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Date.now() / 1000;
      return payload.exp < currentTime;
    } catch {
      return true; // If decoding fails, consider expired
    }
  };

  useEffect(() => {
    fetchLoginHistory();
  }, []);

  const fetchLoginHistory = async () => {
    try {
      const token = localStorage.getItem('token');

      // Check if token exists and is not expired
      if (!token || isTokenExpired(token)) {
        localStorage.removeItem('token');
        localStorage.removeItem('rememberedEmail');
        navigate('/login');
        return;
      }

      const response = await fetch('http://localhost:5000/api/login-history', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        try {
          const history = await response.json();
          setLoginHistory(history);
        } catch (error) {
          console.error('Error parsing login history JSON:', error);
          alert('Failed to parse login history data. Please try again.');
        }
      } else if (response.status === 401) {
        // Token is invalid or expired, redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('rememberedEmail');
        navigate('/login');
      } else {
        alert('Failed to fetch login history');
      }
    } catch (error) {
      console.error('Error fetching login history:', error);
      alert('Error fetching login history');
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to clear your entire login history? This action cannot be undone.'
    );

    if (!confirmed) return;

    setClearing(true);
    try {
      const token = localStorage.getItem('token');

      // Check if token exists and is not expired
      if (!token || isTokenExpired(token)) {
        localStorage.removeItem('token');
        localStorage.removeItem('rememberedEmail');
        navigate('/login');
        return;
      }

      const response = await fetch('http://localhost:5000/api/login-history', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setLoginHistory([]);
        alert('Login history cleared successfully.');
      } else if (response.status === 401) {
        // Token is invalid or expired, redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('rememberedEmail');
        navigate('/login');
      } else {
        alert('Failed to clear login history');
      }
    } catch (error) {
      console.error('Error clearing login history:', error);
      alert('Error clearing login history');
    } finally {
      setClearing(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getDeviceInfo = (userAgent) => {
    if (!userAgent || userAgent === 'Unknown') return 'Unknown Device';

    const ua = userAgent.toLowerCase();

    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      return 'Mobile Device';
    } else if (ua.includes('tablet') || ua.includes('ipad')) {
      return 'Tablet';
    } else {
      return 'Desktop Computer';
    }
  };

  const getBrowserInfo = (userAgent) => {
    if (!userAgent || userAgent === 'Unknown') return 'Unknown Browser';

    const ua = userAgent.toLowerCase();

    if (ua.includes('chrome') && !ua.includes('edg')) {
      return 'Chrome';
    } else if (ua.includes('firefox')) {
      return 'Firefox';
    } else if (ua.includes('safari') && !ua.includes('chrome')) {
      return 'Safari';
    } else if (ua.includes('edg')) {
      return 'Edge';
    } else if (ua.includes('opera')) {
      return 'Opera';
    } else {
      return 'Unknown Browser';
    }
  };

  if (loading) {
    return (
      <div className="login-history-overlay">
        <div className="login-history-modal">
          <div className="loading">Loading login history...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-history-overlay">
      <div className="login-history-modal">
        <div className="login-history-header">
          <h2><History size={24} strokeWidth={2} /> Login History</h2>
          <div className="header-actions">
            {loginHistory.length > 0 && (
              <button
                className="clear-history-btn"
                onClick={handleClearHistory}
                disabled={clearing}
              >
                <Trash2 size={16} />
                {clearing ? 'Clearing...' : 'Clear History'}
              </button>
            )}
            <button className="close-btn" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="login-history-content">
          {loginHistory.length === 0 ? (
            <div className="empty-state">
              <History size={48} strokeWidth={2} />
              <h3>No login history</h3>
              <p>Your login activity will appear here.</p>
            </div>
          ) : (
            <div className="login-history-list">
              {loginHistory.map((entry, index) => (
                <div key={index} className="login-entry">
                  <div className="entry-icon">
                    <Monitor size={20} />
                  </div>
                  <div className="entry-details">
                    <div className="entry-primary">
                      <span className="device-info">
                        {getDeviceInfo(entry.userAgent)} • {getBrowserInfo(entry.userAgent)}
                      </span>
                      <span className="login-time">
                        <Clock size={14} />
                        {formatDate(entry.loginAt)}
                      </span>
                    </div>
                    <div className="entry-secondary">
                      <span className="ip-address">IP: {entry.ip}</span>
                      <span className="location">
                        <MapPin size={14} />
                        {entry.location}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginHistory;
