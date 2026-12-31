import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { TapGiftsEffect } from '@/components/TapGiftsEffect';

export const metadata: Metadata = {
  title: 'Sumit Gifts — Toys, Essentials, Sports & Custom Printing',
  description:
    'Sumit Gift Centre in Nagri, Palampur — Toys, everyday essentials, Kashmir willow cricket bats, badminton kits, and same-day custom printing on tees, mugs, and photos.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">
        <CartProvider>
          <TapGiftsEffect />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
