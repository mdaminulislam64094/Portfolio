/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ArrowDownRight, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import { PROFILE, SKILLS_HIGHLIGHTS } from './data/portfolioItems';
import { SocialWorksSection } from './components/SocialWorksSection';
import { PrivateDriveSection } from './components/PrivateDriveSection';
import { LivePictureStudio } from './components/LivePictureStudio';
import { ExperienceSection } from './components/ExperienceSection';
import { MediaViewerModal, type MediaViewerTarget } from './components/MediaViewerModal';

export default function App() {
  const [viewerTarget, setViewerTarget] = useState<MediaViewerTarget | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [portraitError, setPortraitError] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#090A0C] text-[#F4F3EF]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#090A0C]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8 lg:py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display min-w-0 truncate text-[15px] font-bold tracking-tight text-zinc-100 sm:text-lg lg:shrink-0"
          >
            {PROFILE.name}
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-5 text-sm font-medium text-zinc-400 lg:flex lg:gap-6"
          >
            <a
              href="#social-works"
              className="transition-colors hover:text-zinc-100 whitespace-nowrap shrink-0"
            >
              Social Works
            </a>
            <a
              href="#private-drive"
              className="transition-colors hover:text-zinc-100 whitespace-nowrap shrink-0"
            >
              Drive Vault
            </a>
            <a
              href="#picture-studio"
              className="transition-colors hover:text-zinc-100 whitespace-nowrap shrink-0"
            >
              Picture Lab
            </a>
            <a
              href="#experience"
              className="transition-colors hover:text-zinc-100 whitespace-nowrap shrink-0"
            >
              Experience
            </a>
            <a
              href="#contact"
              className="transition-colors hover:text-zinc-100 whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          {/* Zone 3: 1 primary action (+ mobile/tablet menu trigger) */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#contact"
              className="hidden rounded-lg bg-[#EAB308] px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-[#FACC15] whitespace-nowrap shrink-0 sm:inline-flex"
            >
              Book Project
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-800 text-zinc-200 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="flex flex-col border-t border-zinc-800 bg-[#0D0F12] px-4 py-3 text-sm font-medium text-zinc-300 sm:px-6 lg:hidden"
          >
            <a
              href="#social-works"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center border-b border-zinc-800/60 py-2"
            >
              Social Media Works
            </a>
            <a
              href="#private-drive"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center border-b border-zinc-800/60 py-2"
            >
              Unreleased Works (Drive)
            </a>
            <a
              href="#picture-studio"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center border-b border-zinc-800/60 py-2"
            >
              Point &amp; Voice Picture Lab
            </a>
            <a
              href="#experience"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center border-b border-zinc-800/60 py-2"
            >
              Experience
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center py-2 text-[#EAB308]"
            >
              Book Project / Contact
            </a>
          </nav>
        )}
      </header>

      <main id="top">
        {/* Hero Header + Full-Width Direction & Post-Production Showcase */}
        <section className="mx-auto max-w-6xl px-4 pt-8 pb-14 sm:px-6 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3.5 sm:gap-5">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-zinc-700/80 bg-gradient-to-b from-[#ECEAE4] to-[#D8D4CA] sm:h-24 sm:w-20">
                  {!portraitError ? (
                    <img
                      src={PROFILE.portraitImage}
                      alt={PROFILE.name}
                      referrerPolicy="no-referrer"
                      onError={() => setPortraitError(true)}
                      className="h-full w-full object-cover object-top mix-blend-multiply"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-xs font-semibold text-zinc-200">
                      AI
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#EAB308]">{PROFILE.location}</p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100 sm:mt-1.5 sm:text-4xl lg:text-[3.35rem] lg:leading-[1.08] text-balance">
                    {PROFILE.name}
                  </h1>
                </div>
              </div>
              <p className="mt-4 text-base font-medium text-zinc-300 sm:text-xl">
                {PROFILE.title}
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                {PROFILE.valueProposition}
              </p>
            </div>

            <div className="flex flex-col gap-5 lg:col-span-5 lg:items-end">
              {/* Direct Contact Row */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-300 sm:text-sm lg:justify-end">
                <a
                  href={`tel:${PROFILE.phone}`}
                  className="inline-flex min-h-[36px] items-center gap-2 transition-colors hover:text-[#EAB308]"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#EAB308]" aria-hidden="true" />
                  <span className="font-mono-tabular">{PROFILE.phone}</span>
                </a>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="inline-flex min-h-[36px] max-w-full items-center gap-2 transition-colors hover:text-[#EAB308]"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#EAB308]" aria-hidden="true" />
                  <span className="break-all sm:break-normal">{PROFILE.email}</span>
                </a>
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                  <span>{PROFILE.location}</span>
                </span>
              </div>

              {/* Showcase Jump CTAs */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:justify-end">
                <a
                  href="#social-works"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#EAB308] px-5 py-3 text-xs font-semibold text-zinc-950 transition-colors hover:bg-[#FACC15] whitespace-nowrap shrink-0 sm:w-auto sm:text-sm"
                >
                  <span>Social Media Works</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#private-drive"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#111317] px-5 py-3 text-xs font-semibold text-zinc-100 transition-colors hover:border-[#EAB308] hover:text-[#FDE047] whitespace-nowrap shrink-0 sm:w-auto sm:text-sm"
                >
                  <span>Unreleased Drive Vault</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#picture-studio"
                  className="inline-flex min-h-[40px] items-center justify-center px-2 py-2 text-xs font-medium text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-[#EAB308] hover:decoration-[#EAB308] whitespace-nowrap shrink-0 sm:text-sm"
                >
                  Point &amp; Voice Picture Lab
                </a>
              </div>
            </div>
          </div>

          {/* Direction & Post-Production Widescreen Showcase Frame */}
          <figure className="mt-7 overflow-hidden rounded-xl border border-zinc-800 bg-[#111317] sm:mt-8 sm:rounded-2xl">
            <div className="aspect-[1493/640] w-full overflow-hidden bg-[#090D12]">
              <img
                src={PROFILE.heroImage}
                alt="Mohammad Aminul Islam — Direction and Post-Production Showcase Banner"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 px-4 py-3 text-xs text-zinc-300 sm:gap-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold text-zinc-100">Direction &amp; Post-Production</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="text-zinc-400">Premiere Pro · CapCut PC · Visual Design</span>
              </div>
              <span className="font-mono-tabular text-zinc-400">24FPS / 4K</span>
            </figcaption>
          </figure>

          {/* Full-width 4-column Metrics Row */}
          <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-800 bg-zinc-800 sm:mt-12 sm:grid-cols-4">
            {PROFILE.metrics.map((metric) => (
              <div key={metric.label} className="bg-[#111317] px-4 py-4 sm:px-5">
                <p className="font-mono-tabular text-lg font-semibold text-zinc-100 sm:text-2xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs text-zinc-400">{metric.label}</p>
              </div>
            ))}
          </div>

          {/* Skills & Experience Highlights Strip */}
          <div className="mt-10 border-t border-zinc-800/80 pt-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-sm font-semibold text-zinc-200">
                Skills &amp; Production Toolkit
              </h2>
              <p className="text-xs text-zinc-400">
                Video Direction · Studio Production · Post-Production · Graphic Design
              </p>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
              {SKILLS_HIGHLIGHTS.map((skill) => (
                <div key={skill.name} className="border-t border-zinc-800/80 pt-3">
                  <p className="text-sm font-medium text-zinc-100">{skill.name}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {skill.level} · {skill.discipline}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 1: Social Media Works */}
        <SocialWorksSection onOpenViewer={setViewerTarget} />

        {/* Section 2: Unreleased & Private Works (Google Drive) */}
        <PrivateDriveSection onOpenViewer={setViewerTarget} />

        {/* Section 3: Interactive Point & Voice Picture Studio (Live API + Nano Banana) */}
        <LivePictureStudio />

        {/* Section 4 & 5: Experience Summary & Contact */}
        <ExperienceSection />
      </main>

      <MediaViewerModal target={viewerTarget} onClose={() => setViewerTarget(null)} />
    </div>
  );
}
