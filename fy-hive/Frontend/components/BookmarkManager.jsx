import React, { useEffect, useState } from 'react';

const BookmarkManager = ({ postId, onClose, onSaved }) => {
  const [folders, setFolders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [newFolder, setNewFolder] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/bookmarks/folders', { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) setFolders(await res.json());
      } catch (err) { console.error(err); }
    })();
  }, []);

  const handleCreateFolder = async () => {
    if (!newFolder.trim()) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/bookmarks/folders', { method: 'POST', headers: { 'Content-Type':'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ name: newFolder.trim() }) });
      if (res.ok) {
        const f = await res.json();
        setFolders(prev => [f, ...prev]);
        setSelected(f._id || f.id);
        setNewFolder('');
      }
    } catch (err) { console.error(err); }
  };

  const handleSave = async () => {
    if (!selected) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/bookmarks/folders/${selected}/save`, { method: 'POST', headers: { 'Content-Type':'application/json','Authorization': `Bearer ${token}` }, body: JSON.stringify({ postId }) });
      if (res.ok) {
        onSaved && onSaved();
        onClose && onClose();
      }
    } catch (err) { console.error(err); }
  };

  return (
    <div className="bookmark-manager" role="dialog" aria-label="Save post to collection">
      <h4>Save to collection</h4>
      <div className="folders-list">
        {folders.map(f => (
          <label key={f._id || f.id} className="folder-item">
            <input type="radio" name="folder" checked={selected === (f._id || f.id)} onChange={() => setSelected(f._id || f.id)} />
            <span>{f.name}</span>
          </label>
        ))}
      </div>
      <div className="new-folder">
        <input placeholder="New folder" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
        <button onClick={handleCreateFolder}>Create</button>
      </div>
      <div className="bm-actions">
        <button onClick={onClose}>Cancel</button>
        <button onClick={handleSave} disabled={!selected}>Save</button>
      </div>
    </div>
  );
};

export default BookmarkManager;
