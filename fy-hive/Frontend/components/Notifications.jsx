import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, UserPlus, Bell, Check, X, Bookmark, Settings } from 'lucide-react';
import Navbar from './Navbar.jsx';
import ConfirmDangerDialog from './ConfirmDangerDialog.jsx';
import { useToast } from './ToastSystem.jsx';
import './Notifications.css';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const toast = useToast();
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await fetch('/api/notifications', {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          setNotifications(Array.isArray(data) ? data : []);
        } else {
          console.error('Failed to fetch notifications');
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchNotifications();
    else setLoading(false);
  }, [token]);

  const markAsRead = async (id) => {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setNotifications((prev) => prev.map((notif) => (notif.id === id ? { ...notif, read: true } : notif)));
        toast.success('Notification marked as read.', 'Updated');
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      toast.error('Could not mark notification as read.');
    }
  };

  const deleteNotification = async (id) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setNotifications((prev) => prev.filter((notif) => notif.id !== id));
        toast.warning('Notification deleted.', 'Deleted');
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast.error('Could not delete notification.');
    }
  };

  const respondToMessageRequest = async (notificationId, action) => {
    try {
      const response = await fetch(`/api/messages/requests/${notificationId}/${action}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Failed to process request');
      }
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === notificationId
            ? { ...notif, read: true, actionStatus: action === 'accept' ? 'accepted' : 'declined' }
            : notif
        )
      );
      toast.success(
        action === 'accept' ? 'Message request accepted.' : 'Message request declined.',
        action === 'accept' ? 'Request accepted' : 'Request declined'
      );
    } catch (error) {
      console.error('Message request action error:', error);
      toast.error('Could not process message request.');
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'like':
      case 'story_like':
        return <Heart size={20} color="#f5a524" />;
      case 'comment':
      case 'story_reshare':
      case 'message_request':
      case 'message_request_accepted':
      case 'message_request_declined':
        return <MessageCircle size={20} color="#f5a524" />;
      case 'follow':
        return <UserPlus size={20} color="#f5a524" />;
      default:
        return <Bell size={20} color="#f5a524" />;
    }
  };

  const formatAgo = (timestamp) => {
    const date = new Date(timestamp);
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    const hours = Math.floor(diffMs / 3600000);
    const days = Math.floor(diffMs / 86400000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    if (activeFilter === 'comments') {
      return notifications.filter(
        (n) => n.type === 'comment' || String(n.message || '').toLowerCase().includes('comment')
      );
    }
    return notifications.filter(
      (n) =>
        n.type === 'like' ||
        n.type === 'follow' ||
        n.type === 'buzz_milestone' ||
        String(n.message || '').toLowerCase().includes('post')
    );
  }, [activeFilter, notifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="notifications-page">
      <Navbar />
      <div className="notifications-shell">
        <div className="notifications-topbar">
          <h2>Notifications</h2>
          <Link to="/settings" className="notifications-settings-link">
            <Settings size={16} />
            Settings
          </Link>
        </div>

        <div className="notifications-layout">
          <aside className="notifications-filters">
            <button
              className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFilter('all')}
            >
              All
              <span>{notifications.length}</span>
            </button>
            <button
              className={`filter-btn ${activeFilter === 'comments' ? 'active' : ''}`}
              onClick={() => setActiveFilter('comments')}
            >
              Comments
              <span>
                {
                  notifications.filter(
                    (n) => n.type === 'comment' || String(n.message || '').toLowerCase().includes('comment')
                  ).length
                }
              </span>
            </button>
            <button
              className={`filter-btn ${activeFilter === 'posts' ? 'active' : ''}`}
              onClick={() => setActiveFilter('posts')}
            >
              Posts
              <span>
                {
                  notifications.filter(
                    (n) =>
                      n.type === 'like' ||
                      n.type === 'follow' ||
                      n.type === 'buzz_milestone' ||
                      String(n.message || '').toLowerCase().includes('post')
                  ).length
                }
              </span>
            </button>
            <div className="filters-unread-chip">Unread: {unreadCount}</div>
          </aside>

          <section className="notifications-feed">
            {loading ? (
              <div className="loading">Loading notifications...</div>
            ) : filteredNotifications.length === 0 ? (
              <div className="no-notifications">
                <Bell size={44} color="#f5a524" />
                <h2>No notifications here</h2>
                <p>New activity will appear in this section.</p>
              </div>
            ) : (
              <div className="notifications-list">
                {filteredNotifications.map((notification) => (
                  <article key={notification.id} className={`notification-card ${notification.read ? 'read' : 'unread'}`}>
                    <div className="notification-row">
                      <Link to={`/profile/${notification.user.id}`} className="notification-user-link">
                        <img
                          className="notification-avatar"
                          src={notification.user.avatar}
                          alt={notification.user.username}
                        />
                      </Link>
                      <div className="notification-main">
                        <div className="notification-title-row">
                          <h4>{notification.user.username}</h4>
                          <span className="notification-inline-text">{notification.message}</span>
                        </div>
                        <p className="notification-time">{formatAgo(notification.timestamp)}</p>
                      </div>
                      <div className="notification-type-icon">{getIcon(notification.type)}</div>
                    </div>

                    <div className="notification-preview">
                      <div className="preview-content">
                        <h5>Activity update</h5>
                        <p>{notification.message}</p>
                      </div>
                      <div className="preview-actions">
                        <button className="preview-btn"><Heart size={16} />Like</button>
                        <button className="preview-btn"><Bookmark size={16} />Save</button>
                        <button className="preview-btn"><Bell size={16} />Subscribe</button>
                      </div>
                    </div>

                    <div className="notification-actions">
                      {notification.type === 'message_request' && notification.actionStatus === 'pending' && (
                        <>
                          <button className="mark-read-btn" onClick={() => respondToMessageRequest(notification.id, 'accept')}>
                            Accept
                          </button>
                          <button className="delete-btn" onClick={() => respondToMessageRequest(notification.id, 'decline')}>
                            Decline
                          </button>
                        </>
                      )}
                      {!notification.read && (
                        <button className="mark-read-btn" onClick={() => markAsRead(notification.id)} title="Mark as read">
                          <Check size={16} />
                        </button>
                      )}
                      <button className="delete-btn" onClick={() => setPendingDeleteId(notification.id)} title="Delete">
                        <X size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
      <ConfirmDangerDialog
        open={!!pendingDeleteId}
        onClose={() => setPendingDeleteId(null)}
        onConfirm={async () => {
          if (!pendingDeleteId) return;
          await deleteNotification(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />
    </div>
  );
};

export default Notifications;
