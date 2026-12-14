export type SocialPlatform = 'YouTube' | 'Facebook' | 'Instagram' | 'TikTok' | 'Website';

export interface SocialMediaWork {
  id: string;
  title: string;
  platform: SocialPlatform;
  category: 'Music Video' | 'Studio Channel' | 'Brand & Web' | 'Social Reel';
  url: string;
  roleNote: string;
  year: string;
  /** Optional custom poster path. For YouTube links, the UI also resolves YouTube thumbnails with graceful fallback. */
  thumbnail: string;
  /** Use 'contain' for square brand emblems/logos inside 16:9 frames. */
  thumbnailFit?: 'cover' | 'contain';
  /** Optional secondary link (e.g. brand website alongside Facebook page). */
  secondaryUrl?: string;
  secondaryLabel?: string;
  /** Set true on starter slots you plan to rename or replace with updated details. */
  isEditableSlot?: boolean;
}

export type DriveWorkCategory = 'Institutional' | 'Commercial' | 'Reel/Edit' | 'Draft/Client Cut';

export interface PrivateDriveWork {
  id: string;
  title: string;
  category: DriveWorkCategory;
  driveUrl: string;
  directionNotes: string;
  duration: string;
  clientOrOrg: string;
  thumbnail: string;
  isPlaceholder?: boolean;
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  period: string;
  focus: string;
  summary: string;
}

export interface SkillHighlight {
  name: string;
  level: string;
  discipline: 'Editing & Color' | 'Motion & Design' | 'Direction & Studio';
}

export const PROFILE = {
  name: 'Mohammad Aminul Islam',
  shortName: 'Aminul Islam',
  title: 'Video Editor, Video Director & Digital Content Creator',
  location: "Cox's Bazar, Bangladesh",
  phone: '01786155632',
  email: 'mdaminulislam64094@gmail.com',
  portraitImage: '/assets/aistudio/My_picture_fdd045ef.jpg',
  heroImage: '/assets/aistudio/2fedf620-d91d-4092-9543-af545e8c176e_62c7a6b1.webp_a395c4a2.jpeg',
  studioSampleImage: '/src/assets/images/studio_edit_suite_sample_1797148989121.jpg',
  valueProposition:
    'Shaping music videos, institutional documentaries, and social-first brand campaigns from concept and camera direction through rhythmic editing, motion titles, and cohesive visual design.',
  metrics: [
    { value: '10+', label: 'Published Reels & Music Videos' },
    { value: '6+', label: 'Production & Studio Roles' },
    { value: '4K / HD', label: 'Multi-Platform Mastering' },
    { value: "Cox's Bazar", label: 'On-Location & Remote Ready' },
  ],
};

export const SKILLS_HIGHLIGHTS: SkillHighlight[] = [
  { name: 'Adobe Premiere Pro', level: 'Primary NLE', discipline: 'Editing & Color' },
  { name: 'CapCut PC', level: 'Rapid Social Cuts', discipline: 'Editing & Color' },
  { name: 'DaVinci Resolve', level: 'Basic Color Grading', discipline: 'Editing & Color' },
  { name: 'After Effects', level: 'Basic Motion & Titles', discipline: 'Motion & Design' },
  { name: 'Adobe Photoshop', level: 'Key Art & Thumbnails', discipline: 'Motion & Design' },
  { name: 'Adobe Illustrator', level: 'Vector Brand Assets', discipline: 'Motion & Design' },
  { name: 'Canva', level: 'Campaign Templates', discipline: 'Motion & Design' },
  { name: 'Video Direction & Studio Production', level: 'Concept to Cut', discipline: 'Direction & Studio' },
];

/**
 * Extract a YouTube video ID from standard watch, youtu.be, or shorts URLs.
 */
export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      return id || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/shorts/')) {
        return parsed.pathname.split('/')[2] || null;
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return parsed.pathname.split('/')[2] || null;
      }
      const v = parsed.searchParams.get('v');
      if (v) return v;
    }
    return null;
  } catch {
    return null;
  }
}

export function getSocialEmbedUrl(item: SocialMediaWork): string | null {
  const ytId = extractYouTubeId(item.url);
  if (ytId) {
    return `https://www.youtube.com/embed/${ytId}?rel=0`;
  }
  if (item.platform === 'Facebook' && item.url.includes('facebook.com')) {
    return `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(item.url)}&tabs=timeline&width=500&height=420&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`;
  }
  return null;
}

/**
 * Convert standard Google Drive /file/d/FILE_ID/view links into /file/d/FILE_ID/preview,
 * and /drive/folders/FOLDER_ID links into embedded folder grid view for iframe preview.
 */
export function toGoogleDrivePreviewUrl(driveUrl: string): string | null {
  const fileMatch = driveUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1] && !fileMatch[1].includes('REPLACE_WITH')) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }
  const folderMatch = driveUrl.match(/\/drive\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) {
    return `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#grid`;
  }
  return null;
}

/**
 * SECTION 1: SOCIAL MEDIA WORKS
 * Add, edit, or reorder published YouTube, Facebook, Instagram, TikTok, or web links here.
 */
export const SOCIAL_MEDIA_WORKS: SocialMediaWork[] = [
  {
    id: 'cox-tune-studio',
    title: 'Cox Tune Studio — Official Channel',
    platform: 'YouTube',
    category: 'Studio Channel',
    url: 'https://www.youtube.com/@CoxTuneStudio',
    roleNote: 'Studio operations, visual direction, session multicam cuts, and channel graphics.',
    year: '2025',
    thumbnail: '/assets/aistudio/watermarked_img_6023595981406288775_a8e21327.webp',
  },
  {
    id: 'mv-1',
    title: 'Chere Ashte Mon Chay Na — Official Naat Video',
    platform: 'YouTube',
    category: 'Music Video',
    url: 'https://youtu.be/YMLlSrj3EU8?si=cCdCUyfOyW-IMIkt',
    roleNote: 'Audio & Video by iTone Studio · Presented by iTone BD (Shah Jalal Qadri).',
    year: '2024',
    thumbnail: '/assets/aistudio/YMLlSrj3EU8-SD_ea15c5e5.jpg',
  },
  {
    id: 'mv-2',
    title: 'Is Karam Ka Karoon Shukar Kaise Ada — Official Video',
    platform: 'YouTube',
    category: 'Music Video',
    url: 'https://youtu.be/ZJ5rdYiUz5M?si=_7_WjZBQ3VXo2Lnm',
    roleNote: 'Videography by Aminul Islam Amin · Audio & Video by iTone Studio (Monir Reza Qadri).',
    year: '2024',
    thumbnail: '/assets/aistudio/ZJ5rdYiUz5M-HD_4abead7c.jpg',
  },
  {
    id: 'mv-3',
    title: 'Tu Shah-e-Khuban — Official Video',
    platform: 'YouTube',
    category: 'Music Video',
    url: 'https://youtu.be/txnIKQQxjAY?si=ZsKQNuOsc0C_8efZ',
    roleNote: 'Videography by HM Aminul Islam · Presented by iTone BD (Shah Jalal Qadri).',
    year: '2024',
    thumbnail: '/assets/aistudio/txnIKQQxjAY-SD_a18a74d1.jpg',
  },
  {
    id: 'mv-4',
    title: 'Bula Lo Phir Mujhe — Urdu Naat Video',
    platform: 'YouTube',
    category: 'Music Video',
    url: 'https://youtu.be/6AAtLT-Es9U?si=IFnzZUzGviu7eMQd',
    roleNote: 'Videography, pacing, and editorial finishing (Mohammad Habibur Rahman).',
    year: '2024',
    thumbnail: '/assets/aistudio/6AAtLT-Es9U-HD_c1d27000.jpg',
  },
  {
    id: 'mv-5',
    title: 'Nobir Bhalobashay — Official Video',
    platform: 'YouTube',
    category: 'Music Video',
    url: 'https://youtu.be/gprOGoE2Z5w?si=GZXH-8S5gSkh8mRD',
    roleNote: 'Videography by HM Aminul Islam · Presented by iTone BD (Syed Takrim Ul Haque Shah).',
    year: '2024',
    thumbnail: '/assets/aistudio/gprOGoE2Z5w-HD_1763ddbe.jpg',
  },
  {
    id: 'mv-6',
    title: 'Noor E Ramzan — Ramzan Special Official Video',
    platform: 'YouTube',
    category: 'Music Video',
    url: 'https://youtu.be/_FUx8BJJgrA?si=Zsv3hPMXeJQly74g',
    roleNote: 'Videography by HM Aminul Islam · Haq Production & iTone Studio (Hafiz Arman Qadri).',
    year: '2024',
    thumbnail: '/assets/aistudio/_FUx8BJJgrA-HD_7f1ec89b.jpg',
  },
  {
    id: 'mv-7',
    title: 'Jao Modinay — Official Video',
    platform: 'YouTube',
    category: 'Music Video',
    url: 'https://youtu.be/S_IvkOqbY4I?si=L-9hY4gD_kd9VECt',
    roleNote: 'Videography by HM Aminul Islam · Presented by iTone BD (Hafiz Riyaz Qadri).',
    year: '2024',
    thumbnail: '/assets/aistudio/S_IvkOqbY4I-HD_4b3520e5.jpg',
  },
  {
    id: 'noorai-foods',
    title: 'Noorai Foods — Social Video & Brand Content',
    platform: 'Facebook',
    category: 'Social Reel',
    url: 'https://www.facebook.com/nooraifoods',
    roleNote: 'Commercial food visuals, short-form reel pacing, and social post graphics.',
    year: '2025',
    thumbnail: '/assets/aistudio/862325983_122095519341530967_1767789121375504120_n_2cf97c98.jpg',
  },
  {
    id: 'rejiq-bd',
    title: 'Rejiq BD Limited — Brand Design & Visual Media',
    platform: 'Facebook',
    category: 'Brand & Web',
    url: 'https://www.facebook.com/Rijiqbd',
    secondaryUrl: 'https://www.rijiqbd.com',
    secondaryLabel: 'Visit Site',
    roleNote: 'Graphic design, promotional video edits, and digital campaign assets.',
    year: '2024',
    thumbnail: '/assets/aistudio/Rijiq-Hero-img_039d2f6b.webp',
  },
];

/**
 * SECTION 2: UNRELEASED & PRIVATE WORKS (GOOGLE DRIVE)
 * Replace placeholder Drive URLs with your real Google Drive file links (/file/d/FILE_ID/view).
 * Make sure sharing is set to "Anyone with the link can view".
 */
export const PRIVATE_DRIVE_WORKS: PrivateDriveWork[] = [
  {
    id: 'drive-archive-folder',
    title: 'Unreleased Works Vault — 6 Video Collection',
    category: 'Reel/Edit',
    driveUrl: 'https://drive.google.com/drive/folders/1kzmy0c3OWPv1cD4AW7dBkHXyhSuYjJ9Y?usp=sharing',
    directionNotes:
      'Shared Google Drive folder containing 6 uploaded unreleased videos, client review cuts, and full-resolution project masters.',
    duration: '6 Videos',
    clientOrOrg: 'Google Drive Collection',
    thumbnail: '/src/assets/images/studio_edit_suite_sample_1797148989121.jpg',
  },
  {
    id: 'drive-gampi-institutional',
    title: 'GAMPI Campus Documentary & Admission Promo [Slot]',
    category: 'Institutional',
    driveUrl: 'https://drive.google.com/file/d/REPLACE_WITH_GAMPI_FILE_ID/view?usp=sharing',
    directionNotes:
      'Directed on-campus interviews, lab B-roll, voiceover pacing, and clean lower-third motion typography.',
    duration: '03:20',
    clientOrOrg: 'Gausul Azam Maizbhandari Polytechnic Institute',
    thumbnail: '/src/assets/images/institutional_campus_film_1797148988748.jpg',
    isPlaceholder: true,
  },
  {
    id: 'drive-commercial-cut',
    title: 'Hospitality & Culinary Commercial Spot [Slot]',
    category: 'Commercial',
    driveUrl: 'https://drive.google.com/file/d/REPLACE_WITH_COMMERCIAL_FILE_ID/view?usp=sharing',
    directionNotes:
      'High-energy 9:16 and 16:9 commercial cut featuring sound design risers, speed ramps, and warm culinary color.',
    duration: '00:45',
    clientOrOrg: 'Food & Brand Campaign',
    thumbnail: '/src/assets/images/commercial_culinary_reel_1797148987818.jpg',
    isPlaceholder: true,
  },
  {
    id: 'drive-director-draft',
    title: 'Unreleased Studio Session — Director Rough Cut [Slot]',
    category: 'Draft/Client Cut',
    driveUrl: 'https://drive.google.com/file/d/REPLACE_WITH_DRAFT_FILE_ID/view?usp=sharing',
    directionNotes:
      'Private assembly cut prepared for artist review with scratch mix, markers, and alternate performance angles.',
    duration: '04:12',
    clientOrOrg: 'Cox Tune Studio',
    thumbnail: '/src/assets/images/cox_tune_studio_session_1797148988631.jpg',
    isPlaceholder: true,
  },
];

export const EXPERIENCE_TIMELINE: ExperienceItem[] = [
  {
    id: 'exp-gampi',
    role: 'Video Director & Editor',
    organization: 'Gausul Azam Maizbhandari Polytechnic Institute (GAMPI)',
    period: 'Institutional Production',
    focus: 'Direction · Filming · Editing',
    summary:
      'Planned, shot, and edited institutional documentaries, campus highlight reels, and academic promotional films.',
  },
  {
    id: 'exp-coxtune',
    role: 'Studio Operations & Creative Production',
    organization: 'Cox Tune Studio',
    period: 'Music & Media Studio',
    focus: 'Production · Multicam · Graphics',
    summary:
      'Coordinated studio recording sessions, directed music video visuals, and managed post-production delivery.',
  },
  {
    id: 'exp-itune-rejiq',
    role: 'Graphic Designer & Video Editor',
    organization: 'I Tune.bd Studio & Rejiq BD Limited',
    period: 'Agency & Digital Brand',
    focus: 'Video Editing · Brand Design',
    summary:
      'Delivered commercial video edits, social-first motion creatives, and visual identity graphics across campaigns.',
  },
  {
    id: 'exp-marine-city',
    role: 'Designer & Online Community Moderator',
    organization: 'Marine City Group of Company',
    period: 'Corporate & Digital',
    focus: 'Visual Design · Community',
    summary:
      'Produced digital marketing visuals while managing audience communication and brand presence across social channels.',
  },
  {
    id: 'exp-ops-hospitality',
    role: 'Operations & Customer Experience',
    organization: 'HN Distribution (Nagad), Kutumbari Restaurant & Sonar Bangla Restaurant',
    period: 'Field & Hospitality',
    focus: 'Operations · Client Service',
    summary:
      'Built strong client communication, fast-paced coordination, and detail-oriented service discipline across distribution and hospitality teams.',
  },
];
