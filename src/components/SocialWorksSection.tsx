import { useMemo, useState } from 'react';
import { ExternalLink, Film, Play, Search } from 'lucide-react';
import {
  getSocialEmbedUrl,
  SOCIAL_MEDIA_WORKS,
  SocialMediaWork,
  SocialPlatform,
} from '../data/portfolioItems';
import type { MediaViewerTarget } from './MediaViewerModal';

interface SocialWorksSectionProps {
  onOpenViewer: (target: MediaViewerTarget) => void;
}

const PLATFORM_FILTERS: Array<'All' | SocialPlatform> = ['All', 'YouTube', 'Facebook', 'Website'];

export function SocialWorksSection({ onOpenViewer }: SocialWorksSectionProps) {
  const [platformFilter, setPlatformFilter] = useState<'All' | SocialPlatform>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SOCIAL_MEDIA_WORKS.filter((item) => {
      const matchesPlatform =
        platformFilter === 'All' ||
        item.platform === platformFilter ||
        (platformFilter === 'Website' && Boolean(item.secondaryUrl));
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.roleNote.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q);
      return matchesPlatform && matchesQuery;
    });
  }, [platformFilter, searchQuery]);

  const handleOpenPreview = (item: SocialMediaWork) => {
    const embedUrl = getSocialEmbedUrl(item);
    onOpenViewer({
      title: item.title,
      subtitle: `${item.platform} · ${item.category} · ${item.year}`,
      externalUrl: item.url,
      embedUrl,
      note: item.roleNote,
    });
  };

  return (
    <section id="social-works" className="border-t border-zinc-800/80 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#EAB308]">01. Published Releases</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-4xl text-balance">
              Social Media Works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
              Published music videos, studio productions, and brand campaigns across YouTube, Facebook, and the web.
              Watch embedded previews directly or open any release in a new tab.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-[#111317] p-1"
              role="tablist"
              aria-label="Filter social works by platform"
            >
              {PLATFORM_FILTERS.map((platform) => (
                <button
                  key={platform}
                  type="button"
                  role="tab"
                  aria-selected={platformFilter === platform}
                  onClick={() => setPlatformFilter(platform)}
                  className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    platformFilter === platform
                      ? 'bg-[#EAB308] text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {platform}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or role..."
                aria-label="Search social media works"
                className="min-h-[42px] w-full rounded-lg border border-zinc-800 bg-[#111317] py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#EAB308] focus:outline-none sm:w-52"
              />
            </div>
          </div>
        </div>

        {filteredWorks.length === 0 ? (
          <div className="mt-10 rounded-xl border border-zinc-800 bg-[#111317] p-10 text-center">
            <p className="text-sm text-zinc-300">No published items match your current filter.</p>
            <button
              type="button"
              onClick={() => {
                setPlatformFilter('All');
                setSearchQuery('');
              }}
              className="mt-4 min-h-[40px] rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#EAB308]"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredWorks.map((item, idx) => {
              const embedUrl = getSocialEmbedUrl(item);
              const isFeatured = idx === 0 && platformFilter === 'All' && !searchQuery;
              const imgFailed = brokenImages[item.id];

              return (
                <article
                  key={item.id}
                  className={`group flex flex-col overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111317] transition-colors duration-200 hover:border-zinc-700 ${
                    isFeatured ? 'md:col-span-2 lg:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`relative aspect-video w-full overflow-hidden ${
                      item.thumbnailFit === 'contain' ? 'bg-[#0F0F10]' : 'bg-zinc-950'
                    }`}
                  >
                    {!imgFailed ? (
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenImages((prev) => ({ ...prev, [item.id]: true }))}
                        className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.02] ${
                          item.thumbnailFit === 'contain' ? 'object-contain p-3' : 'object-cover'
                        }`}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-900 to-zinc-950 p-6 text-center">
                        <Film className="h-7 w-7 text-[#EAB308]" aria-hidden="true" />
                        <p className="text-xs font-medium text-zinc-300">{item.title}</p>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-xs text-zinc-200">
                      <span className="font-medium">
                        {item.platform} · {item.category}
                      </span>
                      <span className="font-mono-tabular text-zinc-300">{item.year}</span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <h3 className="text-base font-semibold leading-snug text-zinc-100">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.roleNote}</p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-zinc-800/80 pt-4 sm:gap-3">
                      {embedUrl && (
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(item)}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#EAB308] px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-[#FACC15] whitespace-nowrap shrink-0"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Watch Embed</span>
                        </button>
                      )}
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          embedUrl
                            ? 'border border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:text-white'
                            : 'bg-[#EAB308] font-semibold text-zinc-950 hover:bg-[#FACC15]'
                        }`}
                      >
                        <span>{item.platform === 'Website' ? 'Visit Site' : `Open ${item.platform}`}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      {item.secondaryUrl && (
                        <a
                          href={item.secondaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white whitespace-nowrap shrink-0"
                        >
                          <span>{item.secondaryLabel || 'Visit Site'}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
