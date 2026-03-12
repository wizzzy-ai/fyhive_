import React, { useState, useEffect } from 'react';
import { Upload, X } from 'lucide-react';

const Composer = ({ initialText = '', initialFiles = [], onSubmit, onCancel, editMode = false }) => {
  const [text, setText] = useState(initialText);
  const [files, setFiles] = useState([]);
  const [initialFileList, setInitialFileList] = useState(initialFiles || []);
  const originalInitialFiles = React.useRef(initialFiles || []);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');

  useEffect(() => {
    const draft = localStorage.getItem('composer-draft');
    if (draft && !initialText) setText(draft);
  }, [initialText]);

  useEffect(() => {
    const id = setTimeout(() => {
      if (text.trim()) localStorage.setItem('composer-draft', text);
    }, 500);
    return () => clearTimeout(id);
  }, [text]);

  // mention autocomplete
  useEffect(() => {
    let active = true;
    const m = text.slice(0, getCaretPosition()).match(/@([a-zA-Z0-9_\-]{1,30})$/);
    if (m) {
      const q = m[1];
      setMentionQuery(q);
      const fetchSuggestions = async () => {
        try {
          const token = localStorage.getItem('token');
          const res = await fetch(`http://localhost:5000/api/users?query=${encodeURIComponent(q)}`, { headers: { 'Authorization': `Bearer ${token}` } });
          if (!active) return;
          if (res.ok) setSuggestions(await res.json());
        } catch (err) { console.error(err); }
      };
      fetchSuggestions();
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
      setMentionQuery('');
    }
    return () => { active = false; };
  }, [text]);

  // helper to get textarea caret position
  const getCaretPosition = () => {
    const el = document.querySelector('.composer-textarea');
    if (!el) return text.length;
    return el.selectionStart || 0;
  };

  const handleFileChange = (e) => {
    setFiles(prev => [...prev, ...Array.from(e.target.files)]);
  };

  const handleRemoveFile = (index) => setFiles(prev => prev.filter((_, i) => i !== index));

  const handleRemoveInitialFile = (index) => setInitialFileList(prev => prev.filter((_, i) => i !== index));

  const handleSubmit = () => {
    if (!text.trim() && files.length === 0) return;
    const mentions = Array.from(new Set((text.match(/@([a-zA-Z0-9_\-]+)/g)||[]).map(m=>m.replace('@',''))));
    const hashtags = Array.from(new Set((text.match(/#([\w-]+)/g)||[]).map(h=>h.replace('#',''))));
    // compute removed indexes relative to original initial files
    const removedIndexes = originalInitialFiles.current.reduce((acc, f, idx) => {
      const still = initialFileList.find(x => x === f);
      if (!still) acc.push(idx);
      return acc;
    }, []);
    onSubmit({ text: text.trim(), files, mentions, hashtags, removeInitialIndexes: removedIndexes });
    setText('');
    setFiles([]);
    localStorage.removeItem('composer-draft');
  };

  const insertMention = (username) => {
    // replace last @query with @username 
    const caret = getCaretPosition();
    const before = text.slice(0, caret);
    const after = text.slice(caret);
    const newBefore = before.replace(/@([a-zA-Z0-9_\-]{1,30})$/, `@${username} `);
    const newText = newBefore + after;
    setText(newText);
    setShowSuggestions(false);
    setSuggestions([]);
    // focus textarea and set caret after inserted mention
    setTimeout(() => {
      const el = document.querySelector('.composer-textarea');
      if (el) el.focus();
    }, 0);
  };

  return (
    <div className="composer" role="form" aria-label="Create post">
      <textarea
        className="composer-textarea"
        value={text}
        placeholder="What's happening?"
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        aria-label="Post text"
      />

      <div className="composer-actions">
        <label className="upload-btn" aria-label="Attach media">
          <Upload size={18} />
          <input type="file" multiple accept="image/*,video/*" onChange={handleFileChange} style={{ display: 'none' }} aria-hidden="true" />
        </label>
        <div className="file-preview-inline">
          {initialFileList.map((f, i) => (
            <div key={`init-${i}`} className="file-chip">
              <span>{typeof f === 'string' ? f.split('/').pop() : f.name}</span>
              <button onClick={() => handleRemoveInitialFile(i)} className="remove-file">
                <X size={14} />
              </button>
            </div>
          ))}
          {files.map((f, i) => (
            <div key={i} className="file-chip">
              <span>{f.name}</span>
              <button onClick={() => handleRemoveFile(i)} className="remove-file">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
        {showSuggestions && suggestions.length > 0 && (
          <div className="mention-suggestions" role="listbox">
            {suggestions.map(s => (
              <div key={s.username} role="option" className="mention-item" onClick={() => insertMention(s.username)}>
                <img src={s.profilePicture || '/pictures/fyhive mascot.jpeg'} alt="" width="28" height="28" />
                <span>{s.username}</span>
              </div>
            ))}
          </div>
        )}
        <div className="composer-buttons">
          <button className="btn btn-cancel" onClick={onCancel} aria-label="Cancel">Cancel</button>
          <button className="btn btn-post" onClick={handleSubmit} disabled={!text.trim() && files.length === 0} aria-label="Post">Post</button>
        </div>
      </div>
    </div>
  );
};

export default Composer;
