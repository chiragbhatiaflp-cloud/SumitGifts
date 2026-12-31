import React from 'react';
import Link from 'next/link';

interface FooterProps {
  shopName?: string;
  footerText?: string;
}

export function Footer({
  shopName = 'Sumit Gifts',
  footerText = 'Sumit Gift Centre · Nagri, Palampur · Open Daily 10 AM – 9 PM',
}: FooterProps) {
  return (
    <footer className="bg-[#1f1b16] text-[#fdfbf7]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="font-display text-2xl">{shopName}</div>
          <p className="mt-2 text-sm text-[#fdfbf7]/70">
            Toys, everyday essentials, sports gear, and same-day custom printing in Nagri, Palampur.
          </p>
        </div>

        <div>
          <div className="font-mono-num text-xs text-[#fdfbf7]/55">Departments</div>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            <li><Link href="/category/toys" className="hover:underline">Toys</Link></li>
            <li><Link href="/category/essentials" className="hover:underline">Essentials</Link></li>
            <li><Link href="/category/sports" className="hover:underline">Sports &amp; Gaming</Link></li>
            <li><Link href="/category/custom-printing" className="hover:underline">Custom Printing</Link></li>
          </ul>
        </div>

        <div>
          <div className="font-mono-num text-xs text-[#fdfbf7]/55">Customer</div>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            <li><Link href="/bag" className="hover:underline">Shopping Bag</Link></li>
            <li><Link href="/orders" className="hover:underline">My Orders</Link></li>
            <li><Link href="/login" className="hover:underline">Login</Link></li>
            <li><Link href="/signup" className="hover:underline">Create Account</Link></li>
          </ul>
        </div>

        <div>
          <div className="font-mono-num text-xs text-[#fdfbf7]/55">Management</div>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            <li><Link href="/admin" className="hover:underline">Admin Portal</Link></li>
            <li><a href="tel:+918894998292" className="hover:underline">+91 88949 98292</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#fdfbf7]/12">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono-num text-xs text-[#fdfbf7]/65 sm:px-6">
          <span>{footerText}</span>
          <span>Same-Day Tees, Mugs &amp; Photo Printing</span>
        </div>
      </div>
    </footer>
  );
}
