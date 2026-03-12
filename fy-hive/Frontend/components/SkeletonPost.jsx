import React from 'react';

const SkeletonPost = () => (
  <div className="skeleton-post">
    <div className="skeleton-header">
      <div className="skeleton-avatar" />
      <div className="skeleton-lines">
        <div className="skeleton-line short" />
        <div className="skeleton-line long" />
      </div>
    </div>
    <div className="skeleton-body">
      <div className="skeleton-line long" />
      <div className="skeleton-line medium" />
      <div className="skeleton-media" />
    </div>
  </div>
);

export default SkeletonPost;
