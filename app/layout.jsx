import './tailwind-compiled.css';
import './globals.css';

export const metadata = {
  metadataBase: new URL('https://stackrecall.pro'),
  title: 'StackRecall Pro — The Neuroscience-Backed Learning Operating System',
  description:
    'Master complex subjects with science-backed focus sprints, 20x hippocampal gap pauses, closed-book Feynman blurts, and 1-3-7-21 spaced repetition.',
  applicationName: 'StackRecall Pro',
  authors: [{ name: 'StackRecall Team' }],
  keywords: [
    'spaced repetition',
    'neuroscience learning',
    'focus sprint',
    'feynman technique',
    'active recall',
    'huberman gap effect',
    'learning engine',
    'study system',
    'flashcards',
    'spaced retrieval'
  ],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }
    ],
    shortcut: '/favicon.ico'
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'StackRecall Pro — The Neuroscience-Backed Learning Operating System',
    description:
      'Master complex subjects with science-backed focus sprints, hippocampal gap pauses, and 1-3-7-21 spaced repetition.',
    url: 'https://stackrecall.pro',
    siteName: 'StackRecall Pro',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'StackRecall Pro — The Neuroscience-Backed Learning Operating System'
      }
    ],
    locale: 'en_US',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StackRecall Pro — The Neuroscience-Backed Learning OS',
    description:
      'Science-backed learning engine with focus sprints, hippocampal gap pauses, and spaced repetition.',
    images: ['/og-image.png'],
    creator: '@StackRecall'
  }
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0D0E11',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
