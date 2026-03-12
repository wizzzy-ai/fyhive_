import React from 'react';
import { Heart, Smile } from 'lucide-react';

const EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];

const Reactions = ({ post, onReact }) => {
  const counts = post.reactionCounts || {};
  const my = post.myReaction || null;
  return (
    <div className="reactions-bar" role="group" aria-label="Post reactions">
      <button
        className={`reaction like ${post.isLiked ? 'active' : ''}`}
        onClick={() => onReact(post._id, 'like')}
        aria-pressed={!!post.isLiked}
        aria-label={`Like, ${post.likes?.length || 0} likes`}
      >
        <Heart size={14} /> <span>{post.likes?.length || 0}</span>
      </button>
      <div className="emoji-reactions" role="list">
        {EMOJIS.map((e) => {
          const active = my === e;
          return (
            <button
              key={e}
              className={`reaction-emoji ${active ? 'active' : ''}`}
              onClick={() => onReact(post._id, e)}
              aria-label={`React ${e} ${counts[e] || 0}`}
              role="listitem"
            >
              <span className="emoji-char">{e}</span>
              <span className="emoji-count">{counts[e] || ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Reactions;
