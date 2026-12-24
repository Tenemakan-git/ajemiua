import type { ReactNode } from "react"
import { Header } from "@/components/layout/header"
import { MotifKhatam, Photo } from "@/components/site/elements"
import { cn } from "@/lib/utils"

/** En-tête de page sur photo voilée de vert (À propos, Contact) */
export function Bandeau({
  photo,
  position = "center 40%",
  className,
  children,
}: {
  photo: string
  position?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section className="relative overflow-hidden bg-vert text-white">
      <Photo
        src={photo}
        sizes="100vw"
        priority
        position={position}
        className="scale-[1.03] blur-[2px] grayscale-[.35]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,74,49,.96)_0%,rgba(11,74,49,.86)_50%,rgba(11,74,49,.66)_100%)]"
      />
      <MotifKhatam id="motif-bandeau" />
      <Header variant="transparent" />
      <div className={cn("relative mx-auto max-w-[1280px] px-5 sm:px-10", className)}>{children}</div>
    </section>
  )
}
