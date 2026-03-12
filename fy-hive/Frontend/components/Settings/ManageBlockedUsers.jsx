import React, { useState, useEffect } from 'react';
import { X, UserX, UserCheck, Search } from 'lucide-react';
import './ManageBlockedUsers.css';

const ManageBlockedUsers = ({ onClose }) => {
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [unblocking, setUnblocking] = useState(null);

  useEffect(() => {
    fetchBlockedUsers();
  }, []);

  const fetchBlockedUsers = async () => {
    try {
      const token = localStorage.getItem('token');

      // Add this check
      if (!token) {
        alert('You are not authenticated. Please log in.');
        setLoading(false);
        // Optionally redirect to login page
        // window.location.href = '/login';
        return; // Stop execution if no token
      }

      const response = await fetch('http://localhost:5000/api/blocked-users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const users = await response.json();
        setBlockedUsers(users);
      } else if (response.status === 401) { // Explicitly handle 401 for better user feedback
        alert('Your session has expired or you are unauthorized. Please log in again.');
        // Optionally clear invalid token and redirect to login
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      else {
        alert('Failed to fetch blocked users');
      }
    } catch (error) {
      console.error('Error fetching blocked users:', error);
      alert('Error fetching blocked users');
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async (userId, username) => {
    const confirmed = window.confirm(`Are you sure you want to unblock ${username}? They will be able to interact with you again.`);
    if (!confirmed) return;

    setUnblocking(userId);
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        alert('You are not authenticated. Please log in.');
        setUnblocking(null);
        window.location.href = '/login';
        return;
      }

      const response = await fetch(`http://localhost:5000/api/blocked-users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setBlockedUsers(prev => prev.filter(user => user._id !== userId));
        alert(`${username} has been unblocked successfully.`);
      } else if (response.status === 401) {
        alert('Your session has expired or you are unauthorized. Please log in again.');
        localStorage.removeItem('token');
        window.location.href = '/login';
      } else {
        alert('Failed to unblock user');
      }
    } catch (error) {
      console.error('Error unblocking user:', error);
      alert('Error unblocking user');
    } finally {
      setUnblocking(null);
    }
  };

  const filteredUsers = blockedUsers.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="manage-blocked-users-overlay">
        <div className="manage-blocked-users-modal">
          <div className="loading">Loading blocked users...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="manage-blocked-users-overlay">
      <div className="manage-blocked-users-modal">
        <div className="manage-blocked-users-header">
          <h2><UserX size={24} /> Manage Blocked Users</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="manage-blocked-users-content">
          {blockedUsers.length === 0 ? (
            <div className="empty-state">
              <UserCheck size={48} />
              <h3>No blocked users</h3>
              <p>You haven't blocked any users yet.</p>
            </div>
          ) : (
            <>
              <div className="search-container">
                <Search size={20} />
                <input
                  type="text"
                  placeholder="Search blocked users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              <div className="blocked-users-list">
                {filteredUsers.map(user => (
                  <div key={user._id} className="blocked-user-item">
                    <div className="user-info">
                      <img
                        src={user.profilePicture || '/default-avatar.png'}
                        alt={user.username}
                        className="user-avatar"
                      />
                      <div className="user-details">
                        <h4>{user.username}</h4>
                        <p>{user.email}</p>
                      </div>
                    </div>
                    <button
                      className="unblock-btn"
                      onClick={() => handleUnblock(user._id, user.username)}
                      disabled={unblocking === user._id}
                    >
                      {unblocking === user._id ? 'Unblocking...' : 'Unblock'}
                    </button>
                  </div>
                ))}
              </div>

              {filteredUsers.length === 0 && searchTerm && (
                <div className="no-results">
                  <p>No users found matching "{searchTerm}"</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageBlockedUsers;
