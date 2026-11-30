import { useEffect, useRef, useState } from 'react';
import { thumbnail } from '../lib/thumbnails';

/** A picture of a PDF's first page. The box keeps the page's aspect ratio from the start, so nothing moves when
 *  the picture arrives; rendering starts when the box comes near the viewport. */
export function PdfThumbnail({ url, width, height, alt, className = '' }: { url: string; width: number; height: number; alt: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let alive = true;
    const start = () => {
      const px = Math.min(900, Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1))) || 480;
      thumbnail(url, px).then((s) => alive && setSrc(s), () => alive && setFailed(true));
    };
    if (typeof IntersectionObserver === 'undefined') {
      start();
      return () => { alive = false; };
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        start();
      }
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [url]);

  return (
    <div ref={box} className={`relative overflow-hidden bg-white ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      {src ? (
        <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover object-top" />
      ) : (
        <div className="absolute inset-0 grid place-items-center" role="img" aria-label={failed ? `${alt} (preview unavailable)` : `${alt} (loading)`}>
          <div className={`h-full w-full ${failed ? 'bg-surface' : 'animate-pulse bg-gradient-to-b from-surface to-white'}`} />
        </div>
      )}
    </div>
  );
}
