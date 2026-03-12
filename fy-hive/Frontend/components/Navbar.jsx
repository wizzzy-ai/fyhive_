import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Home, MessageCircle, Bell, User, Search, Settings } from 'lucide-react';
import { useLanguage } from '../src/LanguageContext.jsx';
import './Navbar.css';

const Navbar = () => {
  const { t } = useLanguage();
  const isTokenValid = (rawToken) => {
    if (!rawToken) return false;
    try {
      const parts = rawToken.split('.');
      if (parts.length !== 3) return true;
      const payload = JSON.parse(atob(parts[1]));
      if (!payload?.exp) return true;
      return Date.now() < payload.exp * 1000;
    } catch {
      return false;
    }
  };
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [isLoggedIn, setIsLoggedIn] = useState(() => isTokenValid(localStorage.getItem('token')));
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const searchRef = useRef(null);
  const getViewerIdFromToken = () => {
    try {
      if (!token) return '';
      const payload = JSON.parse(atob(token.split('.')[1]));
      return (payload?.userId || payload?.id || payload?._id || '').toString();
    } catch {
      return '';
    }
  };
  const viewerId = getViewerIdFromToken();

  useEffect(() => {
    const syncAuth = () => {
      const freshToken = localStorage.getItem('token') || '';
      setToken(freshToken);
      setIsLoggedIn(isTokenValid(freshToken));
    };

    syncAuth();
    window.addEventListener('storage', syncAuth);
    window.addEventListener('focus', syncAuth);

    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('focus', syncAuth);
    };
  }, []);

  const debouncedSearch = useCallback(
    debounce(async (query) => {
      if (!query.trim()) {
        setSearchResults([]);
        setIsDropdownOpen(false);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(`/api/profile/search-users?q=${encodeURIComponent(query)}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const results = await response.json();
          const safeResults = Array.isArray(results)
            ? results.filter((u) => u?.id?.toString() !== viewerId)
            : [];
          setSearchResults(safeResults);
          setIsDropdownOpen(true);
        } else {
          setSearchResults([]);
          setIsDropdownOpen(false);
        }
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
        setIsDropdownOpen(false);
      } finally {
        setLoading(false);
      }
    }, 300),
    [token]
  );

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    debouncedSearch(query);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    debouncedSearch(searchQuery);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!token) return;

    let isMounted = true;

    const fetchUnreadNotifications = async () => {
      try {
        const response = await fetch('/api/notifications', {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!isMounted || !Array.isArray(data)) return;
        const unread = data.filter((item) => !item.read).length;
        setUnreadNotifications(unread);
      } catch (error) {
        console.error('Unread notifications fetch error:', error);
      }
    };

    const fetchUnreadMessages = async () => {
      try {
        const response = await fetch('/api/messages/conversations', {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!isMounted || !Array.isArray(data)) return;
        const totalUnread = data.reduce((sum, conv) => sum + (Number(conv?.unreadCount) || 0), 0);
        setUnreadMessages(totalUnread);
      } catch (error) {
        console.error('Unread messages fetch error:', error);
      }
    };

    fetchUnreadNotifications();
    fetchUnreadMessages();
    const intervalId = setInterval(() => {
      fetchUnreadNotifications();
      fetchUnreadMessages();
    }, 30000);
    const handleUnreadRefresh = () => {
      fetchUnreadMessages();
    };
    window.addEventListener('fyhive:messages-unread-updated', handleUnreadRefresh);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      window.removeEventListener('fyhive:messages-unread-updated', handleUnreadRefresh);
    };
  }, [token]);

  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  if (isLoggedIn && token) {
    return (
      <nav className="navbar">
        <div className="navbar-container">
          <div className="navbar-logo">
            <Link to="/" className="logo-link">
              <img src="../pictures/fyhive main logo.jpeg" alt="FyHive Logo" className="logo-image" />
            </Link>
          </div>

          <div className="navbar-search" ref={searchRef}>
            <form className="search-container" onSubmit={handleSearchSubmit}>
              <Search className="search-icon" size={18} />
              <input
                type="text"
                placeholder={t('common.search')}
                className="search-input"
                value={searchQuery}
                onChange={handleSearchChange}
                id="search-bar"
              />
              <button
                type="submit"
                className={`search-submit-btn ${loading ? 'is-loading' : ''}`}
                disabled={loading || !searchQuery.trim()}
                aria-busy={loading}
              >
                <div className="search-submit-btn-inner">
                  <div className="search-btn-spinner" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="spinner-track" />
                      <path
                        fill="currentColor"
                        className="spinner-head"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  </div>
                  <div className="search-btn-label">Search</div>
                </div>
              </button>
              {isDropdownOpen && (
                <div className="search-dropdown">
                  {searchResults.length === 0 && !loading && (
                    <div className="search-empty-state">User not found</div>
                  )}
                  {searchResults.map((user) => {
                    const displayName = user.fullName || user.name || user.displayName || user.username || 'Unknown user';
                    const handle = user.username
                      ? `@${user.username}`
                      : user.email
                        ? `@${user.email.split('@')[0]}`
                        : `@user${user.id}`;

                    return (
                      <Link
                        key={user.id}
                        to={`/profile/${user.id}`}
                        className="search-result-item search-user-link"
                        onClick={() => setIsDropdownOpen(false)}
                      >
                        <img
                          src={user.profilePicture || '/default-avatar.png'}
                          alt={displayName}
                          className="search-user-avatar"
                        />
                        <div className="search-user-text">
                          <div className="search-user-name-row">
                            <span className="search-user-name">{displayName}</span>
                            {user.verified && <span className="verified-badge" aria-label="Verified user">V</span>}
                          </div>
                          <div className="search-user-handle">{handle}</div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </form>
          </div>

          <div className="navbar-icons">
            <Link to="/feed" className="icon-link" title={t('nav.feed')}>
              <Home size={24} />
            </Link>
            <Link to="/messages" className="icon-link" title={t('nav.messages')}>
              <MessageCircle size={24} />
              {unreadMessages > 0 && (
                <span className="icon-badge-count">
                  {unreadMessages > 99 ? '99+' : unreadMessages}
                </span>
              )}
            </Link>
            <Link to="/notifications" className="icon-link" title={t('nav.notifications')}>
              <Bell size={24} />
              {unreadNotifications > 0 && (
                <span className="icon-badge-count">
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              )}
            </Link>
            <Link to="/profile" className="icon-link" title={t('nav.profile')}>
              <User size={24} />
            </Link>
            <Link to="/settings" className="icon-link" title={t('nav.settings')}>
              <Settings size={24} />
            </Link>
          </div>
        </div>
      </nav>
    );
  }

  return null;
};

export default Navbar;

