import type { ReactNode } from "react"
import { CoqueMembre } from "@/components/back-office/membre/coque-membre"

export default function LayoutMonEspace({ children }: { children: ReactNode }) {
  return <CoqueMembre>{children}</CoqueMembre>
}
