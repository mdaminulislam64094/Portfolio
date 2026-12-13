import { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { EXPERIENCE_TIMELINE, PROFILE } from '../data/portfolioItems';

export function ExperienceSection() {
  const [portraitError, setPortraitError] = useState(false);

  return (
    <>
      <section id="experience" className="border-t border-zinc-800/80 bg-[#0C0E12] py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium text-[#EAB308]">04. Background &amp; Credits</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-4xl text-balance">
                Experience &amp; Studio Background
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-zinc-400">
                Hands-on direction, post-production, studio operations, and visual design experience spanning
                educational institutions, music studios, digital agencies, and hospitality teams.
              </p>

              <figure className="mt-7 max-w-[260px] sm:mt-8 sm:max-w-[280px]">
                <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-b from-[#EDEBE6] via-[#E3E0D8] to-[#CFCCC3]">
                  {!portraitError ? (
                    <img
                      src={PROFILE.portraitImage}
                      alt={`${PROFILE.name} — ${PROFILE.title}`}
                      referrerPolicy="no-referrer"
                      onError={() => setPortraitError(true)}
                      className="h-full w-full object-cover object-top mix-blend-multiply"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-sm font-semibold text-zinc-300">
                      {PROFILE.shortName}
                    </div>
                  )}
                </div>
                <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                  <span className="font-medium text-zinc-200">{PROFILE.name}</span>
                  <span>{PROFILE.location}</span>
                </figcaption>
              </figure>
            </div>

            <div className="divide-y divide-zinc-800/80 border-t border-b border-zinc-800/80 lg:col-span-8">
              {EXPERIENCE_TIMELINE.map((item) => (
                <article key={item.id} className="py-5 sm:py-6 first:pt-4 last:pb-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="text-base font-semibold text-zinc-100">{item.role}</h3>
                    <span className="font-mono-tabular text-xs text-zinc-400">{item.period}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className="font-medium text-[#EAB308]">{item.organization}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.focus}</span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">{item.summary}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="border-t border-zinc-800/80 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-8 rounded-2xl border border-zinc-800 bg-[#111317] p-6 sm:p-10 lg:flex-row lg:items-center lg:gap-10">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[#EAB308]">05. Direct Booking &amp; Collaboration</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl text-balance">
                Available for Video Editing, Direction &amp; Visual Production
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Based in {PROFILE.location}. Reach out directly for music videos, institutional films, social
                campaigns, or remote post-production cuts.
              </p>
            </div>

            <div className="flex min-w-0 flex-col gap-3 sm:min-w-[280px]">
              <a
                href={`tel:${PROFILE.phone}`}
                className="inline-flex min-h-[44px] items-center gap-3 rounded-lg border border-zinc-700 bg-[#0B0D10] px-4 py-3 text-sm font-medium text-zinc-100 transition-colors hover:border-[#EAB308]"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
                <span className="font-mono-tabular">{PROFILE.phone}</span>
              </a>
              <a
                href={`mailto:${PROFILE.email}`}
                className="inline-flex min-h-[44px] items-center gap-3 rounded-lg border border-zinc-700 bg-[#0B0D10] px-4 py-3 text-sm font-medium text-zinc-100 transition-colors hover:border-[#EAB308]"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
                <span className="min-w-0 break-all sm:break-normal">{PROFILE.email}</span>
              </a>
              <div className="inline-flex items-center gap-3 px-1 pt-1 text-xs text-zinc-400">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                <span>{PROFILE.location}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-800/80 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center text-xs text-zinc-500 sm:flex-row sm:px-6 sm:text-left">
          <p>
            &copy; {new Date().getFullYear()} {PROFILE.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <a href="#social-works" className="py-1 transition-colors hover:text-zinc-200">
              Social Works
            </a>
            <a href="#private-drive" className="py-1 transition-colors hover:text-zinc-200">
              Drive Vault
            </a>
            <a href="#picture-studio" className="py-1 transition-colors hover:text-zinc-200">
              Picture Lab
            </a>
            <a href="#experience" className="py-1 transition-colors hover:text-zinc-200">
              Experience
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
