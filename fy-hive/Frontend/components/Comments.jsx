import React, { useState } from 'react';
import ConfirmDangerDialog from './ConfirmDangerDialog.jsx';
import { useToast } from './ToastSystem.jsx';

const Comments = ({ post, onAddComment, onEditComment, onDeleteComment }) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [pendingDeleteCommentId, setPendingDeleteCommentId] = useState(null);
  const toast = useToast();

  const handleSubmit = () => {
    if (!text.trim()) return;
    onAddComment(post._id, text.trim());
    setText('');
    toast.success('Comment posted.');
  };

  const startEdit = (c) => {
    setEditingId(c._id || c.id);
    setEditingText(c.text || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  const saveEdit = () => {
    if (!editingText.trim()) return;
    onEditComment && onEditComment(post._id, editingId, editingText.trim());
    cancelEdit();
    toast.success('Comment updated.');
  };

  const handleDelete = (cId) => {
    setPendingDeleteCommentId(cId);
  };

  return (
    <div className="comments" role="region" aria-label={`Comments for post ${post._id}`}>
      <button className="toggle-comments" aria-expanded={open} onClick={() => setOpen(v => !v)}>
        Comments ({post.comments?.length || 0})
      </button>
      {open && (
        <div className="comments-list">
          {(post.comments || []).map((c) => (
            <div key={c._id || c.id} className="comment-item" role="article" aria-label={`Comment by ${c.user?.username || 'user'}`}>
              <strong>{c.user?.username || 'User'}</strong>
              {editingId === (c._id || c.id) ? (
                <div>
                  <input aria-label="Edit comment" value={editingText} onChange={(e) => setEditingText(e.target.value)} />
                  <div className="comment-actions">
                    <button onClick={saveEdit}>Save</button>
                    <button onClick={cancelEdit}>Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="comment-text">{c.text}</span>
                  <div className="comment-actions">
                    {onEditComment && <button onClick={() => startEdit(c)}>Edit</button>}
                    {onDeleteComment && <button onClick={() => handleDelete(c._id || c.id)}>Delete</button>}
                  </div>
                </>
              )}
            </div>
          ))}

          <div className="comment-form">
            <input aria-label="Write a reply" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply..." />
            <button onClick={handleSubmit}>Reply</button>
          </div>
        </div>
      )}
      <ConfirmDangerDialog
        open={!!pendingDeleteCommentId}
        onClose={() => setPendingDeleteCommentId(null)}
        onConfirm={() => {
          if (!pendingDeleteCommentId) return;
          onDeleteComment && onDeleteComment(post._id, pendingDeleteCommentId);
          setPendingDeleteCommentId(null);
          toast.warning('Comment deleted.', 'Deleted');
        }}
        message="Deleting this comment is permanent and cannot be undone. Please confirm before proceeding."
      />
    </div>
  );
};

export default Comments;
