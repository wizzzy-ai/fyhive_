import "./ActivityTimeline.css";
import { useState, useEffect } from "react";
import { Heart, MessageCircle, UserPlus, Zap, Filter, Download, TrendingUp, Award, Target, Users, Calendar, FileText, Layers, Archive, Trophy, Crown, Flame, Star, Eye } from 'lucide-react';
import { GiBee, GiHoneycomb } from 'react-icons/gi';
import FyHiveVerifyBadge from '../FyHiveVerifyBadge.jsx';

export default function ActivityTimeline({ userId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [activeTab, setActiveTab] = useState('timeline');
  
  // For metrics and achievements
  const [engagementMetrics, setEngagementMetrics] = useState({
    totalLikes: 0,
    totalComments: 0,
    totalFollows: 0,
    totalPosts: 0,
    totalSaves: 0
  });
  const [topPosts, setTopPosts] = useState([]);
  const [mostActiveFollowers, setMostActiveFollowers] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [postingStreak, setPostingStreak] = useState(0);
  const [recentVisitors, setRecentVisitors] = useState([]);

  // Helper functions declared first
  const calculateAchievements = (metrics, posts) => {
    const achievementsList = [];
    if (posts.length === 1) achievementsList.push({ icon: FileText, label: 'First Post', desc: 'Posted your first content' });
    if (posts.length === 10) achievementsList.push({ icon: Layers, label: '10 Posts', desc: 'Reached 10 posts!' });
    if (posts.length === 50) achievementsList.push({ icon: Archive, label: '50 Posts', desc: 'Master content creator!' });
    if (metrics.totalLikes >= 100) achievementsList.push({ icon: Heart, label: '100 Likes', desc: 'Your content reached 100 likes' });
    if (metrics.totalLikes >= 1000) achievementsList.push({ icon: Flame, label: '1K Likes', desc: 'Viral content achieved!' });
    if (metrics.totalComments >= 50) achievementsList.push({ icon: MessageCircle, label: '50 Comments', desc: 'Community loves your posts' });
    if (metrics.totalFollows >= 10) achievementsList.push({ icon: Users, label: '10 Followers', desc: 'Building your audience' });
    if (metrics.totalFollows >= 100) achievementsList.push({ icon: Star, label: '100 Followers', desc: 'Influencer status!' });
    if (metrics.totalFollows >= 1000) achievementsList.push({ icon: Crown, label: '1K Followers', desc: 'You\'re a celebrity!' });
    return achievementsList;
  };

  const calculatePostingStreak = (posts) => {
    if (posts.length === 0) return 0;
    const sortedPosts = [...posts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const postDates = sortedPosts.map(p => new Date(p.createdAt).toDateString());
    let streak = 1;
    for (let i = 0; i < postDates.length - 1; i++) {
      const date1 = new Date(postDates[i]);
      const date2 = new Date(postDates[i + 1]);
      const diffTime = date1 - date2;
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      if (diffDays <= 1) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return date.toLocaleDateString();
  };

  const formatCount = (count) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
  };

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // Fetch posts
        const postsUrl = userId 
          ? `http://localhost:5000/api/posts?userId=${userId}` 
          : 'http://localhost:5000/api/posts';
        const postsResponse = await fetch(postsUrl, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const postsData = postsResponse.ok ? await postsResponse.json() : [];

        // Fetch notifications (likes, comments, follows)
        const notificationsUrl = 'http://localhost:5000/api/notifications';
        const notificationsResponse = await fetch(notificationsUrl, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const notificationsData = notificationsResponse.ok ? await notificationsResponse.json() : [];

        // Fetch profile for recent visitors
        const profileUrl = userId 
          ? `http://localhost:5000/api/profile/${userId}` 
          : 'http://localhost:5000/api/profile';
        const profileResponse = await fetch(profileUrl, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const profileData = profileResponse.ok ? await profileResponse.json() : null;
        const visitors = profileData?.recentVisitors || [];

        // Convert posts and notifications to activity items
        const activityItems = [];
        let metrics = {
          totalLikes: 0,
          totalComments: 0,
          totalFollows: 0,
          totalPosts: 0,
          totalSaves: 0
        };

        // Add posts created
        postsData.forEach(post => {
          const likesCount = post.likes?.length || 0;
          const commentsCount = post.comments?.length || 0;
          const savesCount = post.saves?.length || 0;

          metrics.totalPosts++;
          metrics.totalLikes += likesCount;
          metrics.totalComments += commentsCount;
          metrics.totalSaves += savesCount;

          activityItems.push({
            id: post._id,
            type: 'post',
            timestamp: new Date(post.createdAt),
            user: post.user,
            post: {
              id: post._id,
              text: post.text
            },
            likes: likesCount,
            comments: commentsCount,
            saves: savesCount
          });
        });

        // Track follower interactions
        const followerEngagement = {};

        // Add notifications (likes, comments, follows)
        notificationsData.forEach(notif => {
          if (notif.type === 'like') {
            metrics.totalLikes++;
            if (!followerEngagement[notif.user?.username]) {
              followerEngagement[notif.user?.username] = { user: notif.user, count: 0 };
            }
            followerEngagement[notif.user?.username].count++;

            activityItems.push({
              id: `notif-${notif.id}`,
              type: 'like',
              timestamp: new Date(notif.timestamp),
              sender: notif.user,
              post: notif.postId,
              message: notif.message
            });
          } else if (notif.type === 'comment') {
            metrics.totalComments++;
            if (!followerEngagement[notif.user?.username]) {
              followerEngagement[notif.user?.username] = { user: notif.user, count: 0 };
            }
            followerEngagement[notif.user?.username].count++;

            activityItems.push({
              id: `notif-${notif.id}`,
              type: 'comment',
              timestamp: new Date(notif.timestamp),
              sender: notif.user,
              post: notif.postId,
              message: notif.message
            });
          } else if (notif.type === 'follow') {
            metrics.totalFollows++;
            activityItems.push({
              id: `notif-${notif.id}`,
              type: 'follow',
              timestamp: new Date(notif.timestamp),
              sender: notif.user,
              message: notif.message
            });
          }
        });

        // Sort by timestamp (newest first)
        activityItems.sort((a, b) => b.timestamp - a.timestamp);

        // Calculate top posts
        const topPostsData = postsData
          .map(post => ({
            id: post._id,
            text: post.text,
            likes: post.likes?.length || 0,
            comments: post.comments?.length || 0,
            saves: post.saves?.length || 0,
            engagement: (post.likes?.length || 0) + (post.comments?.length || 0)
          }))
          .sort((a, b) => b.engagement - a.engagement)
          .slice(0, 3);

        // Calculate most active followers
        const mostActive = Object.values(followerEngagement)
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
          .map(item => ({ ...item.user, engagementCount: item.count }));

        // Calculate achievements
        const newAchievements = calculateAchievements(metrics, postsData);

        // Calculate posting streak
        const streak = calculatePostingStreak(postsData);

        setEngagementMetrics(metrics);
        setActivities(activityItems);
        setTopPosts(topPostsData);
        setMostActiveFollowers(mostActive);
        setAchievements(newAchievements);
        setPostingStreak(streak);
        setRecentVisitors(visitors);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching activities:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchActivities();
  }, [userId]);

  // Render component

  const getFilteredActivities = () => {
    let filtered = activities;

    if (filterType !== 'all') {
      filtered = filtered.filter(a => a.type === filterType);
    }

    if (startDate || endDate) {
      filtered = filtered.filter(a => {
        const actDate = new Date(a.timestamp);
        if (startDate && actDate < new Date(startDate)) return false;
        if (endDate && actDate > new Date(endDate)) return false;
        return true;
      });
    }

    return filtered;
  };

  const exportActivity = () => {
    const dataStr = JSON.stringify(activities, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `activity-${new Date().toISOString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="activity-loading">
        <GiBee className="activity-bee-loader" />
        <p>Loading your activity...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="activity-error">
        <p>Error loading activities</p>
      </div>
    );
  }

  const filteredActivities = getFilteredActivities();

  return (
    <div className="activity-timeline-enhanced">
      {/* Tab Navigation */}
      <div className="activity-tabs">
        <button 
          className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`}
          onClick={() => setActiveTab('timeline')}
        >
          <Zap size={18} /> Timeline
        </button>
        <button 
          className={`tab-btn ${activeTab === 'metrics' ? 'active' : ''}`}
          onClick={() => setActiveTab('metrics')}
        >
          <TrendingUp size={18} /> Metrics
        </button>
        <button 
          className={`tab-btn ${activeTab === 'achievements' ? 'active' : ''}`}
          onClick={() => setActiveTab('achievements')}
        >
          <Award size={18} /> Achievements
        </button>
        <button 
          className={`tab-btn ${activeTab === 'insights' ? 'active' : ''}`}
          onClick={() => setActiveTab('insights')}
        >
          <Target size={18} /> Insights
        </button>
        <button 
          className={`tab-btn ${activeTab === 'visitors' ? 'active' : ''}`}
          onClick={() => setActiveTab('visitors')}
        >
          <Eye size={18} /> Visitors
        </button>
      </div>

      {/* Timeline Tab */}
      {activeTab === 'timeline' && (
        <div className="timeline-content">
          {/* Filters and Export */}
          <div className="activity-controls">
            <div className="filter-group">
              <Filter size={18} />
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="filter-select">
                <option value="all">All Activities</option>
                <option value="post">Posts Only</option>
                <option value="like">Likes Only</option>
                <option value="comment">Comments Only</option>
                <option value="follow">Follows Only</option>
              </select>
            </div>

            <div className="date-filters">
              <div className="date-input-group">
                <Calendar size={16} />
                <input 
                  type="date" 
                  value={startDate || ''} 
                  onChange={(e) => setStartDate(e.target.value)}
                  className="date-input"
                  placeholder="Start Date"
                />
              </div>
              <span className="date-separator">to</span>
              <div className="date-input-group">
                <Calendar size={16} />
                <input 
                  type="date" 
                  value={endDate || ''} 
                  onChange={(e) => setEndDate(e.target.value)}
                  className="date-input"
                  placeholder="End Date"
                />
              </div>
            </div>

            <button className="export-btn" onClick={exportActivity}>
              <Download size={18} /> Export
            </button>
          </div>

          {/* Activities List */}
          {filteredActivities.length === 0 ? (
            <div className="activity-empty">
              <Zap size={48} className="empty-icon" />
              <h3>No Activity</h3>
              <p>No activities match your filters</p>
            </div>
          ) : (
            <div className="activity-timeline">
              {filteredActivities.map((activity, index) => (
                <div key={activity.id} className="activity-item">
                  <div className="activity-timeline-indicator">
                    {activity.type === 'post' && <div className="indicator-post">📝</div>}
                    {activity.type === 'like' && <Heart size={20} className="activity-icon like-icon" />}
                    {activity.type === 'comment' && <MessageCircle size={20} className="activity-icon comment-icon" />}
                    {activity.type === 'follow' && <UserPlus size={20} className="activity-icon follow-icon" />}
                    
                    {index < filteredActivities.length - 1 && <div className="timeline-line"></div>}
                  </div>

                  <div className="activity-content">
                    {activity.type === 'post' && (
                      <div className="activity-post">
                        <div className="activity-header">
                          <span className="activity-action">Created a post</span>
                          <span className="activity-time">{formatTime(activity.timestamp)}</span>
                        </div>
                        <div className="activity-post-content">
                          <p className="activity-text">{activity.post.text}</p>
                          <div className="activity-stats">
                            <span className="stat">
                              <Heart size={14} /> {formatCount(activity.likes)} likes
                            </span>
                            <span className="stat">
                              <MessageCircle size={14} /> {formatCount(activity.comments)} comments
                            </span>
                            <span className="stat">
                              💾 {formatCount(activity.saves)} saves
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {activity.type === 'like' && (
                      <div className="activity-engagement">
                        <div className="activity-header">
                          <span className="activity-action">
                            <Heart size={16} className="inline-icon" />
                            <span className="verified-user-container">
                              {activity.sender?.username}
                              {activity.sender?.verified && <FyHiveVerifyBadge size={14} />}
                            </span>
                            {' '} liked your post
                          </span>
                          <span className="activity-time">{formatTime(activity.timestamp)}</span>
                        </div>
                        <p className="activity-message">{activity.message}</p>
                      </div>
                    )}

                    {activity.type === 'comment' && (
                      <div className="activity-engagement">
                        <div className="activity-header">
                          <span className="activity-action">
                            <MessageCircle size={16} className="inline-icon" />
                            <span className="verified-user-container">
                              {activity.sender?.username}
                              {activity.sender?.verified && <FyHiveVerifyBadge size={14} />}
                            </span>
                            {' '} commented on your post
                          </span>
                          <span className="activity-time">{formatTime(activity.timestamp)}</span>
                        </div>
                        <p className="activity-message">{activity.message}</p>
                      </div>
                    )}

                    {activity.type === 'follow' && (
                      <div className="activity-engagement">
                        <div className="activity-header">
                          <span className="activity-action">
                            <UserPlus size={16} className="inline-icon" />
                            <span className="verified-user-container">
                              {activity.sender?.username}
                              {activity.sender?.verified && <FyHiveVerifyBadge size={14} />}
                            </span>
                            {' '} started following you
                          </span>
                          <span className="activity-time">{formatTime(activity.timestamp)}</span>
                        </div>
                        <p className="activity-message">{activity.message}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Metrics Tab */}
      {activeTab === 'metrics' && (
        <div className="metrics-content">
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon">📝</div>
              <div className="metric-info">
                <div className="metric-label">Total Posts</div>
                <div className="metric-value">{engagementMetrics.totalPosts}</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">❤️</div>
              <div className="metric-info">
                <div className="metric-label">Total Likes</div>
                <div className="metric-value">{formatCount(engagementMetrics.totalLikes)}</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">💬</div>
              <div className="metric-info">
                <div className="metric-label">Total Comments</div>
                <div className="metric-value">{formatCount(engagementMetrics.totalComments)}</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">👥</div>
              <div className="metric-info">
                <div className="metric-label">New Followers</div>
                <div className="metric-value">{engagementMetrics.totalFollows}</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">💾</div>
              <div className="metric-info">
                <div className="metric-label">Total Saves</div>
                <div className="metric-value">{formatCount(engagementMetrics.totalSaves)}</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">🔥</div>
              <div className="metric-info">
                <div className="metric-label">Posting Streak</div>
                <div className="metric-value">{postingStreak} days</div>
              </div>
            </div>
          </div>

          {/* Top Posts */}
          <div className="top-posts-section">
            <h3 className="section-title">🌟 Top Posts</h3>
            <div className="top-posts-list">
              {topPosts.length === 0 ? (
                <p className="empty-message">No posts yet</p>
              ) : (
                topPosts.map((post, idx) => (
                  <div key={post.id} className="top-post-item">
                    <div className="rank-badge">#{idx + 1}</div>
                    <div className="post-preview">
                      <p>{post.text.substring(0, 100)}...</p>
                    </div>
                    <div className="post-stats">
                      <span><Heart size={14} /> {post.likes}</span>
                      <span><MessageCircle size={14} /> {post.comments}</span>
                      <span>💾 {post.saves}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Most Active Followers */}
          <div className="active-followers-section">
            <h3 className="section-title">👥 Most Active Followers</h3>
            <div className="followers-list">
              {mostActiveFollowers.length === 0 ? (
                <p className="empty-message">No followers engagements yet</p>
              ) : (
                mostActiveFollowers.map((follower, idx) => (
                  <div key={idx} className="follower-item">
                    <img src={follower.avatar || 'https://i.pravatar.cc/40'} alt={follower.username} className="follower-avatar" />
                    <div className="follower-info">
                      <div className="follower-name">@{follower.username}</div>
                      <div className="follower-engagement">{follower.engagementCount} interactions</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Achievements Tab */}
      {activeTab === 'achievements' && (
        <div className="achievements-content">
          <div className="achievements-grid">
            {achievements.length === 0 ? (
              <div className="activity-empty">
                <Award size={48} className="empty-icon" />
                <h3>No Achievements Yet</h3>
                <p>Keep creating content and engaging to unlock achievements!</p>
              </div>
            ) : (
              achievements.map((achievement, idx) => {
                const IconComponent = achievement.icon;
                return (
                  <div key={idx} className="achievement-card">
                    <div className="achievement-icon">
                      <IconComponent size={40} />
                    </div>
                    <div className="achievement-text">
                      <h4>{achievement.label}</h4>
                      <p>{achievement.desc}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Insights Tab */}
      {activeTab === 'insights' && (
        <div className="insights-content">
          <div className="insights-grid">
            <div className="insight-card">
              <h3>📊 Engagement Ratio</h3>
              <div className="insight-value">
                {engagementMetrics.totalPosts > 0 
                  ? ((engagementMetrics.totalLikes + engagementMetrics.totalComments) / engagementMetrics.totalPosts).toFixed(1)
                  : 0
                }
              </div>
              <p>Average engagement per post</p>
            </div>

            <div className="insight-card">
              <h3>⭐ Average Post Performance</h3>
              <div className="insight-value">
                {engagementMetrics.totalPosts > 0 
                  ? Math.round((engagementMetrics.totalLikes + engagementMetrics.totalComments + engagementMetrics.totalSaves) / engagementMetrics.totalPosts)
                  : 0
                }
              </div>
              <p>Average interactions per post</p>
            </div>

            <div className="insight-card">
              <h3>🎯 Best Engagement Type</h3>
              <div className="insight-value">
                {engagementMetrics.totalLikes >= engagementMetrics.totalComments 
                  ? '❤️ Likes' 
                  : '💬 Comments'
                }
              </div>
              <p>Most common interaction on your content</p>
            </div>

            <div className="insight-card">
              <h3>📈 Content Success Rate</h3>
              <div className="insight-value">
                {engagementMetrics.totalPosts > 0 
                  ? Math.round((topPosts.length / engagementMetrics.totalPosts) * 100)
                  : 0
                }%
              </div>
              <p>% of posts with high engagement</p>
            </div>
          </div>

          <div className="insights-recommendations">
            <h3>💡 Recommendations</h3>
            <ul className="recommendations-list">
              {engagementMetrics.totalPosts > 0 && engagementMetrics.totalLikes > engagementMetrics.totalComments && (
                <li>😊 Your audience loves visual content! Keep posting engaging media.</li>
              )}
              {engagementMetrics.totalComments > engagementMetrics.totalLikes && (
                <li>💬 Your community is very engaged in discussions! Post thought-provoking content.</li>
              )}
              {postingStreak >= 7 && (
                <li>🔥 Amazing posting streak! Keep it up for more visibility.</li>
              )}
              {engagementMetrics.totalFollows > 0 && (
                <li>👥 Great at attracting followers! Your content resonates with people.</li>
              )}
              {engagementMetrics.totalPosts < 5 && (
                <li>📝 Post more content to boost engagement and growth!</li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* Recent Visitors Tab */}
      {activeTab === 'visitors' && (
        <div className="visitors-content">
          <div className="visitors-header">
            <Eye size={24} />
            <h3>Recent Visitors ({recentVisitors.length})</h3>
          </div>

          {recentVisitors.length === 0 ? (
            <div className="activity-empty">
              <Eye size={48} className="empty-icon" />
              <h3>No Recent Visitors</h3>
              <p>Visitors will appear here when people check out your profile</p>
            </div>
          ) : (
            <div className="visitors-grid">
              {recentVisitors.map((visitor, idx) => (
                <div key={idx} className="visitor-card">
                  <div className="visitor-avatar-wrapper">
                    <img 
                      src={visitor?.viewerId?.profilePicture || 'https://i.pravatar.cc/150'} 
                      alt={visitor?.viewerId?.username} 
                      className="visitor-avatar" 
                    />
                    <div className="visitor-badge">
                      <Eye size={12} />
                    </div>
                  </div>
                  <div className="visitor-info">
                    <h4>{visitor?.viewerId?.username || 'User'}</h4>
                    <p className="visitor-time">
                      {formatTime(visitor?.viewedAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Visitor Stats */}
          {recentVisitors.length > 0 && (
            <div className="visitor-stats">
              <div className="stat-card">
                <div className="stat-value">{recentVisitors.length}</div>
                <div className="stat-label">Total Visitors</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">
                  {(() => {
                    const last7Days = recentVisitors.filter(v => {
                      const daysDiff = Math.floor(
                        (new Date() - new Date(v?.viewedAt)) / (1000 * 60 * 60 * 24)
                      );
                      return daysDiff <= 7;
                    });
                    return last7Days.length;
                  })()}
                </div>
                <div className="stat-label">This Week</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">
                  {(() => {
                    const today = recentVisitors.filter(v => {
                      const isToday = new Date(v?.viewedAt).toDateString() === new Date().toDateString();
                      return isToday;
                    });
                    return today.length;
                  })()}
                </div>
                <div className="stat-label">Today</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
