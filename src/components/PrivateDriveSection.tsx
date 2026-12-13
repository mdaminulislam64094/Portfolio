import { useMemo, useState } from 'react';
import { ExternalLink, FolderOpen, HardDrive, Info, Play } from 'lucide-react';
import {
  DriveWorkCategory,
  PRIVATE_DRIVE_WORKS,
  PrivateDriveWork,
  toGoogleDrivePreviewUrl,
} from '../data/portfolioItems';
import type { MediaViewerTarget } from './MediaViewerModal';

interface PrivateDriveSectionProps {
  onOpenViewer: (target: MediaViewerTarget) => void;
}

const DRIVE_CATEGORIES: Array<'All' | DriveWorkCategory> = [
  'All',
  'Institutional',
  'Commercial',
  'Reel/Edit',
  'Draft/Client Cut',
];

export function PrivateDriveSection({ onOpenViewer }: PrivateDriveSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | DriveWorkCategory>('All');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredDriveWorks = useMemo(() => {
    return PRIVATE_DRIVE_WORKS.filter(
      (item) => categoryFilter === 'All' || item.category === categoryFilter
    );
  }, [categoryFilter]);

  const handleOpenPreview = (item: PrivateDriveWork) => {
    const previewUrl = toGoogleDrivePreviewUrl(item.driveUrl);
    onOpenViewer({
      title: item.title,
      subtitle: `Google Drive · ${item.category} · ${item.clientOrOrg}`,
      externalUrl: item.driveUrl,
      embedUrl: previewUrl,
      isFolderOrPlaceholder: !previewUrl,
      note: item.isPlaceholder
        ? 'Replace the placeholder FILE_ID in src/data/portfolioItems.ts with your real Google Drive file ID (/file/d/FILE_ID/view) to stream it inside this modal.'
        : 'This Google Drive folder opens directly in Google Drive so you can browse every full-resolution cut.',
    });
  };

  return (
    <section id="private-drive" className="border-t border-zinc-800/80 bg-[#0C0E12] py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#EAB308]">02. Client Vault &amp; Unreleased Cuts</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-4xl text-balance">
              Unreleased &amp; Private Works (Google Drive)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
              Institutional documentaries, commercial cuts, and director drafts hosted on Google Drive with zero heavy
              video binaries bundled in the repository.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-[#111317] p-1"
            role="tablist"
            aria-label="Filter unreleased Drive works"
          >
            {DRIVE_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={categoryFilter === category}
                onClick={() => setCategoryFilter(category)}
                className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === category
                    ? 'bg-[#EAB308] text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-zinc-800 bg-[#111317] px-4 py-3.5 text-xs leading-relaxed text-zinc-300 sm:mt-8 sm:px-5 sm:py-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
          <p>
            <strong className="font-semibold text-zinc-100">Drive Sharing Tip:</strong> Ensure any linked Google Drive
            video file has sharing set to{' '}
            <span className="text-zinc-100 underline decoration-zinc-600 underline-offset-4">
              &ldquo;Anyone with the link can view&rdquo;
            </span>
            . Standard <code className="font-mono-tabular break-all text-[#FDE047]">/file/d/FILE_ID/view</code> links
            automatically convert into inline preview players here, with a direct Drive button as fallback.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
          {filteredDriveWorks.map((item) => {
            const previewUrl = toGoogleDrivePreviewUrl(item.driveUrl);
            const imgFailed = brokenImages[item.id];
            const isFolder = item.driveUrl.includes('/folders/');

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111317] transition-colors duration-200 hover:border-zinc-700 sm:flex-row"
              >
                <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-zinc-950 sm:aspect-auto sm:w-52 lg:w-44 xl:w-52">
                  {!imgFailed ? (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [item.id]: true }))}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-900 p-4 text-center">
                      <HardDrive className="h-6 w-6 text-[#EAB308]" aria-hidden="true" />
                      <span className="text-xs text-zinc-300">{item.category}</span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="font-mono-tabular absolute bottom-2.5 left-3 text-xs font-medium text-zinc-200">
                    {item.duration}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="font-medium text-[#EAB308]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.clientOrOrg}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold leading-snug text-zinc-100">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.directionNotes}</p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-zinc-800/80 pt-4 sm:gap-3">
                    <a
                      href={item.driveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#EAB308] px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-[#FACC15] whitespace-nowrap shrink-0"
                    >
                      {isFolder ? (
                        <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Watch / Open in Google Drive</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleOpenPreview(item)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{previewUrl ? 'Inline Preview' : 'Preview Details'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
