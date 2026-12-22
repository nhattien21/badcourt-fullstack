import React, { useEffect, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw
} from 'lucide-react';

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.5;

export default function ImageLightbox({
  images = [],
  initialIndex = 0,
  onClose,
  altPrefix = 'Hình ảnh sân'
}) {
  const list = images
    .map((item) => (typeof item === 'string' ? item : item?.url || ''))
    .filter(Boolean);

  const [currentIndex, setCurrentIndex] = useState(
    Math.min(Math.max(initialIndex, 0), Math.max(list.length - 1, 0))
  );
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setCurrentIndex(
      Math.min(Math.max(initialIndex, 0), Math.max(list.length - 1, 0))
    );
    setZoom(1);
  }, [initialIndex, list.length]);

  useEffect(() => {
    if (list.length === 0) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight' && list.length > 1) {
        setCurrentIndex((prev) => (prev + 1) % list.length);
        setZoom(1);
      }
      if (e.key === 'ArrowLeft' && list.length > 1) {
        setCurrentIndex((prev) => (prev - 1 + list.length) % list.length);
        setZoom(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [list.length, onClose]);

  if (list.length === 0) return null;

  const currentSrc = list[currentIndex];
  const goPrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + list.length) % list.length);
    setZoom(1);
  };
  const goNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % list.length);
    setZoom(1);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xs flex flex-col"
      onClick={onClose}
    >
      {/* Thanh công cụ trên cùng */}
      <div
        className="flex items-center justify-between px-4 py-3 text-white bg-black/40 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-xs sm:text-sm font-medium text-white/85">
          {list.length > 1 ? `${currentIndex + 1} / ${list.length}` : altPrefix}
        </span>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(1)))}
            disabled={zoom <= MIN_ZOOM}
            title="Thu nhỏ"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 cursor-pointer transition"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(1)))}
            disabled={zoom >= MAX_ZOOM}
            title="Phóng to"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 cursor-pointer transition"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Đặt lại kích thước"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Đóng (Esc)"
            className="ml-2 p-2 rounded-lg bg-white/15 hover:bg-red-600 cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Vùng ảnh chính */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto p-4">
        {list.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Ảnh trước"
            className="fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 cursor-pointer transition"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={currentSrc}
          alt={`${altPrefix} ${currentIndex + 1}`}
          onClick={(e) => {
            e.stopPropagation();
            setZoom((z) => (z > 1 ? 1 : 2));
          }}
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          className={`max-h-[82vh] max-w-[90vw] object-contain rounded-lg select-none transition-transform duration-200 ${
            zoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
        />

        {list.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Ảnh tiếp theo"
            className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 cursor-pointer transition"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Dải ảnh thu nhỏ khi có nhiều hơn 1 ảnh */}
      {list.length > 1 && (
        <div
          className="flex items-center justify-center gap-2 px-4 py-3 bg-black/40 overflow-x-auto shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {list.map((src, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setCurrentIndex(idx);
                setZoom(1);
              }}
              className={`w-14 h-10 rounded-md overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                idx === currentIndex
                  ? 'border-amber-400 opacity-100 scale-105'
                  : 'border-transparent opacity-55 hover:opacity-90'
              }`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
