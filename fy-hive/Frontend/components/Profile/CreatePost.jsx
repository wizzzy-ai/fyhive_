import React, { useState } from 'react';
import { X, Upload, Image, Video } from 'lucide-react';
import './CreatePost.css';

const CreatePost = ({ isOpen, onClose }) => {
  const [postForm, setPostForm] = useState({
    text: '',
    files: []
  });
  const [submitting, setSubmitting] = useState(false);
  const [previewUrls, setPreviewUrls] = useState([]);

  if (!isOpen) return null;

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

    // Create preview URLs
    const newPreviews = files.map(file => ({
      url: URL.createObjectURL(file),
      type: file.type.startsWith('video') ? 'video' : 'image',
      name: file.name
    }));
    setPreviewUrls(prev => [...prev, ...newPreviews]);
  };

  const handleRemoveFile = (index) => {
    setPostForm(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index)
    }));
    setPreviewUrls(prev => {
      URL.revokeObjectURL(prev[index]?.url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmitPost = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please login first');
      return;
    }

    if (!postForm.text.trim() && postForm.files.length === 0) {
      alert('Please add some text or media to your post');
      return;
    }

    setSubmitting(true);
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
        // Reset form
        setPostForm({ text: '', files: [] });
        previewUrls.forEach(preview => URL.revokeObjectURL(preview.url));
        setPreviewUrls([]);
        onClose();
        // Refresh page to show new post
        window.location.reload();
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to create post');
      }
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Error creating post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    // Clean up preview URLs
    previewUrls.forEach(preview => URL.revokeObjectURL(preview.url));
    setPreviewUrls([]);
    setPostForm({ text: '', files: [] });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content create-post-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Post</h2>
          <button className="close-btn" onClick={handleClose}>
            <X size={24} />
          </button>
        </div>
        
        <div className="modal-body">
          <textarea
            className="post-textarea"
            placeholder="What's on your mind? Share your thoughts..."
            name="text"
            value={postForm.text}
            onChange={handlePostInputChange}
            maxLength={500}
            rows={4}
          />
          <div className="char-count">{postForm.text.length}/500</div>

          {/* File Upload Section */}
          <div className="file-upload-section">
            <label className="upload-btn">
              <Image size={20} />
              <span>Add Photos</span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
            </label>
            <label className="upload-btn video-btn">
              <Video size={20} />
              <span>Add Videos</span>
              <input
                type="file"
                multiple
                accept="video/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {/* Preview Section */}
          {previewUrls.length > 0 && (
            <div className="preview-grid">
              {previewUrls.map((preview, index) => (
                <div key={index} className="preview-item">
                  {preview.type === 'video' ? (
                    <video src={preview.url} className="preview-media" />
                  ) : (
                    <img src={preview.url} alt={preview.name} className="preview-media" />
                  )}
                  <button
                    className="remove-preview-btn"
                    onClick={() => handleRemoveFile(index)}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="cancel-btn" onClick={handleClose}>
            Cancel
          </button>
          <button
            className="submit-btn"
            onClick={handleSubmitPost}
            disabled={(!postForm.text.trim() && postForm.files.length === 0) || submitting}
          >
            {submitting ? (
              <>
                <span className="spinner"></span>
                Posting...
              </>
            ) : (
              'Post'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreatePost;
