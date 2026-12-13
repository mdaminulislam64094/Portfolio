import { useEffect } from 'react';
import { ExternalLink, Film, X } from 'lucide-react';

export interface MediaViewerTarget {
  title: string;
  subtitle: string;
  externalUrl: string;
  embedUrl: string | null;
  note?: string;
  isFolderOrPlaceholder?: boolean;
}

interface MediaViewerModalProps {
  target: MediaViewerTarget | null;
  onClose: () => void;
}

export function MediaViewerModal({ target, onClose }: MediaViewerModalProps) {
  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-viewer-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#111317] text-[#F4F3EF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-3 border-b border-zinc-800 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-3 min-w-0 sm:block">
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-400">{target.subtitle}</p>
              <h3 id="media-viewer-title" className="mt-1 truncate text-base font-semibold text-zinc-100 sm:text-lg">
                {target.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close media viewer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white sm:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={target.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[#EAB308] px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-[#FACC15] whitespace-nowrap shrink-0 sm:w-auto"
            >
              <span>Open Original Link</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close media viewer"
              className="hidden h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white sm:inline-flex"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="bg-black">
          {target.embedUrl ? (
            <div className="relative aspect-video w-full">
              <iframe
                src={target.embedUrl}
                title={target.title}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-4 px-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-[#EAB308]">
                <Film className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="max-w-md space-y-2">
                <p className="text-sm font-medium text-zinc-200">
                  {target.isFolderOrPlaceholder
                    ? 'External Google Drive Folder or Replaceable Link Slot'
                    : 'Direct External Link Playback'}
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">
                  {target.note ||
                    'This platform or Drive folder opens directly in a new tab for full-quality playback.'}
                </p>
              </div>
              <a
                href={target.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-medium text-zinc-100 transition-colors hover:border-[#EAB308] hover:text-[#FDE047]"
              >
                <span>Open in New Tab</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-[#0D0F12] px-6 py-3 text-xs text-zinc-400">
          <span>
            If embedded playback is restricted by the host or browser privacy settings, use Open Original Link.
          </span>
          <span className="font-mono-tabular text-zinc-500">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
