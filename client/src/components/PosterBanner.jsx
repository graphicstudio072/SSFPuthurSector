import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePortal } from '../context/AuthContext';

export default function PosterBanner() {
  const { posters } = usePortal();
  const [current, setCurrent] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (posters.length <= 1) return;
    timerRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % posters.length);
    }, 4000);
    return () => clearInterval(timerRef.current);
  }, [posters.length]);

  if (!posters || posters.length === 0) return null;

  function prev() {
    clearInterval(timerRef.current);
    setCurrent((c) => (c - 1 + posters.length) % posters.length);
  }

  function next() {
    clearInterval(timerRef.current);
    setCurrent((c) => (c + 1) % posters.length);
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-teal-900 shadow-lg mb-6 no-print">
      <div
        className="flex transition-transform duration-500 ease-in-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {posters.map((poster, idx) => (
          <div key={poster._id || idx} className="min-w-full relative">
            <img
              src={poster.imageUrl}
              alt={poster.title || `Poster ${idx + 1}`}
              className="w-full max-h-72 object-contain"
            />
            {poster.title && (
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-4 py-3">
                <p className="text-white text-sm font-semibold truncate">{poster.title}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {posters.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={next}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
            {posters.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => { clearInterval(timerRef.current); setCurrent(idx); }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === current ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
