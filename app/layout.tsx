import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import './globals.css';
export const metadata: Metadata = {
  title: 'Objavi — vaš salon, u svom najboljem izdanju',
  description:
    'Vaši termini, sadržaj i lokalni marketing na jednom mirnom mjestu.',
  applicationName: 'Objavi',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/favicon.svg' },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hr">
      <body>{children}</body>
    </html>
  );
}
