import React from "react";
import { cn } from "cn";

interface FlowdeskLogoProps {
  size?: number;
  className?: string;
}

/**
 * Minimal Flowdesk workflow mark:
 * charcoal container with a smooth continuous stage-flow line and subtle lavender output node.
 */
export function FlowdeskLogo({ size = 32, className }: FlowdeskLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect x="1" y="1" width="34" height="34" rx="8" fill="#272727" />
      <path
        d="M19.5 12.5H26"
        stroke="#FFFFFF"
        strokeOpacity="0.4"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M10 23.5H16.5"
        stroke="#FFFFFF"
        strokeOpacity="0.4"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M10 12.5H15C16.933 12.5 18.5 14.067 18.5 16V20C18.5 21.933 20.067 23.5 22 23.5H26"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="10" cy="12.5" r="2.2" fill="#FFFFFF" />
      <circle cx="26" cy="23.5" r="2.4" fill="#EAE5F4" />
    </svg>
  );
}
