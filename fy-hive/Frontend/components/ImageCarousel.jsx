import React, { useState } from 'react';

const ImageCarousel = ({ images = [] }) => {
  const [index, setIndex] = useState(0);
  if (!images.length) return null;

  const prev = () => setIndex(i => (i - 1 + images.length) % images.length);
  const next = () => setIndex(i => (i + 1) % images.length);

  return (
    <div className="image-carousel">
      {images.length > 1 && <button className="carousel-prev" onClick={prev}>‹</button>}
      <img src={images[index]} alt={`media-${index}`} loading="lazy" />
      {images.length > 1 && <button className="carousel-next" onClick={next}>›</button>}
      {images.length > 1 && <div className="carousel-indicator">{index + 1}/{images.length}</div>}
    </div>
  );
};

export default ImageCarousel;
