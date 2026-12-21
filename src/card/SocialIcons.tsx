import type { SVGProps } from 'react';

/**
 * Clean, optically centered LinkedIn "in" monogram (no boxed outer frame)
 * designed to sit natively inside dark-navy UI surfaces without looking pasted on.
 */
export function LinkedInIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <circle cx="6.25" cy="6.25" r="1.95" />
      <rect x="4.5" y="10" width="3.5" height="10.2" rx="0.6" />
      <path d="M11 10h3.35v1.45h.05c.58-.96 1.72-1.75 3.35-1.75 3.15 0 4.25 1.95 4.25 4.88v5.62h-3.5v-4.95c0-1.35-.45-2.32-1.72-2.32-1.22 0-1.93.84-2.16 1.65-.08.28-.12.66-.12 1.05v4.57H11V10z" />
    </svg>
  );
}

/**
 * Optically centered, precision-balanced Facebook "f" monogram.
 */
export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M13.65 21.5v-8.4h2.85l.48-3.35h-3.33V7.62c0-.98.3-1.65 1.72-1.65h1.78V2.98c-.32-.04-1.38-.13-2.62-.13-2.6 0-4.38 1.56-4.38 4.44v2.46H7.25v3.35h2.9v8.4h3.5z" />
    </svg>
  );
}

/**
 * Razor-sharp geometric Instagram emblem rendered with crisp vector strokes
 * matching Lucide icon optical weight and smooth antialiasing.
 */
export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="3" width="18" height="18" rx="5.2" />
      <circle cx="12" cy="12" r="4.1" />
      <circle cx="17.35" cy="6.65" r="1.05" fill="currentColor" stroke="none" />
    </svg>
  );
}
