"use client"

import { motion } from "framer-motion"
import { ReactNode } from "react"

interface HoverLiftProps {
  children: ReactNode
  className?: string
  scale?: number
}

export function HoverLift({ children, className = "", scale = 1.05 }: HoverLiftProps) {
  return (
    <motion.div
      whileHover={{ scale, y: -5 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

