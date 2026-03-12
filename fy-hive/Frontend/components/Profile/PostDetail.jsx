import React, { useState, useEffect } from 'react';
import { X, Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Smile } from 'lucide-react';
import './PostDetail.css';

const PostDetail = ({ post, isOpen, onClose, user }) => {
  const [comment, setComment] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(post?.isSaved || false);
  const [likesCount, setLikesCount] = useState(post?.likes?.length || 0);
  const [submitting, setSubmitting] = useState(false);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !post) return null;

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d`;
    if (diffInHours < 720) return `${Math.floor(diffInHours / 168)}w`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatCount = (count) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
  };

  const handleLike = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`http://localhost:5000/api/posts/${post._id}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setIsLiked(!isLiked);
        setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
      }
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleSave = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`http://localhost:5000/api/posts/${post._id}/save`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setIsSaved(!isSaved);
      }
    } catch (error) {
      console.error('Error saving post:', error);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    setSubmitting(true);
    try {
      const response = await fetch(`http://localhost:5000/api/posts/${post._id}/comment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: comment })
      });

      if (response.ok) {
        setComment('');
        // Refresh post data or add comment locally
      }
    } catch (error) {
      console.error('Error commenting:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = () => {
    // Copy link to clipboard
    navigator.clipboard.writeText(`${window.location.origin}/post/${post._id}`);
    alert('Link copied to clipboard!');
  };

  return (
    <div className="post-detail-overlay" onClick={onClose}>
      <div className="post-detail-modal" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button className="post-detail-close" onClick={onClose}>
          <X size={28} />
        </button>

        <div className="post-detail-content">
          {/* Left Side - Media */}
          <div className="post-detail-media">
            {post.files && post.files[0] ? (
              post.files[0].mediaType === 'video' ? (
                <video 
                  src={`http://localhost:5000${post.files[0].path}`} 
                  controls
                  className="detail-media"
                />
              ) : (
                <img 
                  src={`http://localhost:5000${post.files[0].path}`} 
                  alt="Post" 
                  className="detail-media"
                />
              )
            ) : (
              <div className="detail-media text-only">
                <p>{post.text}</p>
              </div>
            )}
          </div>

          {/* Right Side - Info */}
          <div className="post-detail-info">
            {/* Header */}
            <div className="detail-header">
              <div className="detail-user">
                <img 
                  src={user?.profilePicture || "https://i.pravatar.cc/150"} 
                  alt={user?.username}
                  className="detail-avatar"
                />
                <div className="detail-user-info">
                  <span className="detail-username">{user?.username}</span>
                  {user?.verified && <span className="detail-verified">✓</span>}
                </div>
              </div>
              <button className="detail-more-btn">
                <MoreHorizontal size={20} />
              </button>
            </div>

            {/* Comments Section */}
            <div className="detail-comments">
              {/* Post Caption */}
              <div className="detail-caption">
                <img 
                  src={user?.profilePicture || "https://i.pravatar.cc/150"} 
                  alt={user?.username}
                  className="detail-avatar-small"
                />
                <div className="caption-content">
                  <span className="caption-username">{user?.username}</span>
                  <span className="caption-text">{post.text}</span>
                  <span className="caption-time">{formatTime(post.createdAt)}</span>
                </div>
              </div>

              {/* Comments List */}
              <div className="comments-list">
                {post.comments?.map((comment, index) => (
                  <div key={index} className="comment-item">
                    <img 
                      src={comment.user?.profilePicture || "https://i.pravatar.cc/150"} 
                      alt={comment.user?.username}
                      className="detail-avatar-small"
                    />
                    <div className="comment-content">
                      <span className="comment-username">{comment.user?.username}</span>
                      <span className="comment-text">{comment.text}</span>
                      <div className="comment-actions">
                        <span className="comment-time">{formatTime(comment.createdAt)}</span>
                        <button className="comment-like-btn">Like</button>
                        <button className="comment-reply-btn">Reply</button>
                      </div>
                    </div>
                    <button className="comment-heart-btn">
                      <Heart size={12} />
                    </button>
                  </div>
                ))}
                {(!post.comments || post.comments.length === 0) && (
                  <div className="no-comments">No comments yet. Be the first to comment!</div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="detail-actions">
              <div className="detail-actions-left">
                <button 
                  className={`detail-action-btn ${isLiked ? 'liked' : ''}`}
                  onClick={handleLike}
                >
                  <Heart size={24} fill={isLiked ? "currentColor" : "none"} />
                </button>
                <button className="detail-action-btn">
                  <MessageCircle size={24} />
                </button>
                <button className="detail-action-btn" onClick={handleShare}>
                  <Send size={24} />
                </button>
              </div>
              <button 
                className={`detail-action-btn ${isSaved ? 'saved' : ''}`}
                onClick={handleSave}
              >
                <Bookmark size={24} fill={isSaved ? "currentColor" : "none"} />
              </button>
            </div>

            {/* Likes Count */}
            <div className="detail-likes">
              <span>{formatCount(likesCount)} likes</span>
            </div>

            {/* Time */}
            <div className="detail-time">
              {formatTime(post.createdAt)} • 
              <button className="translate-btn">See translation</button>
            </div>

            {/* Add Comment */}
            <form className="detail-add-comment" onSubmit={handleSubmitComment}>
              <button type="button" className="emoji-btn">
                <Smile size={24} />
              </button>
              <input
                type="text"
                placeholder="Add a comment..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="comment-input"
              />
              <button 
                type="submit" 
                className={`post-comment-btn ${comment.trim() ? 'active' : ''}`}
                disabled={!comment.trim() || submitting}
              >
                {submitting ? 'Posting...' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostDetail;
