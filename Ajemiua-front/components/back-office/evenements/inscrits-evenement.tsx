"use client"

import { useMemo, useState } from "react"
import { Download, Trash2, Users } from "lucide-react"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { DataService } from "@/lib/api/data"
import type { InscriptionEvenement } from "@/types"
import {
  Avatar,
  Bouton,
  BoutonIcone,
  Carte,
  Etiquette,
  MessageErreur,
  Recherche,
  Squelette,
  Tableau,
  Vide,
  type Colonne,
} from "../ui"
import { dateInscription, exporterInscritsCsv, nomInscrit, telephoneInscrit } from "./outils"

/** Petite carte de synthèse : nombre d'inscrits, membres / invités, export CSV */
export function ResumeInscriptions({
  inscrits,
  chargement,
  titreEvenement,
}: {
  inscrits: InscriptionEvenement[]
  chargement: boolean
  titreEvenement: string
}) {
  const membres = inscrits.filter((i) => !!i.user).length
  const invites = inscrits.length - membres
  return (
    <Carte className="flex flex-col gap-3.5 p-5">
      <h2 className="text-base font-bold text-encre">Inscriptions</h2>
      {chargement ? (
        <Squelette lignes={2} />
      ) : (
        <>
          <p className="flex items-baseline gap-2">
            <span className="font-serif text-[44px] leading-none text-encre">{inscrits.length}</span>
            <span className="text-sm text-texte">inscrit{inscrits.length > 1 ? "s" : ""}</span>
          </p>
          <p className="flex flex-wrap gap-4 text-[13px] text-texte">
            <span>
              {membres} membre{membres > 1 ? "s" : ""}
            </span>
            <span>
              {invites} invité{invites > 1 ? "s" : ""}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Bouton
              variante="discret"
              taille="sm"
              className="min-h-10"
              disabled={inscrits.length === 0}
              onClick={() => exporterInscritsCsv(inscrits, titreEvenement)}
            >
              <Download className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Exporter (CSV)
            </Bouton>
            <a href="#inscrits" className="inline-flex min-h-10 items-center px-2 text-sm font-bold text-vert hover:text-surtitre">
              Voir la liste
            </a>
          </div>
        </>
      )}
    </Carte>
  )
}

/** Tableau des inscrits d'un événement (ancre #inscrits), avec recherche et suppression */
export function ListeInscrits({
  inscrits,
  chargement,
  erreur,
  onRecharger,
  onSupprime,
  peutSupprimer,
  titreEvenement,
}: {
  inscrits: InscriptionEvenement[]
  chargement: boolean
  erreur: string | null
  onRecharger: () => void
  onSupprime: (id: number) => void
  peutSupprimer: boolean
  titreEvenement: string
}) {
  const { toast } = useToast()
  const [recherche, setRecherche] = useState("")
  const [aSupprimer, setASupprimer] = useState<InscriptionEvenement | null>(null)
  const [suppression, setSuppression] = useState(false)

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    const tries = [...inscrits].sort(
      (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
    )
    if (!q) return tries
    return tries.filter((i) =>
      [nomInscrit(i), i.user_matricule, i.email, telephoneInscrit(i)].filter(Boolean).join(" ").toLowerCase().includes(q),
    )
  }, [inscrits, recherche])

  const supprimer = async () => {
    if (!aSupprimer) return
    setSuppression(true)
    try {
      await DataService.deleteInscriptionEvenement(aSupprimer.id)
      onSupprime(aSupprimer.id)
      toast({ title: "Inscription supprimée", description: nomInscrit(aSupprimer) })
      setASupprimer(null)
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Suppression impossible",
        variant: "destructive",
      })
    } finally {
      setSuppression(false)
    }
  }

  const colonnes: Colonne<InscriptionEvenement>[] = [
    {
      cle: "nom",
      titre: "Nom",
      className: "w-[30%]",
      rendu: (i) => (
        <span className="flex items-center gap-3">
          <Avatar nom={nomInscrit(i)} taille={34} />
          <b className="text-encre">{nomInscrit(i)}</b>
        </span>
      ),
    },
    { cle: "matricule", titre: "Matricule", rendu: (i) => i.user_matricule || "—", className: "whitespace-nowrap" },
    { cle: "email", titre: "E-mail", rendu: (i) => i.email || "—" },
    { cle: "telephone", titre: "Téléphone", rendu: (i) => telephoneInscrit(i) || "—", className: "whitespace-nowrap" },
    {
      cle: "statut",
      titre: "Statut",
      rendu: (i) => <Etiquette ton={i.user ? "ok" : "or"}>{i.user ? "Membre" : "Invité"}</Etiquette>,
    },
    {
      cle: "date",
      titre: "Inscrit le",
      rendu: (i) => dateInscription(i.created_at) || "—",
      className: "whitespace-nowrap text-texte",
    },
  ]
  if (peutSupprimer) {
    colonnes.push({
      cle: "actions",
      titre: <span className="sr-only">Actions</span>,
      className: "w-14 text-right",
      rendu: (i) => (
        <BoutonIcone icone={Trash2} danger label={`Supprimer l'inscription de ${nomInscrit(i)}`} onClick={() => setASupprimer(i)} />
      ),
    })
  }

  return (
    <Carte id="inscrits" className="flex scroll-mt-6 flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-[26px] font-medium text-encre">
          Inscrits <span className="text-texte">· {inscrits.length}</span>
        </h2>
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <Recherche
            valeur={recherche}
            onChange={setRecherche}
            placeholder="Rechercher un inscrit"
            label="Rechercher un inscrit"
            className="flex-1 sm:w-[240px] sm:flex-none"
          />
          <Bouton
            variante="discret"
            taille="sm"
            className="min-h-11"
            disabled={inscrits.length === 0}
            onClick={() => exporterInscritsCsv(inscrits, titreEvenement)}
          >
            <Download className="size-4" strokeWidth={1.9} aria-hidden="true" />
            CSV
          </Bouton>
        </div>
      </div>

      {erreur ? (
        <MessageErreur onReessayer={onRecharger}>{erreur}</MessageErreur>
      ) : chargement ? (
        <Squelette lignes={4} />
      ) : (
        <Tableau
          colonnes={colonnes}
          lignes={filtres}
          cle={(i) => i.id}
          largeurMin={peutSupprimer ? 820 : 760}
          className="rounded-2xl"
          vide={
            <Vide
              icone={Users}
              titre={recherche ? "Aucun inscrit ne correspond" : "Aucun inscrit pour le moment"}
              texte={recherche ? "Essayez un autre nom, matricule ou numéro." : "Les inscriptions faites sur le site apparaîtront ici."}
            />
          }
        />
      )}

      <ConfirmDialog
        open={!!aSupprimer}
        onOpenChange={(o) => !o && setASupprimer(null)}
        title="Supprimer cette inscription ?"
        description={aSupprimer ? `${nomInscrit(aSupprimer)} ne sera plus inscrit à « ${titreEvenement} ». Cette action est irréversible.` : undefined}
        confirmText="Supprimer"
        confirmVariant="destructive"
        isLoading={suppression}
        onConfirm={supprimer}
      />
    </Carte>
  )
}
