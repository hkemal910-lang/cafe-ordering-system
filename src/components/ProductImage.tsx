import { useState } from 'react';

export function ProductImage({
  src,
  alt,
  monogram,
  className,
}: {
  src: string;
  alt: string;
  monogram?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`photo-fallback ${className || ''}`} role="img" aria-label={alt}>
        <span className="photo-fallback-mark">{(monogram || alt.slice(0, 1)).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
