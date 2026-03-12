import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Plus, X, Upload, Bookmark, TrendingUp, Sparkles, Command, Flame, Users, Image, ArrowUp } from 'lucide-react';
import Composer from './Composer.jsx';
import Reactions from './Reactions.jsx';
import Comments from './Comments.jsx';
import Filters from './Filters.jsx';
import ImageCarousel from './ImageCarousel.jsx';
import BookmarkManager from './BookmarkManager.jsx';
import Navbar from './Navbar.jsx';
import { useLanguage } from '../src/LanguageContext.jsx';
import FyHiveVerifyBadge from './FyHiveVerifyBadge.jsx';
import { GiBee, GiHoneycomb } from 'react-icons/gi';
import './Feed.css';

const Feed = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showComposerInline, setShowComposerInline] = useState(false);
  const [postForm, setPostForm] = useState({
    text: '',
    files: []
  });
  const [draftText, setDraftText] = useState('');
  const [filter, setFilter] = useState('latest');
  const [miniFilter, setMiniFilter] = useState('latest');
  const [loadingMore, setLoadingMore] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const pageRef = useRef(1);
  const [videoLoading, setVideoLoading] = useState({});
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const postsContainerRef = useRef(null);
  const draftKey = 'composer-draft';
  const feedCacheKey = 'feed-cache-v2';
  const [followingMap, setFollowingMap] = useState({});
  const [notifSummary, setNotifSummary] = useState({ unread: 0, mentionUnread: 0, replyUnread: 0 });
  const [mutedKeywordsInput, setMutedKeywordsInput] = useState('');
  const [adOptOut, setAdOptOut] = useState(false);
  const locale = navigator.language || 'en-US';
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const isRTL = ['ar', 'he', 'fa', 'ur'].includes((locale.split('-')[0] || '').toLowerCase());


  const getCurrentUserId = () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return null;
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload?.userId || payload?.id || null;
    } catch (e) {
      return null;
    }
  };

  const currentUserId = getCurrentUserId();
  const formatLocalDate = (value) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: timezone
      }).format(new Date(value));
    } catch {
      return new Date(value).toLocaleString();
    }
  };

  const getPostScore = (post) => {
    const likeCount = post.likes?.length || 0;
    const commentCount = post.comments?.length || 0;
    const reactionCount = Array.isArray(post.reactionCounts)
      ? post.reactionCounts.reduce((sum, r) => sum + (r?.count || 0), 0)
      : (post.reactionCounts ? Object.values(post.reactionCounts).reduce((a, b) => a + b, 0) : 0);
    return likeCount * 2 + commentCount + reactionCount;
  };

  const now = Date.now();
  const highlights = posts
    .filter(p => p.createdAt && (now - new Date(p.createdAt).getTime()) <= 24 * 60 * 60 * 1000)
    .slice()
    .sort((a, b) => getPostScore(b) - getPostScore(a))
    .slice(0, 6);

  const uniquePeople = [];
  const seenUsers = new Set();
  posts.forEach(p => {
    const u = p.user;
    if (!u || !u._id || u._id === currentUserId) return;
    if (seenUsers.has(u._id)) return;
    seenUsers.add(u._id);
    uniquePeople.push(u);
  });
  const peopleYouMayKnow = uniquePeople.slice(0, 8);

  const filteredPosts = posts.filter(p => {
    if (miniFilter === 'following') return p.user?.isFollowing;
    if (miniFilter === 'media') return (p.files && p.files.length > 0);
    return true;
  });

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 600);
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const creatorScores = posts.reduce((acc, post) => {
    const u = post.user;
    if (!u || !u._id) return acc;
    const score = getPostScore(post);
    acc[u._id] = acc[u._id] || { user: u, score: 0 };
    acc[u._id].score += score;
    return acc;
  }, {});

  const trendingCreators = Object.values(creatorScores)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  useEffect(() => {
    const savedDraft = localStorage.getItem(draftKey);
    if (savedDraft) setDraftText(savedDraft);
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      if (draftText.trim()) {
        localStorage.setItem(draftKey, draftText);
      } else {
        localStorage.removeItem(draftKey);
      }
    }, 400);
    return () => clearTimeout(id);
  }, [draftText]);

  const trendingTags = posts
    .flatMap((post) => {
      const textTags = (post.text?.match(/#([\w-]+)/g) || []).map((tag) => tag.toLowerCase());
      const payloadTags = (post.tags || []).map((tag) => `#${String(tag).toLowerCase()}`);
      return [...textTags, ...payloadTags];
    })
    .reduce((acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {});

  const topTags = Object.entries(trendingTags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const postCount = posts.length;
  const mediaCount = posts.reduce((count, post) => count + (post.files?.length || 0), 0);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    const cached = localStorage.getItem(feedCacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length) {
          setPosts(parsed);
          setLoading(false);
        }
      } catch (e) { }
    }

    const fetchPosts = async () => {
      try {
        const [postsResponse, notifResponse] = await Promise.all([
          fetch('http://localhost:5000/api/posts', {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Pragma': 'no-cache',
              'Expires': '0'
            }
          }),
          fetch('http://localhost:5000/api/posts/notifications/summary', {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);

        if (postsResponse.ok) {
          const postsData = await postsResponse.json();
          const normalized = Array.isArray(postsData) ? postsData : [];
          setPosts(normalized);
          localStorage.setItem(feedCacheKey, JSON.stringify(normalized.slice(0, 60)));
        } else {
          console.error('Failed to fetch posts');
          setPosts([]);
        }
        if (notifResponse.ok) {
          const ns = await notifResponse.json();
          setNotifSummary({
            unread: ns.unread || 0,
            mentionUnread: ns.mentionUnread || 0,
            replyUnread: ns.replyUnread || 0
          });
        }
      } catch (error) {
        console.error('Error fetching posts:', error);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [navigate]);

  useEffect(() => {
    const onScroll = () => {
      if (loadingMore) return;
      const bottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 400;
      if (bottom) handleLoadMore();
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, [loadingMore]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || !posts.length) return;
    const topVisible = posts.slice(0, 12);
    topVisible.forEach((p) => {
      fetch(`http://localhost:5000/api/posts/${p._id}/impression`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      }).catch(() => {});
    });
  }, [posts.length]);

  // Keyboard navigation (j/k to move, c to compose, Enter to toggle comments)
  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'j') {
        e.preventDefault();
        setFocusedIndex(i => Math.min(i + 1, posts.length - 1));
      } else if (e.key === 'k') {
        e.preventDefault();
        setFocusedIndex(i => Math.max(i - 1, 0));
      } else if (e.key === 'c') {
        e.preventDefault();
        setShowComposerInline(true);
      } else if (e.key === 'Enter') {
        if (focusedIndex >= 0 && posts[focusedIndex]) {
          const el = postsContainerRef.current?.querySelectorAll('.post-card, .video-post-card')[focusedIndex];
          if (el) {
            const toggle = el.querySelector('.toggle-comments');
            toggle && toggle.click();
          }
        }
      } else if (e.code === 'Space' || e.key === ' ') {
        // space to like when a post is focused
        if (focusedIndex >= 0 && posts[focusedIndex]) {
          e.preventDefault();
          handleLikePost(posts[focusedIndex]._id);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [focusedIndex, posts]);

  const handleCreatePost = () => {
    setShowCreatePostModal(true);
  };

  const handleInlineComposer = () => setShowComposerInline(v => !v);

  const handleOpenComposerFromTeaser = () => {
    setPostForm(prev => ({ ...prev, text: draftText }));
    setShowCreatePostModal(true);
  };

  const handleCloseModal = () => {
    setShowCreatePostModal(false);
    setPostForm({ text: '', files: [] });
  };

  const handlePostInputChange = (e) => {
    const { name, value } = e.target;
    setPostForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setPostForm(prev => ({
      ...prev,
      files: [...prev.files, ...files]
    }));
  };

  const handleComposerSubmit = async ({ text, files }) => {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('text', text);
    // include tags parsed as hashtags
    const tags = (text.match(/#([\w-]+)/g)||[]).map(h => h.replace('#',''));
    tags.forEach(t => formData.append('tags[]', t));
    files.forEach(f => formData.append('files', f));
    try {
      const response = await fetch('http://localhost:5000/api/posts', {
        method: 'POST', headers: { 'Authorization': `Bearer ${token}` }, body: formData
      });
      if (response.ok) {
        const newPost = await response.json();
        setPosts(prev => [newPost, ...prev]);
        setDraftText('');
        localStorage.removeItem(draftKey);
      }
    } catch (err) {
      console.error('Error creating post via composer', err);
    }
  };

  const handleRemoveFile = (index) => {
    setPostForm(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index)
    }));
  };

  const handleSubmitPost = async () => {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('text', postForm.text);
    postForm.files.forEach(file => {
      formData.append('files', file);
    });

    try {
      const response = await fetch('http://localhost:5000/api/posts', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const newPost = await response.json();
        setPosts(prev => [newPost, ...prev]);
        setDraftText('');
        localStorage.removeItem(draftKey);
        handleCloseModal();
      } else {
        console.error('Failed to create post');
      }
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  const handleLikePost = async (postId) => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`http://localhost:5000/api/posts/${postId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setPosts(prev => prev.map(post =>
          post._id === postId
            ? { ...post, likes: data.likes, isLiked: data.isLiked }
            : post
        ));
      }
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleReact = async (postId, reaction) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}/react`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ reaction })
      });
      if (res.ok) {
        const data = await res.json();
        // update post reactions from server response
        setPosts(prev => prev.map(p => p._id === postId ? ({ ...p, reactions: data.reactions || [] }) : p));
      }
    } catch (err) {
      console.error('react err', err);
    }
  };

  const handleAddComment = async (postId, text) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}/comments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ text })
      });
      if (res.ok) {
        const comment = await res.json();
        setPosts(prev => prev.map(p => p._id === postId ? ({ ...p, comments: [...(p.comments||[]), comment] }) : p));
      }
    } catch (err) { console.error(err); }
  };

  const handleEditComment = async (postId, commentId, newText) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}/comments/${commentId}`, { method: 'PUT', headers: { 'Content-Type':'application/json','Authorization': `Bearer ${token}` }, body: JSON.stringify({ text: newText }) });
      if (res.ok) {
        const updated = await res.json();
        setPosts(prev => prev.map(p => p._id === postId ? ({ ...p, comments: p.comments.map(c => c._id === commentId ? updated : c) }) : p));
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteComment = async (postId, commentId) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}/comments/${commentId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        setPosts(prev => prev.map(p => p._id === postId ? ({ ...p, comments: p.comments.filter(c => c._id !== commentId) }) : p));
      }
    } catch (err) { console.error(err); }
  };

  const [bookmarkFor, setBookmarkFor] = useState(null);

  const openBookmarkManager = (postId) => setBookmarkFor(postId);

  const closeBookmarkManager = () => setBookmarkFor(null);

  const handleBookmarkSaved = () => {
    // optimistic local set: mark post as saved
    setPosts(prev => prev.map(p => p._id === bookmarkFor ? ({ ...p, isSaved: true, saves: [...(p.saves||[]), { id: 'local' }] }) : p));
  };

  const [editingPost, setEditingPost] = useState(null);

  const openEditPost = (post) => {
    // prepare initial files as paths
    const initialFiles = (post.files||[]).map(f => f.path);
    setEditingPost({ id: post._id, text: post.text, initialFiles });
    setShowCreatePostModal(true);
  };

  const closeEditPost = () => {
    setEditingPost(null);
    setShowCreatePostModal(false);
  };

  const handleReportHide = async (postId) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`http://localhost:5000/api/moderation/report`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ postId, reason: 'user_report' }) });
      setPosts(prev => prev.filter(p => p._id !== postId));
    } catch (err) { console.error(err); }
  };

  const handleHidePost = async (postId) => {
    const token = localStorage.getItem('token');
    setPosts(prev => prev.filter(p => p._id !== postId));
    try {
      await fetch(`http://localhost:5000/api/posts/${postId}/hide`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (err) {
      console.error('Hide post error', err);
    }
  };

  const handleBlockUserFromPost = async (postId) => {
    const token = localStorage.getItem('token');
    const target = posts.find((p) => p._id === postId)?.user?._id;
    setPosts(prev => prev.filter((p) => p.user?._id !== target));
    try {
      await fetch(`http://localhost:5000/api/posts/${postId}/block-user`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (err) {
      console.error('Block user error', err);
    }
  };

  const handleSharePost = async (postId) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}/permalink`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return;
      const payload = await res.json();
      if (navigator.share) {
        await navigator.share({ title: 'FyHive Post', url: payload.permalink });
      } else {
        await navigator.clipboard.writeText(payload.permalink);
      }
      await fetch(`http://localhost:5000/api/posts/${postId}/click`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (err) {
      console.error('Share post error', err);
    }
  };

  const handleSavePrivacyControls = async () => {
    const token = localStorage.getItem('token');
    try {
      const mutedKeywords = mutedKeywordsInput
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      await fetch('http://localhost:5000/api/posts/settings/privacy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          mutedKeywords,
          adPersonalizationOptOut: adOptOut,
          locale,
          timezone,
          rtlEnabled: isRTL
        })
      });
    } catch (err) {
      console.error('Save privacy controls error', err);
    }
  };

  const handlePromote = async (postId) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}/promote`, { method: 'POST', headers: { 'Content-Type':'application/json','Authorization': `Bearer ${token}` }, body: JSON.stringify({ reason: 'featured' }) });
      if (res.ok) {
        const data = await res.json();
        setPosts(prev => prev.map(p => p._id === postId ? ({ ...p, promoted: true }) : p));
      }
    } catch (err) { console.error('Promote error', err); }
  };

  const handleUnpromote = async (postId) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}/unpromote`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        setPosts(prev => prev.map(p => p._id === postId ? ({ ...p, promoted: false }) : p));
      }
    } catch (err) { console.error('Unpromote error', err); }
  };

  const handleLoadMore = async () => {
    setLoadingMore(true);
    const token = localStorage.getItem('token');
    try {
      const nextPage = pageRef.current + 1;
      const res = await fetch(`http://localhost:5000/api/posts?page=${nextPage}&filter=${filter}`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length) {
          setPosts(prev => [...prev, ...data]);
          pageRef.current = nextPage;
        }
      }
    } catch (err) { console.error(err); }
    setLoadingMore(false);
  };

  const handleFilterChange = (f) => {
    setFilter(f);
    pageRef.current = 1;
    // refetch posts by filter
    (async () => {
      setLoading(true);
      const token = localStorage.getItem('token');
      try {
        const res = await fetch(`http://localhost:5000/api/posts?filter=${f}`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) setPosts(await res.json());
      } catch (err) { console.error(err); }
      setLoading(false);
    })();
  };

  const handleSavePost = async (postId) => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`http://localhost:5000/api/posts/${postId}/save`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setPosts(prev => prev.map(post =>
          post._id === postId
            ? { ...post, saves: data.saves, isSaved: data.isSaved }
            : post
        ));
      }
    } catch (error) {
      console.error('Error saving post:', error);
    }
  };

  // Edit post text (simple edit endpoint)
  const handleEditPost = async (postId, newText) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/posts/${postId}`, { method: 'PUT', headers: { 'Content-Type':'application/json','Authorization': `Bearer ${token}` }, body: JSON.stringify({ text: newText }) });
      if (res.ok) {
        const updated = await res.json();
        setPosts(prev => prev.map(p => p._id === postId ? ({ ...p, text: updated.text }) : p));
      }
    } catch (err) { console.error(err); }
  };

  // SSE: subscribe to real-time events (new posts, reactions, promotions, deletes, reports)
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    // EventSource doesn't support Authorization headers. We pass JWT in query param for short-lived SSE auth.
    const es = new EventSource(`http://localhost:5000/api/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('new_post', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        setPosts(prev => [payload.post, ...prev]);
      } catch (e) { console.error(e); }
    });
    es.addEventListener('reaction', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        setPosts(prev => prev.map(p => p._id === payload.postId ? ({ ...p, reactionCounts: payload.counts }) : p));
      } catch (e) { console.error(e); }
    });
    es.addEventListener('promote', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        setPosts(prev => prev.map(p => p._id === payload.postId ? ({ ...p, promoted: payload.promoted }) : p));
      } catch (e) { console.error(e); }
    });
    es.addEventListener('post_deleted', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        setPosts(prev => prev.filter(p => p._id !== payload.postId));
      } catch (e) { console.error(e); }
    });
    es.addEventListener('report_created', (ev) => {
      try { const payload = JSON.parse(ev.data); console.log('Report created', payload); } catch (e) { console.error(e); }
    });
    es.addEventListener('report_resolved', (ev) => {
      try { const payload = JSON.parse(ev.data); console.log('Report resolved', payload); } catch (e) { console.error(e); }
    });
    es.onerror = (err) => { console.error('SSE error', err); };
    return () => es.close();
  }, []);

  const handleVideoLoadStart = (postId) => {
    setVideoLoading(prev => ({ ...prev, [postId]: true }));
  };

  const handleVideoCanPlay = (postId) => {
    setVideoLoading(prev => ({ ...prev, [postId]: false }));
  };

  if (loading) {
    return (
      <div className="feed-page">
        <Navbar />
        <div className="loading-container">
          <div className="honey-loader">
            <GiBee className="bee-loading" />
            <div className="loading-text">Loading feed...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="feed-page" dir={isRTL ? 'rtl' : 'ltr'}>
      <Navbar />
      <div className="feed-container">
        <aside className="feed-sidebar">
          <div className="feed-sidebar-stack">
            <section className="trending-creators">
              <div className="section-header">
                <div className="section-title">
                  <TrendingUp size={16} />
                  Trending creators
                </div>
                <span className="section-subtitle">Top 3 by reactions today</span>
              </div>
              {trendingCreators.length ? (
                <div className="creators-list">
                  {trendingCreators.map(({ user, score }) => (
                    <div key={user._id} className="creator-card">
                      <img src={user.profilePicture || '../pictures/fyhive mascot.jpeg'} alt="" />
                      <div className="creator-info">
                        <span className="creator-name">{user.username}</span>
                        <span className="creator-score">{score} reactions</span>
                      </div>
                      <button className="creator-view" onClick={() => navigate(`/profile/${user._id}`)}>View</button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="creators-empty">No creator trends yet.</div>
              )}
            </section>

            <section className="people-row">
              <div className="section-header">
                <div className="section-title">
                  <Users size={16} />
                  People you may know
                </div>
                <span className="section-subtitle">Connect with creators in your community</span>
              </div>
              {peopleYouMayKnow.length ? (
                <div className="people-track">
                  {peopleYouMayKnow.map(person => (
                    <div key={person._id} className="people-card">
                      <img src={person.profilePicture || '../pictures/fyhive mascot.jpeg'} alt="" />
                      <div className="people-info">
                        <span className="people-name">{person.username}</span>
                        <span className="people-meta">{person.bio ? person.bio.slice(0, 40) : 'Community member'}</span>
                      </div>
                      <button
                        className={`people-follow ${followingMap[person._id] ? 'active' : ''}`}
                        onClick={() => setFollowingMap(prev => ({ ...prev, [person._id]: !prev[person._id] }))}
                      >
                        {followingMap[person._id] ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="people-empty">No suggestions yet.</div>
              )}
            </section>

            <section className="feed-metrics">
              <div className="metric-card">
                <p className="metric-label">Posts</p>
                <p className="metric-value">{postCount}</p>
              </div>
              <div className="metric-card">
                <p className="metric-label">Media</p>
                <p className="metric-value">{mediaCount}</p>
              </div>
              <div className="metric-card metric-tags">
                <p className="metric-label">
                  <TrendingUp size={14} />
                  Trending
                </p>
                <div className="tag-list">
                  {topTags.length ? (
                    topTags.map(([tag]) => (
                      <span key={tag} className="tag-pill">{tag}</span>
                    ))
                  ) : (
                    <span className="tag-pill muted">#welcome</span>
                  )}
                </div>
              </div>
            </section>
          </div>
        </aside>

        <div className="feed-main">
        <div className="feed-content">
          <section className="premium-header">
            <div className="premium-logo">
              <div className="premium-logo-icon">
                <Sparkles size={22} />
              </div>
              <div>
                <p className="premium-logo-text">FyHive Feed</p>
                <p className="premium-logo-sub">Discover what your community is sharing</p>
              </div>
            </div>
            <div className="premium-kbd">
              <Command size={14} />
              <span>Press C to compose</span>
            </div>
            <div className="feed-unread-badges" aria-live="polite">
              <span className="feed-badge">Unread {notifSummary.unread || 0}</span>
              <span className="feed-badge">Mentions {notifSummary.mentionUnread || 0}</span>
              <span className="feed-badge">Replies {notifSummary.replyUnread || 0}</span>
            </div>
          </section>

          <div className="mini-filters">
            <button
              className={`mini-filter-btn ${miniFilter === 'latest' ? 'active' : ''}`}
              onClick={() => setMiniFilter('latest')}
            >
              <Flame size={14} />
              Latest
            </button>
            <button
              className={`mini-filter-btn ${miniFilter === 'following' ? 'active' : ''}`}
              onClick={() => setMiniFilter('following')}
            >
              <Users size={14} />
              Following
            </button>
            <button
              className={`mini-filter-btn ${miniFilter === 'media' ? 'active' : ''}`}
              onClick={() => setMiniFilter('media')}
            >
              <Image size={14} />
              Media-only
            </button>
          </div>

          
          <section className="highlights">
            <div className="section-header">
              <div className="section-title">
                <Flame size={16} />
                Today&apos;s highlights
              </div>
              <span className="section-subtitle">Top posts from the last 24 hours</span>
            </div>
            {highlights.length ? (
              <div className="highlights-track">
                {highlights.map(post => (
                  <button
                    key={post._id}
                    className="highlight-card"
                    onClick={() => {
                      const el = postsContainerRef.current?.querySelector(`[data-post-id='${post._id}']`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                  >
                    <div className="highlight-user">
                      <img src={post.user?.profilePicture || '../pictures/fyhive mascot.jpeg'} alt="" />
                      <div>
                        <span className="highlight-username">{post.user?.username || 'User'}</span>
                        <span className="highlight-meta">{new Date(post.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <p className="highlight-text">
                      {post.text?.length > 120 ? `${post.text.slice(0, 120)}…` : post.text}
                    </p>
                    <div className="highlight-stats">
                      <span>❤ {post.likes?.length || 0}</span>
                      <span>💬 {post.comments?.length || 0}</span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="highlights-empty">No highlights yet. Check back soon.</div>
            )}
          </section>

          <div className="posts-feed" ref={postsContainerRef}>
            {!filteredPosts.length && (
              <div className="empty-feed">
                <div className="empty-feed-icon">
                  <Sparkles size={36} />
                </div>
                <h3>No posts yet</h3>
                <p>{miniFilter === 'following' ? 'No posts from people you follow yet.' : 'Be the first to start the conversation.'}</p>
              </div>
            )}
            {filteredPosts.map((post, idx) => {
              const isFocused = idx === focusedIndex;
              const hasVideo = post.files && post.files.some(file => file.mediaType === 'video');
              return hasVideo ? (
                <div key={post._id} data-post-id={post._id} className="video-post-card" tabIndex={0} aria-selected={isFocused} onFocus={() => setFocusedIndex(idx)}>
                  <div className="video-container">
                    {post.files.map((file, index) => (
                      file.mediaType === 'video' ? (
                        <video
                          key={index}
                          className="video-element"
                          controls
                          onLoadStart={() => handleVideoLoadStart(post._id)}
                          onCanPlay={() => handleVideoCanPlay(post._id)}
                        >
                          <source src={`http://localhost:5000/${file.path}`} type={file.mimeType} />
                          Your browser does not support the video tag.
                        </video>
                      ) : null
                    ))}
                    {videoLoading[post._id] && <div className="video-loading"></div>}
                    <div className="video-overlay">
                      <button
                        className={`interaction-btn ${post.isLiked ? 'active' : ''}`}
                        aria-label="Like post"
                        onClick={() => handleLikePost(post._id)}
                      >
                        <Heart className="like-icon" size={20} />
                        <span>{post.likes?.length || 0}</span>
                      </button>
                      <button
                        className={`interaction-btn ${post.isSaved ? 'active' : ''}`}
                        aria-label="Save post"
                        onClick={() => openBookmarkManager(post._id)}
                      >
                        <Bookmark className="save-icon" size={20} />
                        <span>{post.saves?.length || 0}</span>
                      </button>
                    </div>
                  </div>
                  <div className="video-info">
                    <div className="video-user-info">
                      <img
                        src={post.user.profilePicture || '../pictures/fyhive mascot.jpeg'}
                        alt="User"
                        className="video-avatar"
                      />
                      <div className="video-user-details">
                        <div className="video-username-container">
                          <span className="video-username">{post.user.username}</span>
                          {post.user.verified && <FyHiveVerifyBadge size={18} />}
                        </div>
                        <span className="video-timestamp">{formatLocalDate(post.createdAt)}</span>
                        <div className="post-badges">
                          {post.adminPinned && <span className="post-badge pinned">Pinned</span>}
                          {post.promoted && <span className="post-badge promoted">Promoted</span>}
                          {post.sponsoredSlot && <span className="post-badge sponsored">Sponsored</span>}
                          {post.contentWarning?.enabled && <span className="post-badge warning">Content warning</span>}
                        </div>
                      </div>
                    </div>
                    <p className="video-caption">{post.text}</p>
                    <div className="post-moderation">
                      <button aria-label="Report post" onClick={() => handleReportHide(post._id)}>Report</button>
                      <button aria-label="Hide post" onClick={() => handleHidePost(post._id)}>Hide</button>
                      <button aria-label="Block user" onClick={() => handleBlockUserFromPost(post._id)}>Block user</button>
                      <button aria-label="Share post externally" onClick={() => handleSharePost(post._id)}>Share</button>
                      {(() => {
                        try {
                          const token = localStorage.getItem('token');
                          const payload = token ? JSON.parse(atob(token.split('.')[1])) : null;
                          if (payload && (payload.role === 'admin' || payload.isAdmin)) {
                            return post.promoted ? (
                              <button onClick={() => handleUnpromote(post._id)}>Unpromote</button>
                            ) : (
                              <button onClick={() => handlePromote(post._id)}>Promote</button>
                            );
                          }
                        } catch (e) { }
                        return null;
                      })()}
                      {post.user && post.user._id && (function(){
                        try {
                          const token = localStorage.getItem('token');
                          const payload = token ? JSON.parse(atob(token.split('.')[1])) : null;
                          if (payload && payload.userId === post.user._id) {
                            return <button onClick={() => openEditPost(post)}>Edit</button>;
                          }
                        } catch (e) { }
                        return null;
                      })()}
                    </div>
                    <Reactions post={post} onReact={handleReact} />
                    <Comments post={post} onAddComment={handleAddComment} onEditComment={handleEditComment} onDeleteComment={handleDeleteComment} />
                  </div>
                </div>
              ) : (
                <div key={post._id} data-post-id={post._id} className="post-card" tabIndex={0} aria-selected={isFocused} onFocus={() => setFocusedIndex(idx)}>
                  <div className="post-header">
                    <img src={post.user.profilePicture} alt="User" className="post-avatar" />
                    <div className="post-user-info">
                      <div className="post-username-container">
                        <span className="post-username">{post.user.username}</span>
                        {post.user.verified && <FyHiveVerifyBadge size={16} />}
                      </div>
                      <span className="post-timestamp">{formatLocalDate(post.createdAt)}</span>
                      <div className="post-badges">
                        {post.adminPinned && <span className="post-badge pinned">Pinned</span>}
                        {post.promoted && <span className="post-badge promoted">Promoted</span>}
                        {post.sponsoredSlot && <span className="post-badge sponsored">Sponsored</span>}
                        {post.contentWarning?.enabled && <span className="post-badge warning">Content warning</span>}
                      </div>
                    </div>
                  </div>
                  <div className="post-content">
                    <p>{post.text}</p>
                    {post.files && post.files.length > 0 && (
                      <div className="post-media">
                        {post.files.filter(f => f.mediaType === 'image').length > 1 ? (
                          <ImageCarousel images={post.files.filter(f => f.mediaType === 'image').map(f => `http://localhost:5000/${f.path}`)} />
                        ) : (
                          post.files.map((file, index) => (
                            <img key={index} src={`http://localhost:5000/${file.path}`} alt={`Post media ${index + 1}`} className="post-image" loading="lazy" />
                          ))
                        )}
                      </div>
                    )}
                  </div>
                    <div className="post-actions">
                    {post.user?._id === currentUserId && (
                      <div className="post-insights">
                        <span className="insight-pill">Views {post.views ?? Math.floor((post.likes?.length || 0) * 12 + (post.comments?.length || 0) * 6)}</span>
                        <span className="insight-pill">Shares {post.shares ?? Math.floor((post.likes?.length || 0) / 2)}</span>
                      </div>
                    )}
                    <Reactions post={post} onReact={handleReact} />
                    <button className="action-btn toggle-comments" aria-label="Open comments">
                      <MessageCircle size={16} />
                      <span>{post.comments?.length || 0}</span>
                    </button>
                    <button className="action-btn" aria-label="Save post" onClick={() => openBookmarkManager(post._id)}>
                      <Bookmark size={16} className={post.isSaved ? 'active' : ''} />
                      <span>{post.saves?.length || 0}</span>
                    </button>
                    <button className="action-btn danger" aria-label="Report post" onClick={() => handleReportHide(post._id)}>Report</button>
                    <button className="action-btn" aria-label="Hide post" onClick={() => handleHidePost(post._id)}>Hide</button>
                    <button className="action-btn" aria-label="Block this user" onClick={() => handleBlockUserFromPost(post._id)}>Block</button>
                    <button className="action-btn" aria-label="Share post externally" onClick={() => handleSharePost(post._id)}>Share</button>
                    {(() => {
                      try {
                        const token = localStorage.getItem('token');
                        const payload = token ? JSON.parse(atob(token.split('.')[1])) : null;
                        if (payload && (payload.role === 'admin' || payload.isAdmin)) {
                          return post.promoted ? (
                            <button className="action-btn" onClick={() => handleUnpromote(post._id)}>Unpromote</button>
                          ) : (
                            <button className="action-btn" onClick={() => handlePromote(post._id)}>Promote</button>
                          );
                        }
                      } catch (e) {}
                      return null;
                    })()}
                    {post.user && post.user._id && (function(){
                      try {
                        const token = localStorage.getItem('token');
                        const payload = token ? JSON.parse(atob(token.split('.')[1])) : null;
                        if (payload && payload.userId === post.user._id) {
                          return <button className="action-btn" onClick={() => openEditPost(post)}>Edit</button>;
                        }
                      } catch (e) { }
                      return null;
                    })()}
                    <Comments post={post} onAddComment={handleAddComment} onEditComment={handleEditComment} onDeleteComment={handleDeleteComment} />
                  </div>
                </div>
              );
            })}
            {loadingMore && <div className="loading-more">Loading more...</div>}
            <button className="load-more-btn" onClick={handleLoadMore}>Load more</button>
          </div>
        </div>
        </div>
        <aside className="feed-rightbar">
          <div className="rightbar-sticky">
            <section className="highlights highlights-right">
              <div className="section-header">
                <div className="section-title">
                  <Flame size={16} />
                  Today&apos;s highlights
                </div>
                <span className="section-subtitle">Top posts from the last 24 hours</span>
              </div>
              {highlights.length ? (
                <div className="highlights-track">
                  {highlights.map(post => (
                    <button
                      key={`right-${post._id}`}
                      className="highlight-card"
                      onClick={() => {
                        const el = postsContainerRef.current?.querySelector(`[data-post-id='${post._id}']`);
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                    >
                      <div className="highlight-user">
                        <img src={post.user?.profilePicture || '../pictures/fyhive mascot.jpeg'} alt="" />
                        <div>
                          <span className="highlight-username">{post.user?.username || 'User'}</span>
                          <span className="highlight-meta">{new Date(post.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <p className="highlight-text">
                        {post.text?.length > 120 ? `${post.text.slice(0, 120)}...` : post.text}
                      </p>
                      <div className="highlight-stats">
                        <span>❤ {post.likes?.length || 0}</span>
                        <span>💬 {post.comments?.length || 0}</span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="highlights-empty">No highlights yet. Check back soon.</div>
              )}
            </section>

            <section className="composer-teaser">
              <div className="teaser-header">
                <div className="teaser-title">What&apos;s on your mind?</div>
                {draftText.trim() && <span className="teaser-badge">Draft saved</span>}
              </div>
              <textarea
                className="teaser-textarea"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Share an update with your community..."
                maxLength={1000}
              />
              <div className="teaser-actions">
                <button className="teaser-btn" onClick={handleOpenComposerFromTeaser}>
                  Continue composing
                </button>
              </div>
            </section>

            <section className="privacy-controls-card">
              <div className="teaser-header">
                <div className="teaser-title">Privacy controls</div>
              </div>
              <input
                className="teaser-textarea"
                value={mutedKeywordsInput}
                onChange={(e) => setMutedKeywordsInput(e.target.value)}
                placeholder="Mute keywords (comma-separated)"
                aria-label="Muted keywords"
              />
              <label className="privacy-optout">
                <input type="checkbox" checked={adOptOut} onChange={(e) => setAdOptOut(e.target.checked)} />
                <span>Opt out of personalized ads</span>
              </label>
              <div className="teaser-actions">
                <button className="teaser-btn" onClick={handleSavePrivacyControls}>Save privacy</button>
              </div>
            </section>

            <div className="create-post-section">
              <div className="top-actions">
                <button className="create-post-btn" onClick={handleCreatePost}><Plus size={20} />{t('feed.createPost')}</button>
                <button className="create-post-btn secondary" onClick={handleInlineComposer}><Plus size={14} />Compose</button>
              </div>
              <Filters filter={filter} onChange={handleFilterChange} topics={["Announcements","Tech","Design"]} />
              {showComposerInline && (
                <Composer
                  initialText={draftText}
                  onSubmit={handleComposerSubmit}
                  onCancel={() => setShowComposerInline(false)}
                />
              )}
            </div>
          </div>
        </aside>
      </div>

      {showCreatePostModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('feed.createNewPost')}</h2>
              <button className="close-btn" onClick={handleCloseModal}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              {editingPost ? (
                <Composer
                  initialText={editingPost.text}
                  initialFiles={editingPost.initialFiles}
                  editMode={true}
                  onCancel={closeEditPost}
                  onSubmit={async ({ text, files, removeInitialIndexes }) => {
                    // update text
                    await handleEditPost(editingPost.id, text);
                    // update files if needed
                    if ((files && files.length) || (removeInitialIndexes && removeInitialIndexes.length)) {
                      const token = localStorage.getItem('token');
                      const fd = new FormData();
                      if (files && files.length) files.forEach(f => fd.append('files', f));
                      fd.append('removeIndexes', JSON.stringify(removeInitialIndexes || []));
                      await fetch(`http://localhost:5000/api/posts/${editingPost.id}/files`, { method: 'PUT', headers: { 'Authorization': `Bearer ${token}` }, body: fd });
                    }
                    // refresh posts locally by refetching first page
                    setLoading(true);
                    pageRef.current = 1;
                    const token = localStorage.getItem('token');
                    const res = await fetch(`http://localhost:5000/api/posts?filter=${filter}`, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (res.ok) setPosts(await res.json());
                    setLoading(false);
                    closeEditPost();
                  }}
                />
              ) : (
                <>
                  <textarea
                    className="post-textarea"
                    placeholder={t('feed.placeholder')}
                    name="text"
                    value={postForm.text}
                    onChange={handlePostInputChange}
                    maxLength={500}
                  />
                  <div className="file-upload-section">
                    <label className="upload-btn">
                      <Upload size={20} />
                      {t('feed.addMedia')}
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>
                  {postForm.files.length > 0 && (
                    <div className="file-preview">
                      {postForm.files.map((file, index) => (
                        <div key={index} className="file-item">
                          <span>{file.name}</span>
                          <button
                            className="remove-file-btn"
                            onClick={() => handleRemoveFile(index)}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            {!editingPost && (
              <div className="modal-footer">
                <button className="cancel-btn" onClick={handleCloseModal}>
                  {t('common.cancel')}
                </button>
                <button
                  className="submit-btn"
                  onClick={handleSubmitPost}
                  disabled={!postForm.text.trim() && postForm.files.length === 0}
                >
                  {t('feed.post')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {bookmarkFor && (
        <div className="modal-overlay" onClick={closeBookmarkManager}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <BookmarkManager postId={bookmarkFor} onClose={closeBookmarkManager} onSaved={handleBookmarkSaved} />
          </div>
        </div>
      )}

      {showBackToTop && (
        <button className="back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">
          <ArrowUp size={18} />
        </button>
      )}
    </div>
  );
};

export default Feed;
