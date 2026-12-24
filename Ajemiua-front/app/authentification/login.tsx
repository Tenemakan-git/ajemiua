"use client"

import { destinationApresConnexion } from "@/lib/api"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Info } from "lucide-react"
import { Bouton, CLASSE_SAISIE, Champ, MessageErreur } from "@/components/back-office/ui"
import { CadreConnexion, LogoConnexion } from "@/components/back-office/connexion/cadre-connexion"
import { ChampMotDePasse } from "@/components/back-office/connexion/champ-mot-de-passe"
import { useAuth } from "@/contexts/AuthContext"
import { useParametresPublics } from "@/hooks/use-contact"
import { ComptesDemo } from "@/components/demo/demo"

/** Messages de l'API ramenés à des phrases claires */
function messageErreur(err: unknown): string {
  const brut = err instanceof Error ? err.message : ""
  if (!brut || /failed to fetch|networkerror|load failed/i.test(brut))
    return "Connexion au serveur impossible. Vérifie ta connexion internet puis réessaie."
  // Compte bloqué après trop d'échecs : l'API indique la durée
  if (/Réessaie dans/.test(brut)) return brut
  if (/too many|throttl|trop de/i.test(brut)) return "Trop de tentatives. Patiente une minute avant de réessayer."
  return brut
}

export default function LoginPage() {
  const { login, user, isLoading } = useAuth()
  const router = useRouter()
  const reglages = useParametresPublics()
  const [matricule, setMatricule] = useState("")
  const [motDePasse, setMotDePasse] = useState("")
  const [rester, setRester] = useState(true)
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
      await login({ matricule: matricule.trim(), password: motDePasse }, rester)
    } catch (err) {
      setErreur(messageErreur(err))
      setEnvoi(false)
    }
  }

  return (
    <CadreConnexion>
        <form onSubmit={envoyer} noValidate className="flex w-full max-w-[420px] flex-col gap-[18px]">
          <LogoConnexion />

          <div className="mt-2.5 flex flex-col gap-2">
            <h1 className="font-serif text-[34px] font-medium leading-[1.05] sm:text-[42px]">Bon retour parmi nous</h1>
            <p className="text-[15px] leading-normal text-gris">
              Connecte-toi avec le matricule reçu du bureau. Le même accès ouvre Mon espace et, pour les membres du
              bureau, l&apos;espace d&apos;administration.
            </p>
          </div>

          <ComptesDemo
            onChoisir={(m, p) => {
              setMatricule(m)
              setMotDePasse(p)
              setErreur(null)
            }}
          />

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

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-texte">
            <input
              type="checkbox"
              checked={rester}
              onChange={(e) => setRester(e.target.checked)}
              disabled={envoi}
              className="size-[18px] flex-none accent-[#0B4A31]"
            />
            Rester connecté sur cet appareil
          </label>

          <Bouton type="submit" variante="vert" taille="md" disabled={envoi} className="w-full text-base">
            {envoi ? "Connexion…" : "Se connecter"}
          </Bouton>

          <p className="flex gap-2.5 rounded-2xl bg-bleu-pale px-4 py-3.5 text-sm leading-normal text-surtitre">
            <Info className="mt-0.5 size-[18px] flex-none" strokeWidth={1.9} aria-hidden="true" />
            <span>
              Pas encore de compte ?{" "}
              {reglages?.adhesions_ouvertes === false ? (
                <>
                  Les comptes sont créés par le bureau :{" "}
                  <Link href="/contact" className="font-bold underline underline-offset-2">
                    contacte-nous
                  </Link>
                  .
                </>
              ) : (
                <>
                  <Link href="/authentification/adhesion" className="font-bold underline underline-offset-2">
                    Fais ta demande d&apos;adhésion
                  </Link>{" "}
                  : le bureau la valide et te transmet ton matricule.
                </>
              )}
            </span>
          </p>
        </form>
    </CadreConnexion>
  )
}
