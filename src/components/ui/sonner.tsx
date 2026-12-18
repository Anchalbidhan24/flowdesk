"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-[#53664D]" />,
        info: <InfoIcon className="size-4 text-[#686761]" />,
        warning: <TriangleAlertIcon className="size-4 text-[#806746]" />,
        error: <OctagonXIcon className="size-4 text-[#A65F75]" />,
        loading: <Loader2Icon className="size-4 animate-spin text-[#272727]" />,
      }}
      style={
        {
          "--normal-bg": "#FFFFFF",
          "--normal-text": "#272727",
          "--normal-border": "#E8E5DE",
          "--border-radius": "8px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "shadow-xs border border-[#E8E5DE] rounded-lg bg-[#FFFFFF] text-[#272727]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
