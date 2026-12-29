import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#0F172A" />
        {/* Minimalist Indian gateway arch + compass meridian */}
        <path
          d="M9 23V14.5C9 10.634 12.134 7.5 16 7.5C19.866 7.5 23 10.634 23 14.5V23"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M12.75 23V15.5C12.75 13.705 14.205 12.25 16 12.25C17.795 12.25 19.25 13.705 19.25 15.5V23"
          stroke="#EA580C"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="16" cy="17.2" r="1.5" fill="#FFFFFF" />
      </svg>
      <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#0F172A]">
        Book <span className="text-[#EA580C]">India</span>
      </span>
    </span>
  );
};
