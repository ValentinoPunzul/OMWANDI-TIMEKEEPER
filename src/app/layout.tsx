import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { TimekeeperProvider } from '@/context/timekeeper-context';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'OMWANDI Timekeeper',
  description: 'Time tracking and project hours for OMWANDI',
  icons: { icon: '/icons/Logo.svg', apple: '/icons/logo.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#1d4ed8',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <FirebaseClientProvider>
          <TimekeeperProvider>{children}</TimekeeperProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
