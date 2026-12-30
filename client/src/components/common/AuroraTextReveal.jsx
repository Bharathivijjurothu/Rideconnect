import React, { useEffect, useRef, useState } from 'react';

/**
 * Aurora Signature Text Reveal Pattern:
 * Editorial paragraphs start at 25% opacity (Fog #d1d6e0) and progressively
 * fill word-by-word to full opacity in Horizon Navy (#001733) as the reader
 * scrolls through the viewport.
 */
export default function AuroraTextReveal({ text, className = '' }) {
  const ref = useRef(null);
  const words = text.split(/\s+/).filter(Boolean);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const updateProgress = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.9;
      const end = vh * 0.25;
      const raw = (start - rect.top) / Math.max(1, start - end);
      setProgress(Math.max(0, Math.min(1, raw)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <p ref={ref} className={`aurora-reveal-p ${className}`}>
      {words.map((word, idx) => {
        const threshold = idx / Math.max(1, words.length);
        const lit = progress >= threshold;
        return (
          <span
            key={`${word}-${idx}`}
            className="aurora-reveal-word"
            style={{
              opacity: lit ? 1 : 0.26,
              color: lit ? '#001733' : '#d1d6e0',
            }}
          >
            {word}{' '}
          </span>
        );
      })}
    </p>
  );
}
