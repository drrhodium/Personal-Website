import type { Viewport } from 'next';
import Hangar from '@/components/hangar/Hangar';

// The home page: the interactive 3D desk. Its title, description and sharing details come from app/layout.tsx.
// The text version lives at /text and is one click away from the chip in the corner.
export const viewport: Viewport = { themeColor: '#07080a' };

export default function Page() {
  return (
    <>
      {/* Start the first frame, the scene and the two display fonts downloading before any script runs.
          The scene address must match the one in components/hangar/scene.ts. */}
      <link rel="preload" href="/hangar/desk-loading.jpg" as="image" media="(min-aspect-ratio: 21/20)" />
      <link rel="preload" href="/hangar/hangar-baked.glb?v=night-6" as="fetch" crossOrigin="anonymous" />
      <link rel="preload" href="/hangar/fonts/vt323.ttf" as="font" type="font/ttf" crossOrigin="anonymous" />
      <link rel="preload" href="/hangar/fonts/archivo-expanded.ttf" as="font" type="font/ttf" crossOrigin="anonymous" />
      <Hangar />
    </>
  );
}
