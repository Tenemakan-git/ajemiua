import type { ReactNode } from "react"
import { CoqueBureau } from "@/components/back-office/coque-bureau"

export default function LayoutBureau({ children }: { children: ReactNode }) {
  return <CoqueBureau>{children}</CoqueBureau>
}
