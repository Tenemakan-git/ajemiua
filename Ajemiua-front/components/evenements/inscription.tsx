"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { Loader2, Users, X } from "lucide-react"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { BlocDate, Bouton, Photo } from "@/components/site/elements"
import { debutEvenement, resumeEvenement } from "@/lib/evenements"
import type { Evenement, User } from "@/types"
import { imageEvenement } from "./outils"

const champ =
  "min-h-[52px] w-full rounded-[14px] border border-bordure bg-[#F6F9F7] px-4 text-[15px] text-encre outline-none transition-colors placeholder:text-discret focus:border-bleu-fonce focus:bg-white"

export interface Coordonnees {
  nom: string
  email: string
  telephone: string
}

export function Inscription({
  evenement,
  utilisateur,
  envoi,
  onFermer,
  onConfirmer,
}: {
  evenement: Evenement | null
  utilisateur: User | null
  envoi: boolean
  onFermer: () => void
  onConfirmer: (coordonnees: Coordonnees) => void
}) {
  const [nom, setNom] = useState("")
  const [email, setEmail] = useState("")
  const [telephone, setTelephone] = useState("")

  useEffect(() => {
    if (evenement) {
      setNom("")
      setEmail("")
      setTelephone("")
    }
  }, [evenement])

  const envoyer = (ev: FormEvent) => {
    ev.preventDefault()
    onConfirmer({ nom: nom.trim(), email: email.trim(), telephone: telephone.trim() })
  }

  const image = evenement ? imageEvenement(evenement) : null
  const inscrits = evenement?.inscriptions_count ?? 0

  return (
    <Dialog open={!!evenement} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92vh] max-w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-[30px] border-0 bg-white p-0 shadow-[0_50px_120px_rgba(0,0,0,.45)] sm:max-w-[980px]"
      >
        {evenement && (
          <div className="flex flex-wrap">
            <div className="relative flex min-h-[260px] min-w-0 flex-[1_1_340px] items-end bg-vert text-white sm:min-h-[420px]">
              {image && <Photo src={image} alt="" sizes="(min-width: 1024px) 420px, 100vw" />}
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,48,31,0)_40%,rgba(8,48,31,.95)_100%)]"
              />
              <div className="relative flex flex-col gap-3 p-7">
                <div className="flex items-center gap-3.5">
                  <BlocDate date={debutEvenement(evenement)} />
                  <span className="flex flex-col gap-[3px]">
                    {evenement.type && (
                      <span className="text-xs font-bold uppercase tracking-[.08em] text-bleu-clair">{evenement.type}</span>
                    )}
                    <span className="text-sm text-menthe">{resumeEvenement(evenement)}</span>
                  </span>
                </div>
                <span className="font-serif text-[28px] leading-[1.15]">{evenement.titre}</span>
              </div>
            </div>

            <form onSubmit={envoyer} className="flex min-w-0 flex-[1.2_1_420px] flex-col gap-5 p-6 sm:p-10">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1.5">
                  <DialogTitle className="font-serif text-[34px] font-normal leading-[1.1] text-encre">
                    Réserver ma place
                  </DialogTitle>
                  <DialogDescription className="text-[15px] text-gris">
                    {utilisateur
                      ? "Un clic suffit : votre compte membre sert d’inscription."
                      : "Indiquez votre nom et votre e-mail pour vous inscrire."}
                  </DialogDescription>
                </div>
                <DialogClose
                  aria-label="Fermer"
                  className="flex size-11 flex-none items-center justify-center rounded-full bg-brume text-encre transition-colors hover:bg-trait"
                >
                  <X className="size-[18px]" />
                </DialogClose>
              </div>

              {utilisateur ? (
                <p className="flex items-center gap-3 rounded-[14px] bg-bleu-pale px-3.5 py-3 text-sm text-surtitre">
                  <span className="flex size-[34px] flex-none items-center justify-center rounded-full bg-bleu-fonce text-sm font-bold text-white">
                    {(utilisateur.prenom || utilisateur.nom || "?").charAt(0).toUpperCase()}
                  </span>
                  <span>
                    Connecté en tant que{" "}
                    <strong>{[utilisateur.prenom, utilisateur.nom].filter(Boolean).join(" ") || utilisateur.matricule}</strong>
                  </span>
                </p>
              ) : (
                <>
                  <p className="rounded-[14px] bg-bleu-pale px-3.5 py-3 text-sm text-surtitre">
                    Membre de l’AJEMIUA ?{" "}
                    <Link href="/authentification/login" className="font-bold underline underline-offset-2">
                      Connectez-vous
                    </Link>{" "}
                    pour vous inscrire en un clic.
                  </p>
                  <label className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-encre">
                      Nom complet <span className="text-bleu-fonce">*</span>
                    </span>
                    <input required autoComplete="name" value={nom} onChange={(e) => setNom(e.target.value)} className={champ} />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-encre">
                      E-mail <span className="text-bleu-fonce">*</span>
                    </span>
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={champ}
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-encre">Téléphone</span>
                    <input
                      type="tel"
                      autoComplete="tel"
                      placeholder="+225 07 00 00 00 00"
                      value={telephone}
                      onChange={(e) => setTelephone(e.target.value)}
                      className={champ}
                    />
                  </label>
                </>
              )}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3.5 pt-2">
                <span className="inline-flex items-center gap-2 text-sm text-gris">
                  <Users className="size-4" aria-hidden="true" />
                  {inscrits > 0 ? `${inscrits} ${inscrits > 1 ? "personnes inscrites" : "personne inscrite"}` : "Soyez le premier inscrit"}
                </span>
                <Bouton type="submit" taille="lg" disabled={envoi} className="shadow-[0_14px_30px_rgba(11,74,49,.25)]">
                  {envoi && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  Confirmer mon inscription
                </Bouton>
              </div>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
