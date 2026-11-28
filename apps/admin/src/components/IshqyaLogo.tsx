import React from 'react';

interface IshqyaLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  tagline?: string;
}

/**
 * ISHQYA brand emblem matching the mobile & web apps:
 * rounded purple-to-pink video-camera speech bubble with smile, lens, and spark rays.
 */
export function IshqyaLogo({
  size = 40,
  showWordmark = true,
  showTagline = false,
  tagline = 'RANDOM VIDEO CHAT',
}: IshqyaLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="ishqyaAdminGrad"
            x1="14"
            y1="26"
            x2="104"
            y2="98"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#8B5CF6" />
            <stop offset="0.52" stopColor="#C026D3" />
            <stop offset="1" stopColor="#FF4D9D" />
          </linearGradient>
        </defs>

        {/* Three spark rays top-right */}
        <path
          d="M78 24L81 14M87 29L96 22M91 37L101 35"
          stroke="url(#ishqyaAdminGrad)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Rounded camera-bubble body */}
        <rect
          x="18"
          y="34"
          width="62"
          height="54"
          rx="18"
          stroke="url(#ishqyaAdminGrad)"
          strokeWidth="9"
          fill="#0D0B12"
        />

        {/* Speech bubble pointer bottom-left */}
        <path d="M27 83L21 97L38 87Z" fill="url(#ishqyaAdminGrad)" />

        {/* Friendly smile inside */}
        <path
          d="M39 61C43 68 55 68 59 61"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Video camera lens trapezoid on right */}
        <path
          d="M84 52L101 41C103.5 39.5 106 41.2 106 44.2V77.8C106 80.8 103.5 82.5 101 81L84 70V52Z"
          fill="url(#ishqyaAdminGrad)"
        />
      </svg>

      {(showWordmark || showTagline) && (
        <div className="flex flex-col leading-none">
          {showWordmark && (
            <span className="inline-flex items-center font-black tracking-[0.18em] text-lg text-white">
              ISH
              <span className="relative inline-flex items-center justify-center">
                O
                <span
                  aria-hidden="true"
                  className="absolute bottom-[1px] right-[2px] w-2.5 h-[3.5px] rounded-full bg-[#E838B8] rotate-[42deg]"
                />
              </span>
              YA
            </span>
          )}
          {showTagline && (
            <span className="text-[9px] font-semibold tracking-[0.24em] text-[#B8AEBB] mt-1">
              {tagline}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
