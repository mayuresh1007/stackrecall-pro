import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import './globals.css';

const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const hasValidClerkKey = Boolean(clerkPublishableKey && !clerkPublishableKey.includes('your_'));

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
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0B0D11' },
    { media: '(prefers-color-scheme: light)', color: '#F6F7F9' }
  ]
};

// Synchronously apply persisted theme before hydration to avoid dark/light flash
const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('stackrecall_theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({ children }) {
  const appContent = hasValidClerkKey ? (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: '#5B6AF0',
          colorBackground: '#12151B',
          colorInputBackground: '#191D26',
          colorInputText: '#F4F6FA',
          colorText: '#F4F6FA',
          colorTextSecondary: '#B3BCCB',
        }
      }}
    >
      {children}
    </ClerkProvider>
  ) : (
    children
  );

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{appContent}</body>
    </html>
  );
}
