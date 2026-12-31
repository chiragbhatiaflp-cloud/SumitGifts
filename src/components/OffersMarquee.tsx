'use client';

import React from 'react';

interface OffersMarqueeProps {
  offersText?: string;
}

export function OffersMarquee({
  offersText = 'Same-day custom printing · Free gift wrapping · Zero minimum order · Kashmir willow cricket bats · Open daily 10 AM – 9 PM',
}: OffersMarqueeProps) {
  const items = offersText
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      className="w-full overflow-hidden border-y border-[rgba(31,27,22,0.12)] bg-[#efe9df] py-2.5"
      aria-label="Shop offers"
    >
      <div className="animate-marquee">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center gap-8 pr-8">
            {items.map((text, idx) => (
              <span
                key={`${dup}-${idx}`}
                className="inline-flex items-center gap-3 font-mono-num text-xs font-medium text-[#5e554a]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#b4532a]" aria-hidden="true" />
                <span>{text}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
