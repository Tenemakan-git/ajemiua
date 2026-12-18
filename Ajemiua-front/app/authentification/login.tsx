"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Info } from "lucide-react"
import { Bouton, CLASSE_SAISIE, Champ, MessageErreur } from "@/components/back-office/ui"
import { ChampMotDePasse } from "@/components/back-office/connexion/champ-mot-de-passe"
import { useAuth } from "@/contexts/AuthContext"
import { destinationApresConnexion } from "@/lib/api/membre"
import { LOGO, PHOTOS } from "@/lib/site"

/** Messages de l'API ramenés à des phrases claires */
function messageErreur(err: unknown): string {
  const brut = err instanceof Error ? err.message : ""
  if (!brut || /failed to fetch|networkerror|load failed/i.test(brut))
    return "Connexion au serveur impossible. Vérifie ta connexion internet puis réessaie."
  if (/too many|throttl|trop de/i.test(brut)) return "Trop de tentatives. Patiente une minute avant de réessayer."
  return brut
}

export default function LoginPage() {
  const { login, user, isLoading } = useAuth()
  const router = useRouter()
  const [matricule, setMatricule] = useState("")
  const [motDePasse, setMotDePasse] = useState("")
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  // Déjà connecté (session gardée) : on file directement au bon espace
  useEffect(() => {
    if (isLoading || !user || envoi) return
    let annule = false
    destinationApresConnexion(user).then((cible) => !annule && router.replace(cible))
    return () => {
      annule = true
    }
  }, [envoi, isLoading, router, user])

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur(null)
    if (!matricule.trim() || !motDePasse) {
      setErreur("Saisis ton matricule et ton mot de passe.")
      return
    }
    setEnvoi(true)
    try {
      // La redirection (mot de passe à changer, espace bureau ou Mon espace) est faite par le contexte
      await login({ matricule: matricule.trim(), password: motDePasse })
    } catch (err) {
      setErreur(messageErreur(err))
      setEnvoi(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-wrap bg-white font-sans text-encre">
      {/* Photo et verset : sous le formulaire sur téléphone */}
      <div className="relative flex min-h-[260px] flex-[1_1_520px] items-end overflow-hidden bg-vert text-white max-lg:order-last lg:min-h-screen">
        <Image src={PHOTOS.repasFraternel} alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_30%]" />
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,48,31,.35)_0%,rgba(8,48,31,.92)_100%)]" />
        <figure className="relative flex max-w-[640px] flex-col gap-4 p-6 sm:p-12">
          <span dir="rtl" lang="ar" className="font-arabic text-[28px] leading-[1.6] text-bleu-clair sm:text-[34px]">
            وَقُل رَّبِّ زِدْنِي عِلْمًا
          </span>
          <blockquote className="font-serif text-[22px] leading-[1.3] sm:text-[27px]">
            « Et dis : Seigneur, accrois mes connaissances. »
          </blockquote>
          <figcaption className="text-[13px] font-bold uppercase tracking-[.12em] text-menthe-fonce">Coran 20:114</figcaption>
        </figure>
      </div>

      <div className="flex flex-[1_1_460px] items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
        <form onSubmit={envoyer} noValidate className="flex w-full max-w-[420px] flex-col gap-[18px]">
          <Link href="/" className="flex items-center gap-3 self-start text-encre">
            <Image src={LOGO} alt="" width={52} height={52} className="size-[52px] object-contain" />
            <span className="font-serif text-2xl">AJEMIUA</span>
            <span className="sr-only">: retour au site</span>
          </Link>

          <div className="mt-2.5 flex flex-col gap-2">
            <h1 className="font-serif text-[34px] font-medium leading-[1.05] sm:text-[42px]">Bon retour parmi nous</h1>
            <p className="text-[15px] leading-normal text-gris">
              Connecte-toi avec le matricule reçu du bureau. Le même accès ouvre Mon espace et, pour les membres du
              bureau, l&apos;espace d&apos;administration.
            </p>
          </div>

          {erreur && <MessageErreur>{erreur}</MessageErreur>}

          <Champ label="Matricule">
            {(id) => (
              <input
                id={id}
                name="username"
                value={matricule}
                onChange={(e) => setMatricule(e.target.value)}
                autoComplete="username"
                autoCapitalize="characters"
                spellCheck={false}
                required
                disabled={envoi}
                aria-invalid={Boolean(erreur)}
                className={CLASSE_SAISIE}
              />
            )}
          </Champ>

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="mot-de-passe" className="text-sm font-semibold text-encre">
                Mot de passe
              </label>
              <Link href="/contact" className="text-[13px] font-bold text-vert hover:text-surtitre">
                Mot de passe oublié ?
              </Link>
            </div>
            <ChampMotDePasse
              id="mot-de-passe"
              name="password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              autoComplete="current-password"
              required
              disabled={envoi}
              aria-invalid={Boolean(erreur)}
            />
          </div>

          <Bouton type="submit" variante="vert" taille="md" disabled={envoi} className="w-full text-base">
            {envoi ? "Connexion…" : "Se connecter"}
          </Bouton>

          <p className="flex gap-2.5 rounded-2xl bg-bleu-pale px-4 py-3.5 text-sm leading-normal text-surtitre">
            <Info className="mt-0.5 size-[18px] flex-none" strokeWidth={1.9} aria-hidden="true" />
            <span>
              Pas encore de compte ? Les comptes sont créés par le bureau :{" "}
              <Link href="/contact" className="font-bold underline underline-offset-2">
                contacte-nous
              </Link>
              .
            </span>
          </p>
        </form>
      </div>
    </div>
  )
}
