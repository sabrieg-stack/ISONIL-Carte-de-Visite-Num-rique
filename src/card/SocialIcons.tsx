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
      strokeWidth={1.75}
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

/**
 * Official WhatsApp emblem: outer speech bubble with lower-left tail
 * and centered phone handset, rendered cleanly with evenodd fill.
 */
export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      clipRule="evenodd"
      aria-hidden="true"
      {...props}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.39-4.19-1.15l-.3-.17-3.12.82.83-3.04-.2-.32a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24M8.53 7.33c-.16 0-.43.06-.66.31-.22.25-.86.84-.86 2.05s.88 2.38 1 2.55c.13.16 1.71 2.68 4.19 3.65 2.06.81 2.48.65 2.93.61.45-.04 1.44-.59 1.64-1.16.21-.57.21-1.05.15-1.16-.06-.1-.23-.16-.48-.29-.25-.12-1.48-.73-1.71-.81-.23-.08-.4-.13-.56.12-.17.25-.64.81-.79.98-.14.16-.29.18-.54.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.36-.77-1.85-.19-.46-.4-.4-.56-.41h-.47Z" />
    </svg>
  );
}

