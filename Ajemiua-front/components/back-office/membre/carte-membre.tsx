import Image from "next/image"
import { formater } from "@/lib/dates"
import { LOGO } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { User } from "@/types"
import { initiales } from "../ui"

/** « oct. 2024 » */
export const moisAdhesion = (user: Pick<User, "date_joined">) =>
  formater(user.date_joined, { month: "short", year: "numeric" })

/**
 * Carte de membre : photo (sinon initiales), nom, filière, matricule et date d'adhésion.
 */
export function CarteMembre({ user, className }: { user: User; className?: string }) {
  const nom = `${user.prenom} ${user.nom}`
  const depuis = moisAdhesion(user)
  return (
    <div
      role="group"
      aria-label={`Carte de membre de ${nom}`}
      className={cn(
        "relative aspect-[1.586/1] w-full max-w-[430px] flex-none overflow-hidden rounded-[20px] bg-[linear-gradient(135deg,#0E5A3C_0%,#0B4A31_55%,#083826_100%)] text-white shadow-[0_30px_50px_-18px_rgba(11,74,49,.55),0_6px_14px_rgba(11,74,49,.18)] [container-type:inline-size]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute -right-[60px] -top-[60px] size-[220px] rounded-full bg-[radial-gradient(circle,rgba(42,168,224,.35),transparent_70%)]"
      />
      <div className="relative flex h-full flex-col p-[5cqw]">
        <div className="flex items-center gap-2.5">
          <Image
            src={LOGO}
            alt=""
            width={36}
            height={36}
            className="size-[8.5cqw] max-h-9 max-w-9 rounded-full bg-white object-contain"
          />
          <div className="leading-tight">
            <div className="text-[clamp(12px,3.3cqw,14px)] font-bold tracking-[.1em]">AJEMIUA</div>
            <div className="text-[clamp(9px,2.4cqw,10px)] uppercase tracking-[.06em] text-menthe-fonce">Carte de membre</div>
          </div>
          <span lang="ar" className="ml-auto font-arabic text-[clamp(14px,4.4cqw,19px)] text-[#F1D9A6]">
            عضو
          </span>
        </div>

        <div className="mt-auto flex items-end gap-3.5">
          {user.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.photo}
              alt=""
              className="aspect-[4/5] w-[17cqw] max-w-[73px] flex-none rounded-[10px] border-2 border-white/85 object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex aspect-[4/5] w-[17cqw] max-w-[73px] flex-none items-center justify-center rounded-[10px] border-2 border-white/85 bg-white/10 font-serif text-[clamp(18px,6cqw,26px)]"
            >
              {initiales(nom) || "?"}
            </span>
          )}
          <div className="min-w-0 flex-1 leading-snug">
            <div className="truncate font-serif text-[clamp(17px,5.4cqw,23px)] font-medium">{nom}</div>
            {user.filiere && <div className="truncate text-[clamp(10px,2.8cqw,12px)] text-menthe">{user.filiere}</div>}
            <div className="mt-1.5 text-[clamp(10px,2.8cqw,12px)] font-semibold tracking-[.08em]">{user.matricule}</div>
          </div>
        </div>
        {depuis && (
          <div className="mt-2.5 text-[clamp(9px,2.2cqw,10px)] tracking-[.04em] text-menthe-fonce">Membre depuis {depuis}</div>
        )}
      </div>
    </div>
  )
}
