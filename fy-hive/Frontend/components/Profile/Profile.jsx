import "./Profile.css";
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Heart, MessageCircle, Send, Bookmark, Settings, Grid, Film, Award, Sparkles, Zap } from 'lucide-react';
import { GiBee, GiHoneycomb } from 'react-icons/gi';
import { useLanguage } from '../../src/LanguageContext.jsx';
import FyHiveVerifyBadge from '../FyHiveVerifyBadge.jsx';
import Navbar from '../Navbar.jsx';
import CreatePost from "./CreatePost.jsx";
import PostDetail from "./PostDetail.jsx";
import ActivityTimeline from "./ActivityTimeline.jsx";

export default function Profile() {
  const DEFAULT_PROFILE_PICTURE = "https://ui-avatars.com/api/?background=1f1f1f&color=FFC83D&bold=true&size=256&name=FyHive";
  const { userId } = useParams();
  const { t } = useLanguage();
  const [tab, setTab] = useState("posts");
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openPost, setOpenPost] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [isOwnProfile, setIsOwnProfile] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);
  const [pendingProfilePictureFile, setPendingProfilePictureFile] = useState(null);
  const [savingProfilePicture, setSavingProfilePicture] = useState(false);
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [followingLoading, setFollowingLoading] = useState(false);
  const navigate = useNavigate();
  const getViewerIdFromToken = () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return '';
      const payload = JSON.parse(atob(token.split('.')[1]));
      return (payload?.userId || payload?.id || payload?._id || '').toString();
    } catch {
      return '';
    }
  };

  // Fetch profile + posts together so full-page loader stays visible on refresh
  useEffect(() => {
    let isMounted = true;

    const fetchProfileAndPosts = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('token');

        if (!token) {
          navigate('/login');
          return;
        }

        const profileUrl = userId ? `http://localhost:5000/api/profile/${userId}` : 'http://localhost:5000/api/profile';
        const postsUrl = userId ? `http://localhost:5000/api/posts?userId=${userId}` : 'http://localhost:5000/api/posts';

        const [profileResponse, postsResponse] = await Promise.all([
          fetch(profileUrl, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          fetch(postsUrl, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Pragma': 'no-cache',
              'Expires': '0'
            }
          })
        ]);

        if (profileResponse.status === 401 || profileResponse.status === 403) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }

        if (!profileResponse.ok) {
          throw new Error('Failed to fetch profile');
        }

        const profileData = await profileResponse.json();
        const postsData = postsResponse.ok ? await postsResponse.json() : [];

        if (!isMounted) return;

        const viewerId = getViewerIdFromToken();
        setUser(profileData);
        setFollowerCount(profileData.followers?.length || 0);
        const viewingOwnProfile = !userId || profileData?.id?.toString() === viewerId;
        setIsOwnProfile(viewingOwnProfile);
        if (!viewingOwnProfile && userId) setIsFollowing(!!profileData.isFollowedByViewer);
        if (viewingOwnProfile) setIsFollowing(false);
        setPosts(Array.isArray(postsData) ? postsData : []);
      } catch (err) {
        if (!isMounted) return;
        setError(err.message);
        setPosts([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProfileAndPosts();

    return () => {
      isMounted = false;
    };
  }, [navigate, userId]);

  if (loading) {
    return (
      <div className="profile-page">
        <Navbar />
        <div className="honeycomb-bg"></div>
        <div className="loading-container">
          <div className="honey-loader">
            <GiBee className="bee-loading" />
            <div className="loading-text">Loading profile...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-page">
        <Navbar />
        <div className="honeycomb-bg"></div>
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <div className="error-text">{t('profile.errorTitle')} {error}</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Format date for display
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return t('profile.justNow');
    if (diffInHours < 24) return `${diffInHours}${t('profile.hoursAgo')}`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}${t('profile.daysAgo')}`;
    return date.toLocaleDateString();
  };

  // Format likes count
  const formatCount = (count) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
  };

  const handleFollowToggle = async () => {
    if (!userId || followLoading) return;
    const viewerId = getViewerIdFromToken();
    if (user?.id?.toString() === viewerId) return;
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    try {
      setFollowLoading(true);
      const method = isFollowing ? 'DELETE' : 'POST';
      const response = await fetch(`http://localhost:5000/api/profile/${userId}/follow`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to update follow state');
      const data = await response.json();
      const nextIsFollowing = typeof data.isFollowing === 'boolean' ? data.isFollowing : !isFollowing;
      setIsFollowing(nextIsFollowing);
      setFollowerCount((prev) => (nextIsFollowing ? prev + 1 : Math.max(0, prev - 1)));
    } catch (err) {
      console.error(err);
    } finally {
      setFollowLoading(false);
    }
  };

  const getProfilePictureSrc = () => {
    if (!user) return DEFAULT_PROFILE_PICTURE;
    if (user.profilePicture) return user.profilePicture;
    const fallbackName = user.username || 'FyHive';
    return `https://ui-avatars.com/api/?background=1f1f1f&color=FFC83D&bold=true&size=256&name=${encodeURIComponent(fallbackName)}`;
  };

  const handleProfilePictureSave = async () => {
    if (!isOwnProfile || savingProfilePicture) return;
    if (!pendingProfilePictureFile) {
      alert('Please choose an image first.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      setSavingProfilePicture(true);
      const formData = new FormData();
      formData.append('profilePicture', pendingProfilePictureFile);

      const response = await fetch('http://localhost:5000/api/profile/picture', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to update profile picture');
      }

      const updatedUser = await response.json();
      setUser(updatedUser);
      setPendingProfilePictureFile(null);
      setShowAvatarMenu(false);
    } catch (err) {
      console.error(err);
      alert('Could not update profile picture. Please try again.');
    } finally {
      setSavingProfilePicture(false);
    }
  };

  const handleProfileImageFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Image must be 2MB or less.');
      return;
    }
    setPendingProfilePictureFile(file);
  };

  const loadFollowingUsers = async () => {
    const token = localStorage.getItem('token');
    if (!token || !user?.id) return;
    try {
      setFollowingLoading(true);
      const targetId = userId || user.id;
      const response = await fetch(`http://localhost:5000/api/profile/${targetId}/following`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch following users');
      const data = await response.json();
      setFollowingUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setFollowingUsers([]);
    } finally {
      setFollowingLoading(false);
    }
  };

  const handleOpenFollowing = async () => {
    setShowFollowingModal(true);
    await loadFollowingUsers();
  };

  const handleRemoveProfilePicture = async () => {
    if (!isOwnProfile || savingProfilePicture) return;
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    try {
      setSavingProfilePicture(true);
      const response = await fetch('http://localhost:5000/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ profilePicture: '' })
      });
      if (!response.ok) {
        throw new Error('Failed to remove profile picture');
      }
      const updatedUser = await response.json();
      setUser(updatedUser);
      setPendingProfilePictureFile(null);
      setShowAvatarMenu(false);
    } catch (err) {
      console.error(err);
      alert('Could not remove profile picture. Please try again.');
    } finally {
      setSavingProfilePicture(false);
    }
  };

  return (
    <div className="profile-page">
      <Navbar />
      
      {/* Animated Honeycomb Background */}
      <div className="honeycomb-bg"></div>
      
      {/* Flying Bees Animation */}
      <div className="flying-bees">
        <GiBee className="bee bee-1" />
        <GiBee className="bee bee-2" />
        <GiBee className="bee bee-3" />
      </div>

      <div className="profile-container">
        {/* Profile Header with Honey Theme */}
        <div className="profile-header-honey">
          <div className="header-gradient"></div>
          
          <div className="profile-top-section">
            <div className="avatar-section">
              <div className="honeycomb-frame">
                <GiHoneycomb className="honeycomb-icon honeycomb-1" />
                <GiHoneycomb className="honeycomb-icon honeycomb-2" />
                <GiHoneycomb className="honeycomb-icon honeycomb-3" />
              </div>
              <div className="avatar-wrapper">
                <img
                  src={getProfilePictureSrc()}
                  alt="avatar"
                  className="profile-avatar"
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_PROFILE_PICTURE;
                  }}
                />
                {isOwnProfile && (
                  <button
                    type="button"
                    className={`avatar-plus-btn ${showAvatarMenu ? 'active' : ''}`}
                    onClick={() => setShowAvatarMenu((prev) => !prev)}
                    aria-label="Edit profile picture"
                  >
                    +
                  </button>
                )}
              </div>
              {isOwnProfile && showAvatarMenu && (
                <div className="avatar-menu-modal">
                  <label className="avatar-upload-btn">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfileImageFileChange}
                    />
                  </label>
                  <button
                    type="button"
                    className="avatar-save-btn"
                    onClick={handleProfilePictureSave}
                    disabled={savingProfilePicture}
                  >
                    {savingProfilePicture ? 'Saving...' : 'Save Photo'}
                  </button>
                  <button
                    type="button"
                    className="avatar-remove-btn"
                    onClick={handleRemoveProfilePicture}
                    disabled={savingProfilePicture}
                  >
                    Remove Photo
                  </button>
                </div>
              )}
            </div>

            <div className="profile-info-section">
              <div className="username-container">
                <h1 className="profile-username">{user.username}</h1>
                {user.verified && <FyHiveVerifyBadge size={32} />}
              </div>
              <p className="profile-handle">@{user.username}</p>
              
              <div className="profile-stats-honey">
                <div className="stat-honey">
                  <div className="stat-number">{user.postsCount || posts.length || 0}</div>
                  <div className="stat-label">
                    <GiHoneycomb className="stat-icon" />
                    {t('profile.posts')}
                  </div>
                </div>
                <div className="stat-honey">
                  <div className="stat-number">{followerCount}</div>
                  <div className="stat-label">
                    <GiBee className="stat-icon" />
                    {t('profile.followers')}
                  </div>
                </div>
                <button type="button" className="stat-honey stat-honey-clickable" onClick={handleOpenFollowing}>
                  <div className="stat-number">{user.following?.length || 0}</div>
                  <div className="stat-label">
                    <Heart className="stat-icon" />
                    {t('profile.following')}
                  </div>
                </button>
              </div>

              <p className="profile-bio">
                {user.bio || "🍯 Sweet content coming your way! Join the hive and explore amazing posts."}
              </p>

              <div className="profile-actions-honey">
                {isOwnProfile ? (
                  <>
                    <button className="btn-honey-primary" onClick={() => navigate('/settings')}>
                      <Settings size={18} />
                      {t('profile.editProfile')}
                    </button>
                    <button className="btn-honey-secondary">
                      <Sparkles size={18} />
                      {t('profile.insights')}
                    </button>
                  </>
                ) : (
                  <>
                  <button className="btn-honey-primary" onClick={handleFollowToggle} disabled={followLoading}>
                    <Heart size={18} />
                    {isFollowing ? t('common.unfollow') : t('profile.follow')}
                  </button>
                  {isFollowing && (
                    <button className="btn-honey-secondary" onClick={() => navigate(`/messages?userId=${user.id}`)}>
                      <MessageCircle size={18} />
                      Message
                    </button>
                  )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Honey-Themed Tabs */}
        <div className="tabs-honey">
          <button
            className={`tab-honey ${tab === "posts" ? "active" : ""}`}
            onClick={() => setTab("posts")}
          >
            <Grid size={20} />
            <span>{t('profile.posts')}</span>
            {tab === "posts" && <div className="tab-honey-indicator"></div>}
          </button>
          <button
            className={`tab-honey ${tab === "media" ? "active" : ""}`}
            onClick={() => setTab("media")}
          >
            <Film size={20} />
            <span>{t('profile.media')}</span>
            {tab === "media" && <div className="tab-honey-indicator"></div>}
          </button>
          <button
            className={`tab-honey ${tab === "likes" ? "active" : ""}`}
            onClick={() => setTab("likes")}
          >
            <Heart size={20} />
            <span>{t('profile.likes')}</span>
            {tab === "likes" && <div className="tab-honey-indicator"></div>}
          </button>
          <button
            className={`tab-honey ${tab === "saved" ? "active" : ""}`}
            onClick={() => setTab("saved")}
          >
            <Bookmark size={20} />
            <span>{t('profile.saved')}</span>
            {tab === "saved" && <div className="tab-honey-indicator"></div>}
          </button>
          {isOwnProfile && (
            <button
              className={`tab-honey ${tab === "activity" ? "active" : ""}`}
              onClick={() => setTab("activity")}
            >
              <Zap size={20} />
              <span>{t('profile.activity')}</span>
              {tab === "activity" && <div className="tab-honey-indicator"></div>}
            </button>
          )}
        </div>

        {/* Posts Grid with Honeycomb Effect / Activity Timeline */}
        <div className="posts-grid-honey">
          {tab === "activity" ? (
            <ActivityTimeline userId={userId} isOwnProfile={isOwnProfile} />
          ) : posts.length === 0 ? (
            <div className="no-posts-honey">
              <GiHoneycomb className="no-posts-icon" />
              <h3>{t('profile.emptyHive')}</h3>
              <p>{t('profile.emptyHiveDesc')}</p>
            </div>
          ) : (
            posts.map((post) => {
              const hasVideo = post.files && post.files.some(file => file.mediaType === 'video');
              return hasVideo ? (
                <div key={post._id} className="honey-post-card video-card" onClick={() => setSelectedPost(post)}>
                  <div className="video-container">
                    {post.files.map((file, index) => (
                      file.mediaType === 'video' ? (
                        <video
                          key={index}
                          className="video-element"
                          controls
                          autoPlay
                          muted
                          loop
                          playsInline
                          onClick={(e) => e.stopPropagation()}
                        >
                          <source src={`http://localhost:5000${file.path}`} type={file.mimeType} />
                          Your browser does not support the video tag.
                        </video>
                      ) : null
                    ))}

                    <div className="video-overlay-honey">
                      <button className="honey-action-btn" onClick={(e) => e.stopPropagation()}>
                        <Heart size={20} />
                        <span>{post.likes?.length || 0}</span>
                      </button>
                      <button className="honey-action-btn" onClick={(e) => e.stopPropagation()}>
                        <Bookmark size={20} />
                        <span>{post.saves?.length || 0}</span>
                      </button>
                    </div>
                  </div>
                  <div className="honey-post-info">
                    <p className="honey-post-text">{post.text}</p>
                    <span className="honey-post-time">{formatTime(post.createdAt)}</span>
                  </div>
                </div>
              ) : (
                <div 
                  className="honey-post-card" 
                  key={post._id}
                  onClick={() => setSelectedPost(post)}
                >
                  <div className="honeycomb-overlay">
                    <GiHoneycomb className="honeycomb-decoration" />
                  </div>
                  
                  <div className="honey-post-media">
                    {post.files && post.files[0] ? (
                      <img 
                        src={`http://localhost:5000${post.files[0].path}`} 
                        alt="" 
                        className="honey-post-img"
                      />
                    ) : (
                      <div className="honey-post-img text-only">
                        <GiHoneycomb className="text-only-icon" />
                        <p>{post.text?.substring(0, 100)}...</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="honey-post-overlay">
                    <div className="honey-post-content">
                      <h4>{post.text?.substring(0, 40) || 'Untitled Post'}</h4>
                      <p>{post.text?.substring(0, 80)}...</p>
                      
                      <div className="honey-post-actions">
                        <button className="honey-action-icon">
                          <Heart size={22} />
                          <span>{formatCount(post.likes?.length || 0)}</span>
                        </button>
                        <button className="honey-action-icon">
                          <MessageCircle size={22} />
                          <span>{formatCount(post.comments?.length || 0)}</span>
                        </button>
                        <button className="honey-action-icon">
                          <Send size={22} />
                        </button>
                        <button className="honey-action-icon bookmark">
                          <Bookmark size={22} fill={post.isSaved ? "#FFC83D" : "none"} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Create Post Button with Bee */}
      <button
        onClick={() => setOpenPost(true)}
        className="create-post-honey-btn"
        title="Create Post"
      >
        <GiBee className="create-bee-icon" />
        <span className="plus-icon">+</span>
      </button>

      <CreatePost isOpen={openPost} onClose={() => setOpenPost(false)} />
      {showFollowingModal && (
        <div className="following-modal-overlay" onClick={() => setShowFollowingModal(false)}>
          <div className="following-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="following-modal-header">
              <h3>{t('profile.following')}</h3>
              <button type="button" className="following-close-btn" onClick={() => setShowFollowingModal(false)}>x</button>
            </div>
            <div className="following-modal-list">
              {followingLoading ? (
                <p className="following-empty-text">Loading...</p>
              ) : followingUsers.length === 0 ? (
                <p className="following-empty-text">No following users yet.</p>
              ) : (
                followingUsers.map((fUser) => (
                  <button
                    key={fUser.id}
                    type="button"
                    className="following-user-row"
                    onClick={() => {
                      setShowFollowingModal(false);
                      navigate(`/profile/${fUser.id}`);
                    }}
                  >
                    <img src={fUser.profilePicture || '/default-avatar.png'} alt={fUser.username} />
                    <span>@{fUser.username}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      
      <PostDetail 
        post={selectedPost} 
        isOpen={!!selectedPost} 
        onClose={() => setSelectedPost(null)}
        user={user}
      />
    </div>
  );
}
