import React from 'react';

const Filters = ({ filter, onChange, topics = [] }) => {
  return (
    <div className="feed-filters">
      <div className="sort-buttons">
        <button className={filter === 'latest' ? 'active' : ''} onClick={() => onChange('latest')}>Latest</button>
        <button className={filter === 'top' ? 'active' : ''} onClick={() => onChange('top')}>Top</button>
        <button className={filter === 'following' ? 'active' : ''} onClick={() => onChange('following')}>Following</button>
      </div>
      <div className="topic-chips">
        {topics.map(t => (
          <button key={t} className="topic-chip">{t}</button>
        ))}
      </div>
    </div>
  );
};

export default Filters;
