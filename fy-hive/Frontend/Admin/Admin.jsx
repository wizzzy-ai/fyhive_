import { useState, useEffect } from 'react';
import { SquarePen, Send, Eye, X, Calendar, Clock, TrendingUp, Mail, Newspaper, CheckCircle2, FileEdit, Users } from 'lucide-react';
import './Admin.css';

// Honeycomb Verify Icon Component
const HoneycombVerifyIcon = ({ verified, size = 24 }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    {/* Honeycomb background */}
    <path d="M12 2 L15 3 L15 5 L12 6 L9 5 L9 3 Z" fill={verified ? '#FFC83D' : 'none'} />
    <path d="M15 5 L18 6 L18 10 L15 11 L12 10 L15 9 Z" fill={verified ? '#FFD966' : 'none'} />
    <path d="M9 5 L6 6 L6 10 L9 11 L12 10 L9 9 Z" fill={verified ? '#FFD966' : 'none'} />
    <path d="M12 6 L15 7 L15 11 L12 12 L9 11 L12 10 Z" fill={verified ? '#FFC83D' : 'none'} />
    <path d="M18 10 L21 11 L21 15 L18 16 L15 15 L18 14 Z" fill={verified ? '#FF8C00' : 'none'} />
    <path d="M6 10 L3 11 L3 15 L6 16 L9 15 L6 14 Z" fill={verified ? '#FF8C00' : 'none'} />
    <path d="M15 11 L18 12 L18 16 L15 17 L12 16 L15 15 Z" fill={verified ? '#FFD966' : 'none'} />
    <path d="M9 11 L6 12 L6 16 L9 17 L12 16 L9 15 Z" fill={verified ? '#FFD966' : 'none'} />
    <path d="M12 12 L15 13 L15 17 L12 18 L9 17 L12 16 Z" fill={verified ? '#FFC83D' : 'none'} />
    <path d="M15 17 L18 18 L18 22 L15 23 L12 22 L15 21 Z" fill={verified ? '#FF8C00' : 'none'} />
    <path d="M9 17 L6 18 L6 22 L9 23 L12 22 L9 21 Z" fill={verified ? '#FF8C00' : 'none'} />

    {/* Checkmark in center */}
    {verified && (
      <>
        <path d="M9 12 L11 14 L15 10" stroke="#2c3e50" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    )}
  </svg>
);

const AnalyticsModal = ({ newsletter, analytics, onClose }) => {
  if (!analytics) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Analytics: {newsletter.subject}</h2>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="analytics-summary">
            <div className="summary-card">
              <h3>Open Rate</h3>
              <div className="metric">{analytics.openRate}%</div>
              <div className="sub-metric">{analytics.openCount} opens</div>
            </div>
            <div className="summary-card">
              <h3>Click Rate</h3>
              <div className="metric">{analytics.clickRate}%</div>
              <div className="sub-metric">{analytics.clickCount} clicks</div>
            </div>
            <div className="summary-card">
              <h3>Unsubscribe Rate</h3>
              <div className="metric">{analytics.unsubscribeRate}%</div>
              <div className="sub-metric">{analytics.unsubscribeCount} unsubscribes</div>
            </div>
          </div>

          <div className="analytics-details">
            <div className="detail-section">
              <h3>Email Opens ({analytics.opens.length})</h3>
              {analytics.opens.length > 0 ? (
                <div className="detail-list">
                  {analytics.opens.map((open, index) => (
                    <div key={index} className="detail-item">
                      <div className="detail-primary">{open.email}</div>
                      <div className="detail-secondary">
                        {formatDate(open.openedAt)} • IP: {open.ip}
                      </div>
                      <div className="detail-tertiary">User Agent: {open.userAgent}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">No opens recorded yet</p>
              )}
            </div>

            <div className="detail-section">
              <h3>Link Clicks ({analytics.clicks.length})</h3>
              {analytics.clicks.length > 0 ? (
                <div className="detail-list">
                  {analytics.clicks.map((click, index) => (
                    <div key={index} className="detail-item">
                      <div className="detail-primary">{click.email} → {click.linkId}</div>
                      <div className="detail-secondary">
                        {formatDate(click.clickedAt)} • IP: {click.ip}
                      </div>
                      <div className="detail-tertiary">
                        URL: <a href={click.linkUrl} target="_blank" rel="noopener noreferrer">{click.linkUrl}</a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">No clicks recorded yet</p>
              )}
            </div>

            <div className="detail-section">
              <h3>Unsubscribes ({analytics.unsubscribes.length})</h3>
              {analytics.unsubscribes.length > 0 ? (
                <div className="detail-list">
                  {analytics.unsubscribes.map((unsub, index) => (
                    <div key={index} className="detail-item">
                      <div className="detail-primary">{unsub.email}</div>
                      <div className="detail-secondary">
                        {formatDate(unsub.unsubscribedAt)} • IP: {unsub.ip}
                      </div>
                      <div className="detail-tertiary">User Agent: {unsub.userAgent}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">No unsubscribes recorded yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Admin = () => {
  const [newsletters, setNewsletters] = useState([]);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(false);
  const [composeMode, setComposeMode] = useState(false);
  const [selectedNewsletter, setSelectedNewsletter] = useState(null);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [activeTab, setActiveTab] = useState('newsletter');
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    subject: '',
    content: '',
    htmlContent: ''
  });
  const [message, setMessage] = useState('');

  const API_BASE = 'http://localhost:5000/api';

  useEffect(() => {
    fetchNewsletters();
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/users`);
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setMessage('Error loading users');
    }
  };

  const handleVerifyToggle = async (userId, currentStatus) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/admin/users/${userId}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ verified: !currentStatus }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(data.message);
        fetchUsers();
      } else {
        setMessage(data.error || 'Error updating verification status');
      }
    } catch (error) {
      console.error('Error:', error);
      setMessage('Error updating verification status');
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const fetchNewsletters = async () => {
    try {
      const response = await fetch(`${API_BASE}/newsletter/admin/newsletters`);
      const data = await response.json();
      setNewsletters(data.newsletters);

      // Fetch analytics for sent newsletters
      const analyticsData = {};
      for (const newsletter of data.newsletters) {
        if (newsletter.sentAt) {
          try {
            const analyticsResponse = await fetch(`${API_BASE}/newsletter/admin/analytics/${newsletter.id}`);
            const analyticsResult = await analyticsResponse.json();
            if (analyticsResponse.ok) {
              analyticsData[newsletter.id] = analyticsResult.analytics;
            }
          } catch (analyticsError) {
            console.error('Error fetching analytics for newsletter:', newsletter.id, analyticsError);
          }
        }
      }
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error fetching newsletters:', error);
      setMessage('Error loading newsletters');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const generateHtmlContent = (content) => {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>FyHive Newsletter</title>
        <style>
          body { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f7fa; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #FFC83D 0%, #FF8C00 100%); padding: 40px 30px; text-align: center; }
          .header h1 { color: #2c3e50; margin: 0; font-size: 28px; font-weight: 700; }
          .content { padding: 40px 30px; line-height: 1.8; color: #34495e; }
          .content p { margin: 20px 0; }
          .cta-button { display: inline-block; background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 50px; font-weight: 600; margin: 20px 0; }
          .footer { background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #dee2e6; }
          .footer p { margin: 10px 0; color: #6c757d; font-size: 14px; }
          .unsubscribe { background-color: #FFC83D; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; margin: 10px 0; }
          .social-links { margin: 20px 0; }
          .social-links a { margin: 0 10px; text-decoration: none; color: #3498db; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>FyHive Newsletter</h1>
            <p style="color: #2c3e50; margin: 10px 0; font-size: 16px;">Stay Connected with the Latest Updates</p>
          </div>
          <div class="content">
            <h2 style="color: #2c3e50; margin-bottom: 20px;">Hello FyHive Community!</h2>
            ${content.split('\n').map(line => `<p style="margin: 15px 0;">${line}</p>`).join('')}
            <div style="text-align: center; margin: 30px 0;">
              <a href="#" class="cta-button">Learn More</a>
            </div>
          </div>
          <div class="footer">
            <p>You're receiving this because you subscribed to FyHive newsletters.</p>
            <p>
              <a href="${window.location.origin}/unsubscribe" class="unsubscribe">Unsubscribe</a>
            </p>
            <div class="social-links">
              <a href="#">Facebook</a> | <a href="#">Twitter</a> | <a href="#">LinkedIn</a>
            </div>
            <p>© 2026 FyHive. All rights reserved.</p>
            <p style="font-size: 12px;">123 FyHive Street, Innovation City, IC 12345</p>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const handleCompose = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const htmlContent = generateHtmlContent(formData.content);
      const response = await fetch(`${API_BASE}/newsletter/admin/compose`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          htmlContent
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('Newsletter draft created successfully!');
        setFormData({ subject: '', content: '', htmlContent: '' });
        setComposeMode(false);
        fetchNewsletters();
      } else {
        setMessage(data.error || 'Error creating newsletter');
      }
    } catch (error) {
      console.error('Error:', error);
      setMessage('Error creating newsletter');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (newsletterId) => {
    if (!window.confirm('Are you sure you want to send this newsletter to all subscribers?')) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/newsletter/admin/send/${newsletterId}`, {
        method: 'POST',
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(data.message);
        fetchNewsletters();
      } else {
        setMessage(data.error || 'Error sending newsletter');
      }
    } catch (error) {
      console.error('Error:', error);
      setMessage('Error sending newsletter');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1>
          <Newspaper size={32} />
          Welcome to the admin page
        </h1>
      </div>

      {message && (
        <div className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
          {message}
          <button onClick={() => setMessage('')} className="close-btn">
            <X size={18} />
          </button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="admin-tabs">
        <button
          className={`tab-btn ${activeTab === 'newsletter' ? 'active' : ''}`}
          onClick={() => setActiveTab('newsletter')}
        >
          <Mail size={18} />
          Newsletter
        </button>
        <button
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={18} />
          Users ({users.length})
        </button>
      </div>

      {/* Newsletter Tab */}
      {activeTab === 'newsletter' && (
        <>
          <button
            className="compose-btn"
            onClick={() => setComposeMode(!composeMode)}
          >
            <SquarePen size={18} />
            {composeMode ? 'Cancel' : 'Compose New Newsletter'}
          </button>

          {composeMode && (
            <div className="compose-form">
              <h2>Compose Newsletter</h2>
              <form onSubmit={handleCompose}>
                <div className="form-group">
                  <label htmlFor="subject">Subject</label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter newsletter subject"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="content">Content</label>
                  <textarea
                    id="content"
                    name="content"
                    value={formData.content}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter newsletter content (plain text)"
                    rows="10"
                  />
                </div>

                <div className="form-actions">
                  <button type="submit" disabled={loading} className="save-btn">
                    {loading ? 'Saving...' : 'Save Draft'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposeMode(false)}
                    className="cancel-btn"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="newsletters-section">
            <div className="newsletters-content">
              <h2 className="section-header">
                <Mail size={24} />
                Newsletter History
              </h2>
              {newsletters.length === 0 ? (
                <p className="no-newsletters">No newsletters found. Create your first newsletter!</p>
              ) : (
                <div className="newsletters-list">
                  {newsletters.map((newsletter) => {
                    const newsletterAnalytics = analytics[newsletter.id];
                    const isSent = !!newsletter.sentAt;
                    const shortPreview = newsletter.content ? newsletter.content.substring(0, 100) + (newsletter.content.length > 100 ? '...' : '') : 'No content';
                    return (
                      <div key={newsletter.id} className="newsletter-item">
                        <div className="newsletter-info">
                          <h3 className="newsletter-title">{newsletter.subject}</h3>
                          <p className="newsletter-preview">{shortPreview}</p>
                          <div className="newsletter-meta">
                            <span className="meta-item">
                              <Calendar size={12} />
                              Created: {formatDate(newsletter.createdAt)}
                            </span>
                            {isSent && (
                              <span className="meta-item">
                                <Clock size={12} />
                                Sent: {formatDate(newsletter.sentAt)}
                              </span>
                            )}
                            {isSent && newsletterAnalytics && (
                              <span className="meta-item">
                                <TrendingUp size={12} />
                                Open Rate: {newsletterAnalytics.openRate}%
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="newsletter-status">
                          <span className={`status-badge ${isSent ? 'sent' : 'draft'}`}>
                            {isSent ? (
                              <>
                                <CheckCircle2 size={14} />
                                Sent
                              </>
                            ) : (
                              <>
                                <FileEdit size={14} />
                                Draft
                              </>
                            )}
                          </span>
                        </div>
                        <div className="newsletter-actions">
                          <button
                            className="action-btn view-btn"
                            onClick={() => { setSelectedNewsletter(newsletter); setShowAnalyticsModal(true); }}
                          >
                            <Eye size={16} />
                            View Details
                          </button>
                          {!isSent && (
                            <button
                              className="action-btn send-btn"
                              onClick={() => handleSend(newsletter.id)}
                              disabled={loading}
                            >
                              <Send size={16} />
                              Send
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="users-section">
          <div className="users-header">
            <h2 className="section-header">
              <Users size={24} />
              User Management
            </h2>
            <div className="search-box">
              <input
                type="text"
                placeholder="Search by username or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <p className="no-users">No users found.</p>
          ) : (
            <div className="users-list">
              {filteredUsers.map((user) => (
                <div key={user._id} className="user-item">
                  <div className="user-info">
                    <div className="user-header">
                      <h3 className="user-username">{user.username}</h3>
                      <span className={`user-status ${user.verified ? 'verified' : 'unverified'}`}>
                        {user.verified ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                    <p className="user-email">{user.email}</p>
                    <div className="user-meta">
                      <span className="meta-item">
                        <Calendar size={12} />
                        Joined: {formatDate(user.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="user-actions">
                    <button
                      className={`verify-toggle ${user.verified ? 'verified' : 'unverified'}`}
                      onClick={() => handleVerifyToggle(user._id, user.verified)}
                      disabled={loading}
                      title={user.verified ? 'Click to unverify' : 'Click to verify'}
                    >
                      <HoneycombVerifyIcon verified={user.verified} size={20} />
                      <span>{user.verified ? 'Verified' : 'Verify'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showAnalyticsModal && selectedNewsletter && (
        <AnalyticsModal
          newsletter={selectedNewsletter}
          analytics={analytics[selectedNewsletter.id]}
          onClose={() => {
            setShowAnalyticsModal(false);
            setSelectedNewsletter(null);
          }}
        />
      )}
    </div>
  );
};

export default Admin;
