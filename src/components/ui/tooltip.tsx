"use client"

import React from "react"
import { cn } from "@/lib/utils"

function TooltipProvider({ children }: { children: React.ReactNode; delay?: number }) {
  return <>{children}</>
}

function Tooltip({ children, ...props }: any) {
  return <div data-slot="tooltip" {...props}>{children}</div>
}

function TooltipTrigger({ children, ...props }: any) {
  return <div data-slot="tooltip-trigger" {...props}>{children}</div>
}

function TooltipContent({ className, children, ...props }: any) {
  return (
    <div
      data-slot="tooltip-content"
      className={cn("z-50 hidden group-hover/tooltip:block", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }

