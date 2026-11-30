import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';

export const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

/** Drag and drop of a PDF onto an element. Returns the props for that element and whether a file is over it. */
export function useFileDrop(onFile: (f: File) => void, accept: (f: File) => boolean = isPdf) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  useEffect(() => {
    const reset = () => { depth.current = 0; setOver(false); };
    window.addEventListener('dragend', reset);
    window.addEventListener('drop', reset);
    return () => {
      window.removeEventListener('dragend', reset);
      window.removeEventListener('drop', reset);
    };
  }, []);
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
  const props = {
    onDragEnter: useCallback((e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth.current++;
      setOver(true);
    }, []),
    onDragLeave: useCallback((e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (!depth.current) setOver(false);
    }, []),
    onDragOver: useCallback((e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    }, []),
    onDrop: useCallback((e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      const f = Array.from(e.dataTransfer.files).find(accept);
      if (f) onFile(f);
    }, [onFile, accept]),
  };
  return { over, props };
}

