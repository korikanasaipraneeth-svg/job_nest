import { useEffect, useState } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  Calendar,
  User,
  FileImage,
  Shield,
} from 'lucide-react';

export default function ImageLightbox({
  images = [],
  initialIndex = 0,
  post = null,
  onClose,
}) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [showInfo, setShowInfo] = useState(true);

  const current = images[index] || null;
  const total = images.length;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight' && total > 1) {
        setIndex((i) => (i + 1) % total);
        setZoom(1);
      }
      if (e.key === 'ArrowLeft' && total > 1) {
        setIndex((i) => (i - 1 + total) % total);
        setZoom(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, total]);

  if (!current) return null;

  const canDownload =
    current.visibility === 'public' ||
    post?.visibility === 'public' ||
    current.allowDownload !== false;

  const handleDownload = () => {
    if (!canDownload) return;
    const link = document.createElement('a');
    link.href = current.dataUrl;
    link.download = current.filename || `post-image-${index + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full flex-col lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top / Main Image Area */}
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden p-4">
          {/* Toolbar */}
          <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
            <div className="flex items-center gap-2 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 border border-white/10">
              <span>
                {total > 1 ? `${index + 1} / ${total}` : 'Image Viewer'}
              </span>
              {current.filename && (
                <span className="hidden sm:inline text-slate-400">
                  • {current.filename}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="rounded-full bg-slate-900/80 p-2 text-slate-200 hover:bg-slate-800 border border-white/10"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[46px] text-center text-xs font-medium text-slate-200">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                className="rounded-full bg-slate-900/80 p-2 text-slate-200 hover:bg-slate-800 border border-white/10"
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="rounded-full bg-slate-900/80 p-2 text-slate-200 hover:bg-slate-800 border border-white/10"
                title="Reset zoom"
                aria-label="Reset zoom"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              {canDownload && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="rounded-full bg-slate-900/80 p-2 text-slate-200 hover:bg-slate-800 border border-white/10"
                  title="Download image"
                  aria-label="Download image"
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowInfo((s) => !s)}
                className={`rounded-full p-2 border border-white/10 ${
                  showInfo
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900/80 text-slate-200 hover:bg-slate-800'
                }`}
                title="Toggle image details"
                aria-label="Toggle image details"
              >
                <Info className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-slate-900/80 p-2 text-slate-200 hover:bg-rose-600 border border-white/10"
                title="Close (Esc)"
                aria-label="Close image viewer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Prev / Next */}
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setIndex((i) => (i - 1 + total) % total);
                  setZoom(1);
                }}
                className="absolute left-4 z-20 rounded-full bg-slate-900/80 p-2.5 text-white hover:bg-slate-800 border border-white/10"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIndex((i) => (i + 1) % total);
                  setZoom(1);
                }}
                className="absolute right-4 z-20 rounded-full bg-slate-900/80 p-2.5 text-white hover:bg-slate-800 border border-white/10"
                aria-label="Next image"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* High-res Image */}
          <div className="flex max-h-[82vh] max-w-full items-center justify-center overflow-auto">
            <img
              src={current.dataUrl}
              alt={current.altText || current.caption || post?.authorName || 'Post image'}
              style={{ transform: `scale(${zoom})`, transition: 'transform 150ms ease' }}
              className="max-h-[80vh] w-auto max-w-full rounded-lg object-contain select-none"
            />
          </div>
        </div>

        {/* Side Image Details Panel */}
        {showInfo && (
          <aside className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-slate-900/95 p-5 text-slate-200 overflow-y-auto">
            <h3 className="text-sm font-semibold text-white mb-3">Image Details</h3>

            {current.caption && (
              <div className="mb-3">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Caption</div>
                <p className="mt-1 text-sm text-slate-100">{current.caption}</p>
              </div>
            )}

            {current.description && (
              <div className="mb-3">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Description</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{current.description}</p>
              </div>
            )}

            <div className="space-y-2.5 border-t border-white/10 pt-3 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Uploader: {current.uploaderName || post?.authorName || 'Member'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>
                  Uploaded:{' '}
                  {current.uploadedAt || post?.createdAt
                    ? new Date(current.uploadedAt || post.createdAt).toLocaleString()
                    : 'Recently'}
                </span>
              </div>
              {current.filename && (
                <div className="flex items-center gap-2">
                  <FileImage className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">File: {current.filename}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>
                  Visibility: {(current.visibility || post?.visibility || 'public').replace('_', ' ')}
                </span>
              </div>
            </div>

            {current.altText && (
              <div className="mt-4 rounded-lg bg-slate-800/70 p-2.5 text-xs text-slate-300">
                <span className="font-medium text-slate-200">Alt text: </span>
                {current.altText}
              </div>
            )}

            {post?.content && (
              <div className="mt-4 border-t border-white/10 pt-3">
                <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                  Associated Post
                </div>
                <p className="text-xs text-slate-300 line-clamp-4">{post.content}</p>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
