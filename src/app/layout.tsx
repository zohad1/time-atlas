import type { Metadata, Viewport } from 'next';
import './globals.css';

const description =
  'Drag through 5,000 years of borders on a globe, or pin any city and see everyone who ruled it.';

export const metadata: Metadata = {
  title: 'Time Atlas: who ruled your city?',
  description,
  openGraph: { title: 'Time Atlas: who ruled your city?', description, type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#1d4257' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
