import { notFound } from 'next/navigation';

// Any unknown address under /vi or /en: show the site's own 404 page
// ([locale]/not-found.tsx, with header, footer and the visitor's language)
// instead of Next.js's bare default (23/12/2026 audit).
export default function CatchAllNotFound() {
  notFound();
}
