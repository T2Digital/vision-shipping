'use client';

import React, { useEffect, useRef, useState } from 'react';

interface LazyViewportProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  rootMargin?: string;
  className?: string;
}

/**
 * Defers mounting heavy children (like WebGL 3D canvases) until the user scrolls close,
 * dramatically reducing mobile GPU/RAM load and speeding up First Contentful Paint.
 */
export default function LazyViewport({
  children,
  fallback = null,
  rootMargin = '280px',
  className = '',
}: LazyViewportProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return (
    <div ref={ref} className={className}>
      {visible ? children : fallback}
    </div>
  );
}
