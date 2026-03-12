import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Send, Search, MoreVertical, Phone, Video, Image, Smile, Pin, Paperclip, X, Flame, Shield, Clock3, RotateCcw, Trophy, Sparkles } from 'lucide-react';
import { useLanguage } from '../src/LanguageContext.jsx';
import Navbar from './Navbar.jsx';
import './Messages.css';

const API = '/api/messages';

const Messages = () => {
  const location = useLocation();
  const { t } = useLanguage();
  const token = localStorage.getItem('token');
  const [conversations, setConversations] = useState([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [threadStatus, setThreadStatus] = useState('accepted');
  const [buzz, setBuzz] = useState({ days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
  const [storyData, setStoryData] = useState({ mine: null, stories: [] });
  const [uploadingStory, setUploadingStory] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [seasonalSkin, setSeasonalSkin] = useState('');
  const [hives, setHives] = useState([]);
  const [showHiveComposer, setShowHiveComposer] = useState(false);
  const [hiveName, setHiveName] = useState('');
  const [hiveMembers, setHiveMembers] = useState([]);
  const [activeStory, setActiveStory] = useState(null);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [showBuzzGuide, setShowBuzzGuide] = useState(false);
  const [openMessageMenuId, setOpenMessageMenuId] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, messageId: null });
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeTab, setActiveTab] = useState('chats');
  const [error, setError] = useState('');
  const chatMessagesRef = useRef(null);
  const fileInputRef = useRef(null);
  const storyInputRef = useRef(null);
  const pressTimerRef = useRef(null);

  const authHeaders = {
    Authorization: `Bearer ${token}`
  };
  const notifyUnreadUpdated = () => {
    window.dispatchEvent(new Event('fyhive:messages-unread-updated'));
  };
  const markConversationAsRead = async (conversationId) => {
    if (!conversationId || String(conversationId).startsWith('new-')) return;
    try {
      await fetch(`${API}/conversations/${conversationId}/read`, {
        method: 'POST',
        headers: authHeaders
      });
      notifyUnreadUpdated();
    } catch {
      // no-op
    }
  };
  const messageCacheKey = (threadId) => `fyhive_messages_cache_${threadId}`;

  const readCachedMessages = (threadId) => {
    if (!threadId) return [];
    try {
      const raw = localStorage.getItem(messageCacheKey(threadId));
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeCachedMessages = (threadId, nextMessages) => {
    if (!threadId) return;
    try {
      const safeMessages = Array.isArray(nextMessages) ? nextMessages.slice(-120) : [];
      localStorage.setItem(messageCacheKey(threadId), JSON.stringify(safeMessages));
    } catch {
      // no-op
    }
  };

  const toMediaUrl = (value) => {
    if (!value) return '';
    if (value.startsWith('http')) return value;
    return `http://localhost:5000${value.startsWith('/') ? value : `/${value}`}`;
  };

  const loadConversations = async () => {
    if (!token) return;
    const response = await fetch(`${API}/conversations`, { headers: authHeaders });
    if (!response.ok) throw new Error(t('messages.fetchConversationsError'));
    const data = await response.json();
    setConversations(Array.isArray(data) ? data : []);
  };

  const loadFollowingUsers = async () => {
    if (!token) return;
    const response = await fetch(`${API}/following`, { headers: authHeaders });
    if (!response.ok) throw new Error(t('messages.fetchFollowingError'));
    const data = await response.json();
    setFollowingUsers(Array.isArray(data) ? data : []);
  };

  const loadStories = async () => {
    if (!token) return;
    const response = await fetch(`${API}/stories`, { headers: authHeaders });
    if (!response.ok) throw new Error(t('messages.fetchStoriesError'));
    const data = await response.json();
    setStoryData({
      mine: data?.mine || null,
      stories: Array.isArray(data?.stories) ? data.stories : []
    });
  };

  const loadBuzzLeaderboard = async () => {
    if (!token) return;
    const response = await fetch(`${API}/buzz/leaderboard`, { headers: authHeaders });
    if (!response.ok) throw new Error(t('messages.fetchLeaderboardError'));
    const data = await response.json();
    setLeaderboard(Array.isArray(data) ? data : []);
  };

  const loadSeasonalSkin = async () => {
    if (!token) return;
    const response = await fetch(`${API}/buzz/skins`, { headers: authHeaders });
    if (!response.ok) throw new Error(t('messages.fetchSeasonalError'));
    const data = await response.json();
    setSeasonalSkin(data?.activeSeasonalSkin || '');
  };

  const loadHives = async () => {
    if (!token) return;
    const response = await fetch(`${API}/hives`, { headers: authHeaders });
    if (!response.ok) throw new Error(t('messages.fetchHivesError'));
    const data = await response.json();
    setHives(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    const loadInitial = async () => {
      try {
        setLoadingConversations(true);
        await Promise.all([
          loadConversations(),
          loadFollowingUsers(),
          loadStories(),
          loadBuzzLeaderboard(),
          loadSeasonalSkin(),
          loadHives()
        ]);
      } catch (err) {
        setError(err.message || t('messages.unableToLoad'));
      } finally {
        setLoadingConversations(false);
      }
    };
    loadInitial();
  }, [token]);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!followingUsers.length) return;
    const params = new URLSearchParams(location.search);
    const userId = params.get('userId');
    if (!userId) return;

    const existing = conversations.find((c) => c.user?.id?.toString() === userId.toString());
    if (existing) {
      setSelectedConversation(existing);
      setBuzz(existing.buzz || { days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
      return;
    }
    const followedUser = followingUsers.find((u) => u.id?.toString() === userId.toString());
    if (followedUser) {
      setSelectedConversation({
        id: `new-${followedUser.id}`,
        isNew: true,
        pinned: false,
        status: 'pending',
        user: {
          id: followedUser.id,
          username: followedUser.username,
          avatar: followedUser.avatar,
          verified: followedUser.verified,
          isOnline: false
        },
        lastMessage: '',
        timestamp: new Date().toISOString(),
        unreadCount: 0
      });
      setMessages([]);
      setThreadStatus('pending');
      setBuzz({ days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
    }
  }, [location.search, followingUsers, conversations]);

  useEffect(() => {
    const loadThreadMessages = async () => {
      if (!selectedConversation || selectedConversation.isNew) return;
      if (selectedConversation.status === 'pending') {
        setThreadStatus('pending');
        setMessages(readCachedMessages(selectedConversation.id));
        return;
      }
      try {
        setLoadingMessages(true);
        const response = await fetch(`${API}/conversations/${selectedConversation.id}/messages`, { headers: authHeaders });
        if (response.status === 403) {
          // Some pending/restricted threads are not readable yet.
          setThreadStatus(selectedConversation.status || 'pending');
          setMessages(readCachedMessages(selectedConversation.id));
          return;
        }
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error || t('messages.fetchMessagesError'));
        }
        const data = await response.json();
        setThreadStatus(data.threadStatus || 'accepted');
        setBuzz(data.buzz || { days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
        const serverMessages = Array.isArray(data.messages) ? data.messages : [];
        setMessages(serverMessages);
        writeCachedMessages(selectedConversation.id, serverMessages);
        notifyUnreadUpdated();
      } catch (err) {
        const cached = readCachedMessages(selectedConversation?.id);
        if (cached.length) {
          setMessages(cached);
          notifyUnreadUpdated();
          return;
        }
        setError(err.message || 'Failed to load messages');
      } finally {
        setLoadingMessages(false);
      }
    };
    loadThreadMessages();
  }, [selectedConversation]);

  useEffect(() => {
    if (!selectedConversation?.id) return;
    setConversations((prev) => prev.map((item) => (
      item.id === selectedConversation.id ? { ...item, unreadCount: 0 } : item
    )));
    markConversationAsRead(selectedConversation.id);
    notifyUnreadUpdated();
  }, [selectedConversation?.id]);

  useEffect(() => {
    const markViewed = async () => {
      const current = activeStory
        ? ((activeStory.stories || [activeStory.latestStory || null])[activeStoryIndex] || null)
        : null;
      if (!current?.id || activeStory?.isMine) return;
      try {
        await fetch(`${API}/stories/${current.id}/view`, {
          method: 'POST',
          headers: authHeaders
        });
      } catch {
        // no-op
      }
    };
    markViewed();
  }, [activeStory?.user?.id, activeStoryIndex]);

  const handleAddAttachments = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const mapped = files.map((file, idx) => ({
      id: `${file.name}-${file.lastModified}-${idx}`,
      name: file.name,
      type: file.type?.startsWith('image/') ? 'image' : 'file',
      file,
      objectUrl: file.type?.startsWith('image/'),
      url: file.type?.startsWith('image/') ? URL.createObjectURL(file) : ''
    }));
    setAttachments((prev) => [...prev, ...mapped]);
  };

  const handleRemoveAttachment = (id) => {
    setAttachments((prev) => {
      const next = prev.filter((att) => att.id !== id);
      const removed = prev.find((att) => att.id === id);
      if (removed?.objectUrl && removed?.url) URL.revokeObjectURL(removed.url);
      return next;
    });
  };

  const handleTogglePin = async (conversationId) => {
    try {
      const response = await fetch(`${API}/conversations/${conversationId}/pin`, {
        method: 'POST',
        headers: authHeaders
      });
      if (!response.ok) throw new Error('Failed to update pinned state');
      const data = await response.json();
      setConversations((prev) => prev.map((c) => (
        c.id === conversationId ? { ...c, pinned: !!data.pinned } : c
      )));
      if (selectedConversation?.id === conversationId) {
        setSelectedConversation((prev) => ({ ...prev, pinned: !!data.pinned }));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedConversation) return;
    if (!newMessage.trim() && attachments.length === 0) return;

    try {
      const formData = new FormData();
      formData.append('text', newMessage.trim());
      attachments.forEach((att) => formData.append('files', att.file));

      if (selectedConversation.isNew) {
        const response = await fetch(`${API}/start/${selectedConversation.user.id}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || 'Failed to start conversation');

        await loadConversations();
        const refreshed = await fetch(`${API}/conversations`, { headers: authHeaders }).then((r) => r.json());
        const found = (refreshed || []).find((c) => c.id.toString() === payload.threadId.toString())
          || (refreshed || []).find((c) => c.user?.id?.toString() === selectedConversation.user.id?.toString());
        if (found) {
          setSelectedConversation(found);
          setBuzz(found.buzz || payload.buzz || { days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
        }
      } else {
        const response = await fetch(`${API}/conversations/${selectedConversation.id}/messages`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || 'Failed to send message');

        setMessages((prev) => {
          const next = [...prev, {
            ...payload,
            attachments: (payload.attachments || []).map((a) => ({ ...a, url: toMediaUrl(a.url) }))
          }];
          writeCachedMessages(selectedConversation.id, next);
          return next;
        });
        setConversations((prev) => prev.map((conv) => (
          conv.id === selectedConversation.id
            ? { ...conv, lastMessage: newMessage.trim() || `Attachment (${attachments.length})`, timestamp: new Date().toISOString(), buzz: payload.buzz || conv.buzz }
            : conv
        )));
        if (payload.buzz) setBuzz(payload.buzz);
      }

      setNewMessage('');
      attachments.forEach((att) => {
        if (att.objectUrl && att.url) URL.revokeObjectURL(att.url);
      });
      setAttachments([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setShowEmojiPicker(false);
    } catch (err) {
      setError(err.message || 'Failed to send message');
    }
  };

  const formatTime = (date) => {
    const now = new Date();
    const at = new Date(date);
    const diff = now - at;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return at.toLocaleDateString();
  };

  const startCall = (mode) => {
    if (!selectedConversation) return;
    const room = `fyhive-${selectedConversation.id || selectedConversation.user.id}`.replace(/[^a-zA-Z0-9-]/g, '');
    const options = mode === 'audio' ? '#config.startWithVideoMuted=true' : '';
    window.open(`https://meet.jit.si/${room}${options}`, '_blank', 'noopener,noreferrer');
  };
  const emojiOptions = ['😀', '😂', '😍', '🥳', '🔥', '🐝', '❤️', '👍', '👏', '🎉', '😭', '😎'];

  const handleAddEmoji = (emoji) => {
    setNewMessage((prev) => `${prev}${emoji}`);
    setShowEmojiPicker(false);
  };

  const handleReactToMessage = async (messageId, emoji = '🐝') => {
    if (!selectedConversation || selectedConversation.isNew) return;
    try {
      const response = await fetch(`${API}/conversations/${selectedConversation.id}/messages/${messageId}/react`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ emoji })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Failed to react');

      setMessages((prev) => prev.map((msg) => (
        msg.id === messageId ? { ...msg, reactions: payload.reactions || [] } : msg
      )));
      if (payload.buzz) {
        setBuzz(payload.buzz);
        setConversations((prev) => prev.map((conv) => (
          conv.id === selectedConversation.id ? { ...conv, buzz: payload.buzz } : conv
        )));
      }
    } catch (err) {
      setError(err.message || 'Failed to react to message');
    }
  };

  const openDeleteDialog = (messageId) => {
    setOpenMessageMenuId(null);
    setDeleteDialog({ open: true, messageId });
  };

  const closeDeleteDialog = () => {
    setDeleteDialog({ open: false, messageId: null });
  };

  const handleDeleteMessage = async (messageId, scope = 'everyone') => {
    if (!selectedConversation || selectedConversation.isNew) return;
    try {
      const response = await fetch(`${API}/conversations/${selectedConversation.id}/messages/${messageId}?scope=${encodeURIComponent(scope)}`, {
        method: 'DELETE',
        headers: authHeaders
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Failed to delete message');

      if (scope === 'me') {
        setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
      } else {
        setMessages((prev) => prev.map((msg) => (
          msg.id === messageId
            ? {
              ...msg,
              text: payload.text || 'This user has deleted the message',
              isDeleted: true,
              deletedAt: payload.deletedAt || new Date().toISOString(),
              attachments: [],
              reactions: []
            }
            : msg
        )));
        setConversations((prev) => prev.map((conv) => (
          conv.id === selectedConversation.id
            ? { ...conv, lastMessage: payload.threadLastMessage || 'This user has deleted the message' }
            : conv
        )));
      }
      setOpenMessageMenuId(null);
      closeDeleteDialog();
    } catch (err) {
      setError(err.message || 'Failed to delete message');
    }
  };

  const clearPressTimer = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const handleMessagePressStart = (msg, isMe) => {
    if (!isMe || msg.isDeleted) return;
    clearPressTimer();
    pressTimerRef.current = setTimeout(() => {
      setOpenMessageMenuId(msg.id);
    }, 420);
  };

  const handleMessagePressEnd = () => {
    clearPressTimer();
  };

  useEffect(() => () => clearPressTimer(), []);

  const handleStoryUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploadingStory(true);
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${API}/stories`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Failed to upload story');
      await loadStories();
    } catch (err) {
      setError(err.message || 'Failed to upload story');
    } finally {
      setUploadingStory(false);
      if (storyInputRef.current) storyInputRef.current.value = '';
    }
  };

  const openStoryViewer = (storyItem, isMine = false) => {
    setActiveStory({ ...storyItem, isMine });
    setActiveStoryIndex(0);
  };

  const closeStoryViewer = () => {
    setActiveStory(null);
    setActiveStoryIndex(0);
  };

  const getActiveStoryEntry = () => {
    if (!activeStory) return null;
    if (Array.isArray(activeStory.stories) && activeStory.stories.length) {
      return activeStory.stories[Math.min(activeStoryIndex, activeStory.stories.length - 1)] || null;
    }
    return activeStory.latestStory || null;
  };

  const handleLikeStory = async () => {
    const currentStory = getActiveStoryEntry();
    if (!currentStory?.id) return;
    try {
      const response = await fetch(`${API}/stories/${currentStory.id}/like`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Failed to like story');
      setActiveStory((prev) => ({
        ...prev,
        stories: (prev.stories || []).map((s, idx) => (
          idx === activeStoryIndex ? { ...s, likesCount: payload.likesCount, likedByMe: payload.liked } : s
        )),
        latestStory: activeStoryIndex === 0
          ? { ...(prev.latestStory || {}), likesCount: payload.likesCount, likedByMe: payload.liked }
          : prev.latestStory
      }));
      await loadStories();
    } catch (err) {
      setError(err.message || 'Failed to like story');
    }
  };

  const handleReshareStory = async () => {
    const currentStory = getActiveStoryEntry();
    if (!currentStory?.id) return;
    try {
      const response = await fetch(`${API}/stories/${currentStory.id}/reshare`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Failed to reshare story');
      await loadStories();
      setError('Story reshared to your story feed.');
    } catch (err) {
      setError(err.message || 'Failed to reshare story');
    }
  };
  const handleCreateHive = async () => {
    try {
      if (hiveMembers.length < 2) {
        setError('Select at least 2 members to create a Hive Circle (3-5 total).');
        return;
      }
      const response = await fetch(`${API}/hives`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: hiveName.trim(),
          participantIds: hiveMembers
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Failed to create Hive Circle');
      setHiveName('');
      setHiveMembers([]);
      setShowHiveComposer(false);
      await Promise.all([loadConversations(), loadHives(), loadBuzzLeaderboard()]);
    } catch (err) {
      setError(err.message || 'Failed to create Hive Circle');
    }
  };

  const conversationMatchesQuery = (conv) => (
    conv.user?.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredConversations = conversations.filter(conversationMatchesQuery);
  const sortedConversations = [...filteredConversations].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });
  const pinnedConversations = sortedConversations.filter((conv) => conv.pinned);
  const unpinnedConversations = sortedConversations.filter((conv) => !conv.pinned);

  const conversationUserIds = new Set(conversations.map((c) => c.user?.id?.toString()));
  const followCandidates = followingUsers
    .filter((u) => !conversationUserIds.has(u.id?.toString()))
    .filter((u) => u.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const activeStoryEntries = activeStory
    ? (Array.isArray(activeStory.stories) && activeStory.stories.length
      ? activeStory.stories
      : [activeStory.latestStory].filter(Boolean))
    : [];
  const currentStoryEntry = activeStoryEntries[activeStoryIndex] || activeStoryEntries[0] || null;
  const streakStatus = buzz.days > 0
    ? (buzz.missingParticipants?.length ? 'Ended' : 'Started')
    : 'Not started';
  const renderConversationStreak = (days) => {
    const safeDays = Number.isFinite(days) ? days : 0;
    if (safeDays <= 0) return null;
    return (
      <span className="conversation-streak" title={`Buzz streak: ${safeDays} day${safeDays === 1 ? '' : 's'}`}>
        <span className="streak-bee" aria-hidden="true">{'\u{1F41D}'}</span>
        <span className="streak-days">{safeDays}</span>
      </span>
    );
  };

  return (
    <div className="messages-page">
      <div className="honeycomb-overlay" aria-hidden="true" />
      <div className="honey-glow honey-glow-a" aria-hidden="true" />
      <div className="honey-glow honey-glow-b" aria-hidden="true" />
      <Navbar />
      <div className="messages-container">
        <div className="conversations-sidebar">
          <div className="conversations-header">
            <div className="conversations-header-top">
              <h1>Messages</h1>
              <button
                type="button"
                className="edit-btn"
                title="Create Hive Circle"
                onClick={() => setShowHiveComposer((v) => !v)}
              >
                <Sparkles size={16} />
              </button>
            </div>
            <div className="search-container">
              <Search className="search-icon" size={18} />
              <input
                type="text"
                placeholder="Search conversations..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="chat-tabs">
              <button
                type="button"
                className={`chat-tab ${activeTab === 'chats' ? 'active' : ''}`}
                onClick={() => setActiveTab('chats')}
              >
                Honey Chats
              </button>
              <button
                type="button"
                className={`chat-tab ${activeTab === 'hives' ? 'active' : ''}`}
                onClick={() => setActiveTab('hives')}
              >
                Hive Circles
              </button>
            </div>
            <div className="stories-strip">
              <input
                ref={storyInputRef}
                type="file"
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                style={{ display: 'none' }}
                onChange={handleStoryUpload}
              />
              <button
                type="button"
                className="story-item your-story"
                title="Add your story"
                onClick={() => storyInputRef.current?.click()}
                disabled={uploadingStory}
              >
                <span className={`story-avatar ${storyData.mine ? 'story-live-ring' : 'story-add-avatar'}`}>
                  {storyData.mine ? (
                    <img
                      src={toMediaUrl(storyData.mine.latestStory.url)}
                      alt="Your story"
                      onClick={(e) => {
                        e.stopPropagation();
                        openStoryViewer(storyData.mine, true);
                      }}
                    />
                  ) : '+'}
                </span>
                <span className="story-name">Your story</span>
              </button>
              {storyData.stories.map((item) => (
                <button
                  key={`story-${item.user.id}`}
                  type="button"
                  className="story-item"
                  title={`${item.user.username}'s story`}
                  onClick={() => openStoryViewer(item, false)}
                >
                  <span className="story-avatar story-live-ring">
                    <img src={toMediaUrl(item.user.avatar)} alt={item.user.username} />
                  </span>
                  <span className="story-name">{item.user.username}</span>
                </button>
              ))}
            </div>
            <div className="buzz-side-cards">
              <div className="seasonal-skin-card">
                <span className="label">Seasonal Bee</span>
                <strong>{seasonalSkin || 'Classic Bee'}</strong>
              </div>
              <button type="button" className="hive-create-toggle" onClick={() => setShowHiveComposer((v) => !v)}>
                {showHiveComposer ? 'Close Hive Builder' : 'Create Hive Circle'}
              </button>
              {showHiveComposer && (
                <div className="hive-builder">
                  <input
                    type="text"
                    className="hive-name-input"
                    placeholder="Hive name (optional)"
                    value={hiveName}
                    onChange={(e) => setHiveName(e.target.value)}
                  />
                  <div className="hive-member-list">
                    {followingUsers.slice(0, 12).map((u) => {
                      const checked = hiveMembers.includes(u.id);
                      return (
                        <label key={`hive-${u.id}`} className="hive-member-option">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setHiveMembers((prev) => {
                                if (e.target.checked) return [...prev, u.id].slice(0, 4);
                                return prev.filter((id) => id !== u.id);
                              });
                            }}
                          />
                          <span>{u.username}</span>
                        </label>
                      );
                    })}
                  </div>
                  <button type="button" className="hive-submit-btn" onClick={handleCreateHive}>
                    Create (3-5 members)
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="conversations-list">
            {loadingConversations ? (
              <div className="loading">{t('messages.loadingConversations')}</div>
            ) : (
              <>
                {activeTab === 'chats' && !!pinnedConversations.length && <div className="conversation-group-label">Pinned</div>}
                {activeTab === 'chats' && pinnedConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`conversation-item ${selectedConversation?.id === conv.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedConversation(conv);
                      setBuzz(conv.buzz || { days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
                      setConversations((prev) => prev.map((item) => (
                        item.id === conv.id ? { ...item, unreadCount: 0 } : item
                      )));
                      markConversationAsRead(conv.id);
                      notifyUnreadUpdated();
                    }}
                  >
                    <div className="conversation-avatar">
                      <img src={toMediaUrl(conv.user.avatar)} alt={conv.user.username} />
                      {conv.user.isOnline && <span className="online-indicator"></span>}
                    </div>
                    <div className="conversation-info">
                      <div className="conversation-header">
                        <div className="conversation-user-row">
                          <span className="conversation-username">{conv.user.username}</span>
                          {renderConversationStreak(conv.buzz?.days)}
                        </div>
                        <span className="conversation-time">{formatTime(conv.timestamp)}</span>
                      </div>
                      <div className="conversation-preview">
                        <p className="last-message">{conv.lastMessage || (conv.status === 'pending' ? 'Request pending approval' : 'No messages yet')}</p>
                        {!!conv.unreadCount && (
                          <span className="conversation-unread-badge">
                            {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`pin-chat-btn ${conv.pinned ? 'active' : ''}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleTogglePin(conv.id);
                      }}
                      title={conv.pinned ? 'Unpin chat' : 'Pin chat'}
                    >
                      <Pin size={14} />
                    </button>
                  </div>
                ))}

                {activeTab === 'chats' && !!unpinnedConversations.length && <div className="conversation-group-label">All chats</div>}
                {activeTab === 'chats' && unpinnedConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`conversation-item ${selectedConversation?.id === conv.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedConversation(conv);
                      setBuzz(conv.buzz || { days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
                      setConversations((prev) => prev.map((item) => (
                        item.id === conv.id ? { ...item, unreadCount: 0 } : item
                      )));
                      markConversationAsRead(conv.id);
                      notifyUnreadUpdated();
                    }}
                  >
                    <div className="conversation-avatar">
                      <img src={toMediaUrl(conv.user.avatar)} alt={conv.user.username} />
                      {conv.user.isOnline && <span className="online-indicator"></span>}
                    </div>
                    <div className="conversation-info">
                      <div className="conversation-header">
                        <div className="conversation-user-row">
                          <span className="conversation-username">{conv.user.username}</span>
                          {renderConversationStreak(conv.buzz?.days)}
                        </div>
                        <span className="conversation-time">{formatTime(conv.timestamp)}</span>
                      </div>
                      <div className="conversation-preview">
                        <p className="last-message">{conv.lastMessage || (conv.status === 'pending' ? 'Request pending approval' : 'No messages yet')}</p>
                        {!!conv.unreadCount && (
                          <span className="conversation-unread-badge">
                            {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`pin-chat-btn ${conv.pinned ? 'active' : ''}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleTogglePin(conv.id);
                      }}
                      title={conv.pinned ? 'Unpin chat' : 'Pin chat'}
                    >
                      <Pin size={14} />
                    </button>
                  </div>
                ))}

                {activeTab === 'chats' && !!followCandidates.length && <div className="conversation-group-label">Start new chat</div>}
                {activeTab === 'chats' && followCandidates.map((user) => (
                  <div
                    key={user.id}
                    className={`conversation-item ${selectedConversation?.isNew && selectedConversation?.user?.id === user.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedConversation({
                        id: `new-${user.id}`,
                        isNew: true,
                        pinned: false,
                        status: 'pending',
                        user: {
                          id: user.id,
                          username: user.username,
                          avatar: user.avatar,
                          verified: user.verified,
                          isOnline: false
                        },
                        lastMessage: '',
                        timestamp: new Date().toISOString(),
                        unreadCount: 0
                      });
                      setMessages([]);
                      setThreadStatus('pending');
                      setBuzz({ days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
                    }}
                  >
                    <div className="conversation-avatar">
                      <img src={toMediaUrl(user.avatar)} alt={user.username} />
                    </div>
                    <div className="conversation-info">
                      <div className="conversation-header">
                        <span className="conversation-username">{user.username}</span>
                      </div>
                      <div className="conversation-preview">
                        <p className="last-message">You follow this user. Send a first message request.</p>
                      </div>
                    </div>
                  </div>
                ))}

                {activeTab === 'chats' && !pinnedConversations.length && !unpinnedConversations.length && !followCandidates.length && (
                  <div className="no-conversations">
                    <p>No conversations yet</p>
                  </div>
                )}
                {activeTab === 'hives' && !!hives.length && (
                  <>
                    <div className="conversation-group-label">Hive circles</div>
                    {hives.slice(0, 4).map((hive) => (
                      <div
                        key={hive.id}
                        className={`conversation-item ${selectedConversation?.id === hive.id ? 'active' : ''}`}
                        onClick={() => {
                          const mapped = conversations.find((c) => c.id === hive.id);
                          if (mapped) {
                            setSelectedConversation(mapped);
                            setBuzz(mapped.buzz || { days: 0, level: 'new', shieldCount: 0, highestDays: 0 });
                          }
                        }}
                      >
                        <div className="conversation-avatar">
                          <img src="/default-avatar.png" alt={hive.name} />
                        </div>
                        <div className="conversation-info">
                          <div className="conversation-header">
                            <span className="conversation-username">{hive.name}</span>
                          </div>
                          <div className="conversation-preview">
                            <p className="last-message">{hive.memberCount} members · {hive.buzz?.days || 0} Buzz days</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
                {activeTab === 'hives' && !!leaderboard.length && (
                  <div className="buzz-leaderboard-card">
                    <div className="conversation-group-label">Buzz leaderboard</div>
                    {leaderboard.slice(0, 3).map((row) => (
                      <div key={`leader-${row.threadId}`} className="leaderboard-row">
                        <span>#{row.rank}</span>
                        <span className="leader-name">{row.isGroup ? row.groupName : row.participants?.map((p) => p.username).join(' & ')}</span>
                        <span>{row.days}d</span>
                      </div>
                    ))}
                  </div>
                )}
                {activeTab === 'hives' && !hives.length && (
                  <div className="no-conversations">
                    <p>No hive circles yet</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="chat-area">
          {selectedConversation ? (
            <>
              <div className="chat-header">
                {selectedConversation.isGroup ? (
                  <div className="chat-user-link">
                    <div className="chat-user-avatar">
                      <img src={toMediaUrl(selectedConversation.user.avatar)} alt={selectedConversation.user.username} />
                    </div>
                    <div className="chat-user-info">
                      <span className="chat-username">{selectedConversation.user.username}</span>
                      <span className="chat-status">Hive Circle</span>
                    </div>
                  </div>
                ) : (
                <Link to={`/profile/${selectedConversation.user.id}`} className="chat-user-link">
                  <div className="chat-user-avatar">
                    <img src={toMediaUrl(selectedConversation.user.avatar)} alt={selectedConversation.user.username} />
                    {selectedConversation.user.isOnline && <span className="online-indicator"></span>}
                  </div>
                  <div className="chat-user-info">
                    <span className="chat-username">{selectedConversation.user.username}</span>
                    <span className="chat-status">
                      {selectedConversation.isNew
                        ? 'Ready to send request'
                        : threadStatus === 'pending'
                          ? 'Waiting for acceptance'
                          : selectedConversation.user.isOnline ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </Link>
                )}
                <div className="chat-actions">
                  <button className="chat-action-btn" title="Voice call" onClick={() => startCall('audio')}>
                    <Phone size={20} />
                  </button>
                  <button className="chat-action-btn" title="Video call" onClick={() => startCall('video')}>
                    <Video size={20} />
                  </button>
                  <button className="chat-action-btn" title="More options">
                    <MoreVertical size={20} />
                  </button>
                </div>
              </div>
              <div className="buzz-banner">
                <div className="buzz-main">
                  Streak status: <strong>{streakStatus}</strong>
                  {buzz.days > 0 ? ` (${buzz.days} day${buzz.days === 1 ? '' : 's'})` : ''}
                </div>
              </div>

              <div className="chat-messages hive-chat-redesign" ref={chatMessagesRef} onClick={() => setOpenMessageMenuId(null)}>
                {loadingMessages ? (
                  <div className="loading">{t('messages.loadingMessages')}</div>
                ) : (
                  messages.map((msg, index) => {
                    const isMe = msg.senderId?.toString() === 'me' || msg.senderId?.toString() !== selectedConversation.user.id?.toString();
                    const currentDate = new Date(msg.timestamp);
                    const prevDate = index > 0 ? new Date(messages[index - 1].timestamp) : null;
                    const showDate = !prevDate || prevDate.toDateString() !== currentDate.toDateString();
                    return (
                      <React.Fragment key={msg.id}>
                        {showDate && (
                          <div className="date-separator">
                            <span>{currentDate.toLocaleDateString()}</span>
                          </div>
                        )}
                        <div className={`message ${isMe ? 'sent' : 'received'}`}>
                          {!isMe && (
                            <Link to={`/profile/${selectedConversation.user.id}`} className="message-avatar-link">
                              <img src={toMediaUrl(selectedConversation.user.avatar)} alt={selectedConversation.user.username} className="message-avatar" />
                            </Link>
                          )}
                          <div className="message-content">
                            <div
                              className="message-bubble"
                              onClick={(event) => {
                                if (!isMe || msg.isDeleted) return;
                                event.stopPropagation();
                                setOpenMessageMenuId((prev) => (prev === msg.id ? null : msg.id));
                              }}
                              onContextMenu={(event) => {
                                if (!isMe || msg.isDeleted) return;
                                event.preventDefault();
                                event.stopPropagation();
                                setOpenMessageMenuId(msg.id);
                              }}
                              onMouseDown={() => handleMessagePressStart(msg, isMe)}
                              onMouseUp={handleMessagePressEnd}
                              onMouseLeave={handleMessagePressEnd}
                              onTouchStart={() => handleMessagePressStart(msg, isMe)}
                              onTouchEnd={handleMessagePressEnd}
                            >
                              {!!msg.text && (
                                <p className={msg.isDeleted ? 'message-deleted-text' : ''}>{msg.text}</p>
                              )}
                              {!msg.isDeleted && !!msg.attachments?.length && (
                                <div className="message-attachments">
                                  {msg.attachments.map((attachment) => (
                                    <div key={attachment.id} className="message-attachment">
                                      {attachment.type === 'image' ? (
                                        <img src={toMediaUrl(attachment.url)} alt={attachment.name} className="message-attachment-image" />
                                      ) : (
                                        <a href={toMediaUrl(attachment.url)} target="_blank" rel="noreferrer" className="message-attachment-file">
                                          {attachment.name}
                                        </a>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            {!msg.isDeleted && (
                              <div className="message-reactions-row">
                                <button type="button" className="message-react-btn" onClick={() => handleReactToMessage(msg.id, '\u{1F41D}')}>
                                  {'\u{1F41D}'} {msg.reactions?.length || 0}
                                </button>
                              </div>
                            )}
                            <div className="message-info">
                              <span className="message-time">{currentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              {isMe && !msg.isDeleted && openMessageMenuId === msg.id && (
                                <div className="message-menu-wrap inline-open" onClick={(e) => e.stopPropagation()}>
                                  <div className="message-menu-dropdown">
                                    <button
                                      type="button"
                                      className="message-menu-item danger"
                                      onClick={() => openDeleteDialog(msg.id)}
                                    >
                                      Delete...
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
              </div>

              <form className="chat-input-area" onSubmit={handleSendMessage}>
                {!!attachments.length && (
                  <div className="attachment-preview-list">
                    {attachments.map((attachment) => (
                      <div key={attachment.id} className="attachment-preview-item">
                        {attachment.type === 'image' ? (
                          <img src={attachment.url} alt={attachment.name} className="attachment-preview-image" />
                        ) : (
                          <div className="attachment-preview-file">{attachment.name}</div>
                        )}
                        <button type="button" className="remove-attachment-btn" onClick={() => handleRemoveAttachment(attachment.id)}>
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="chat-input-row">
                  <button type="button" className="input-action-btn" title={t('messages.addAttachment')} onClick={() => fileInputRef.current?.click()}>
                    <Paperclip size={20} />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf,.doc,.docx,.txt"
                    multiple
                    style={{ display: 'none' }}
                    onChange={handleAddAttachments}
                  />
                  <button type="button" className="input-action-btn" title={t('messages.addImage')} onClick={() => fileInputRef.current?.click()}>
                    <Image size={20} />
                  </button>
                  <div className="emoji-picker-wrap">
                    <button
                      type="button"
                      className="input-action-btn"
                      title={t('messages.addEmoji')}
                      onClick={() => setShowEmojiPicker((prev) => !prev)}
                    >
                      <Smile size={20} />
                    </button>
                    {showEmojiPicker && (
                      <div className="emoji-picker-panel">
                        {emojiOptions.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            className="emoji-choice-btn"
                            onClick={() => handleAddEmoji(emoji)}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    className="message-input"
                    placeholder={selectedConversation.isNew ? t('messages.firstRequestPlaceholder') : t('messages.typeMessagePlaceholder')}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                  />
                  <button type="submit" className="send-btn" disabled={!newMessage.trim() && attachments.length === 0}>
                    <Send size={20} />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="no-chat-selected">
              <div className="no-chat-icon">...</div>
              <h2>{t('messages.selectConversation')}</h2>
              <p>{t('messages.chooseConversation')}</p>
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        className="buzz-guide-float-btn"
        onClick={() => setShowBuzzGuide(true)}
      >
        <Flame size={14} />
        {t('messages.buzzStreaks')}
      </button>
      {showBuzzGuide && (
        <div className="buzz-guide-overlay" onClick={() => setShowBuzzGuide(false)}>
          <aside className="buzz-guide-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="buzz-guide-drawer-header">
              <h3><Sparkles size={16} /> {t('messages.howBuzzWorks')}</h3>
              <button type="button" className="buzz-guide-close-btn" onClick={() => setShowBuzzGuide(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="buzz-guide-drawer-content">
              <div className="buzz-guide-step">
                <div className="buzz-guide-step-icon">
                  <Send size={16} />
                </div>
                <div>
                  <h4>Daily messages</h4>
                  <p>Every participant sends at least one message each day.</p>
                </div>
              </div>
              <div className="buzz-guide-step">
                <div className="buzz-guide-step-icon">
                  <Smile size={16} />
                </div>
                <div>
                  <h4>Daily reactions</h4>
                  <p>Every participant reacts to at least one message each day.</p>
                </div>
              </div>
              <div className="buzz-guide-step">
                <div className="buzz-guide-step-icon">
                  <Flame size={16} />
                </div>
                <div>
                  <h4>Streak gain</h4>
                  <p>When both rules are met, your Buzz streak increases by +1 day.</p>
                </div>
              </div>
              <div className="buzz-guide-step">
                <div className="buzz-guide-step-icon">
                  <Clock3 size={16} />
                </div>
                <div>
                  <h4>Grace window</h4>
                  <p>If missed, a 24-hour grace window activates after the first 24 hours.</p>
                </div>
              </div>
              <div className="buzz-guide-step">
                <div className="buzz-guide-step-icon">
                  <Shield size={16} />
                </div>
                <div>
                  <h4>Honey Shields</h4>
                  <p>Earn every 7 streak days, buy up to 3 max, and use to protect missed days.</p>
                </div>
              </div>
              <div className="buzz-guide-step">
                <div className="buzz-guide-step-icon">
                  <RotateCcw size={16} />
                </div>
                <div>
                  <h4>Reset condition</h4>
                  <p>If missed days are more than available shields, current streak resets to 0.</p>
                </div>
              </div>
              <div className="buzz-guide-step">
                <div className="buzz-guide-step-icon">
                  <Trophy size={16} />
                </div>
                <div>
                  <h4>Milestones</h4>
                  <p>Unlock levels at 3, 7, 14, 30, 90, 100, and 365 days.</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
      {activeStory && (
        <div className="story-viewer-overlay" onClick={closeStoryViewer}>
          <div className="story-viewer-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="story-viewer-close" onClick={closeStoryViewer}>×</button>
            <div className="story-viewer-header">
              <img src={toMediaUrl(activeStory.user.avatar)} alt={activeStory.user.username} className="story-viewer-avatar" />
              <div>
                <strong>{activeStory.user.username}</strong>
                <div>{currentStoryEntry ? new Date(currentStoryEntry.createdAt).toLocaleString() : ''}</div>
              </div>
            </div>
            {!!activeStoryEntries.length && (
              <div className="story-progress-bar-wrap">
                {activeStoryEntries.map((item, idx) => (
                  <span key={`seg-${item.id || idx}`} className={`story-progress-seg ${idx <= activeStoryIndex ? 'active' : ''}`} />
                ))}
              </div>
            )}
            <div className="story-viewer-body">
              {currentStoryEntry?.type === 'text' ? (
                <div className="story-text-card" style={{ background: currentStoryEntry.backgroundColor || '#1f1725' }}>
                  <p>{currentStoryEntry.textContent || currentStoryEntry.caption || 'Status update'}</p>
                  {!!currentStoryEntry.linkUrl && <a href={currentStoryEntry.linkUrl} target="_blank" rel="noreferrer">{currentStoryEntry.linkUrl}</a>}
                </div>
              ) : currentStoryEntry?.type === 'video' ? (
                <video src={toMediaUrl(currentStoryEntry.url)} controls autoPlay playsInline className="story-viewer-media" />
              ) : currentStoryEntry?.type === 'voice' ? (
                <audio src={toMediaUrl(currentStoryEntry.url)} controls className="story-viewer-media" />
              ) : currentStoryEntry?.url ? (
                <img src={toMediaUrl(currentStoryEntry.url)} alt="story" className="story-viewer-media" />
              ) : (
                <div className="story-text-card"><p>{t('messages.noStoryPreview')}</p></div>
              )}
            </div>
            <div className="story-viewer-actions">
              <button type="button" className="story-action-btn" onClick={handleLikeStory}>
                {currentStoryEntry?.likedByMe ? 'Unlike' : 'Like'} ({currentStoryEntry?.likesCount || 0})
              </button>
              <button type="button" className="story-action-btn" onClick={handleReshareStory}>Reshare</button>
              <span className="story-meta">{t('messages.views')}: {currentStoryEntry?.viewCount || 0} · {t('messages.reshares')}: {currentStoryEntry?.resharesCount || 0}</span>
              {!!activeStoryEntries.length && (
                <>
                  <button type="button" className="story-action-btn" onClick={() => setActiveStoryIndex((idx) => Math.max(0, idx - 1))} disabled={activeStoryIndex <= 0}>{t('messages.prev')}</button>
                  <button type="button" className="story-action-btn" onClick={() => setActiveStoryIndex((idx) => Math.min(activeStoryEntries.length - 1, idx + 1))} disabled={activeStoryIndex >= activeStoryEntries.length - 1}>{t('messages.next')}</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {deleteDialog.open && (
        <div className="message-delete-overlay" onClick={closeDeleteDialog}>
          <div className="message-delete-modal" onClick={(e) => e.stopPropagation()}>
            <h4>Delete message?</h4>
            <p>Choose how you want to delete this message.</p>
            <div className="message-delete-actions">
              <button
                type="button"
                className="message-delete-btn secondary"
                onClick={() => handleDeleteMessage(deleteDialog.messageId, 'me')}
              >
                Delete for me
              </button>
              <button
                type="button"
                className="message-delete-btn danger"
                onClick={() => handleDeleteMessage(deleteDialog.messageId, 'everyone')}
              >
                Delete for everyone
              </button>
              <button type="button" className="message-delete-btn ghost" onClick={closeDeleteDialog}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {!!error && <div className="messages-error">{error}</div>}
    </div>
  );
};

export default Messages;







