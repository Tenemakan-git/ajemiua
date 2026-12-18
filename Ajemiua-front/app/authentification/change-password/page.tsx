"use client"

import { useEffect } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { KeyRound } from "lucide-react"
import {
  FormulaireMotDePasse,
  MOT_DE_PASSE_PAR_DEFAUT,
} from "@/components/back-office/connexion/formulaire-mot-de-passe"
import { useAuth } from "@/contexts/AuthContext"
import { destinationApresConnexion } from "@/lib/api/membre"
import { PHOTOS } from "@/lib/site"

/** Changement de mot de passe, obligatoire à la première connexion */
export default function ChangePasswordPage() {
  const { user, isAuthenticated, isLoading, refreshUser, logout } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/authentification/login")
  }, [isAuthenticated, isLoading, router])

  const premiere = user?.password_changed === false

  const terminer = async () => {
    await refreshUser()
    router.push(await destinationApresConnexion({ is_admin: Boolean(user?.is_admin), password_changed: true }))
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-vert-nuit px-4 py-12 font-sans text-encre sm:px-5">
      <Image
        src={PHOTOS.amphiConference}
        alt=""
        fill
        priority
        sizes="100vw"
        className="scale-[1.06] object-cover blur-[6px] saturate-[.8]"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-[rgba(8,48,31,.8)]" />

      <main className="relative flex w-full max-w-[520px] flex-col gap-[18px] rounded-[28px] bg-white p-5 shadow-[0_40px_100px_rgba(0,0,0,.35)] sm:p-10">
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-bleu-pale text-surtitre">
          <KeyRound className="size-[26px]" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="font-serif text-[30px] font-medium leading-[1.1] sm:text-[36px]">
            {premiere && user ? `Bienvenue, ${user.prenom}` : "Changer de mot de passe"}
          </h1>
          <p className="text-[15px] leading-normal text-gris">
            {premiere
              ? "C'est ta première connexion. Choisis ton propre mot de passe pour remplacer celui donné par le bureau."
              : "Choisis un nouveau mot de passe pour ton compte."}
          </p>
        </div>

        {user ? (
          <FormulaireMotDePasse
            user={user}
            libelleAncien={premiere ? "Mot de passe reçu du bureau" : "Mot de passe actuel"}
            aideAncien={premiere ? `Celui utilisé pour te connecter (par défaut : ${MOT_DE_PASSE_PAR_DEFAUT}).` : undefined}
            libelleBouton="Enregistrer et continuer"
            boutonPleineLargeur
            onSucces={terminer}
          />
        ) : (
          <div className="h-40 animate-pulse rounded-2xl bg-[#E9F1EC]" aria-label="Chargement" />
        )}

        <button
          type="button"
          onClick={() => logout()}
          className="self-center text-sm font-semibold text-gris underline underline-offset-2 hover:text-vert"
        >
          Se déconnecter
        </button>
      </main>
    </div>
  )
}
