"use client"

import { api } from "@/lib/api"
import Link from "next/link"
import { useState } from "react"
import {
  BellRing,
  CalendarPlus,
  FileSpreadsheet,
  Globe,
  ImagePlus,
  MessageSquareQuote,
  Newspaper,
  Pencil,
  Plus,
  UserPlus,
  type LucideIcon,
} from "lucide-react"
import { DateDuJour, PageBureau } from "@/components/back-office/coque-bureau"
import { GraphiqueMois } from "@/components/back-office/graphique-mois"
import { LigneEvenement } from "@/components/back-office/ligne-evenement"
import { Avatar, Carte, Etiquette, LienBouton, MessageErreur, Squelette, TitreCarte } from "@/components/back-office/ui"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { formater, jourISO } from "@/lib/dates"
import { estPasse, parDate } from "@/lib/evenements"
import type { Evenement, InscriptionEvenement, User } from "@/types"

const ACTIONS: { label: string; href: string; icone: LucideIcon; code: string }[] = [
  { label: "Publier une actualité", href: "/dashboard/news?nouveau=1", icone: Newspaper, code: "news:create" },
  { label: "Créer un événement", href: "/dashboard/events/nouveau", icone: CalendarPlus, code: "events:create" },
  { label: "Ajouter des photos", href: "/dashboard/galerie?nouveau=1", icone: ImagePlus, code: "galerie:create" },
  { label: "Ajouter un membre", href: "/dashboard/members?nouveau=1", icone: UserPlus, code: "members:create" },
  { label: "Importer des membres", href: "/dashboard/members?import=1", icone: FileSpreadsheet, code: "members:create" },
  { label: "Programmer un rappel", href: "/dashboard/reminders?nouveau=1", icone: MessageSquareQuote, code: "reminders:create" },
]

/** « il y a 6 min », « il y a 2 h », « hier, 22:10 », « 12 déc. » */
function ilYa(iso?: string): string {
  if (!iso) return ""
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  if (minutes < 24 * 60) return `il y a ${Math.round(minutes / 60)} h`
  const hier = jourISO(new Date(Date.now() - 86_400_000))
  if (jourISO(iso) === hier) return `hier, ${formater(iso, { hour: "2-digit", minute: "2-digit" })}`
  return formater(iso, { day: "numeric", month: "short" })
}

function NouveauxInscrits() {
  const { donnees: membres, chargement, erreur, recharger } = useChargement<User[]>(() => api.membres.lister(), [])
  const annee = Number(formater(new Date(), { year: "numeric" }))
  const parMois = Array<number>(12).fill(0)
  for (const m of membres) {
    if (!m.date_joined) continue
    if (Number(formater(m.date_joined, { year: "numeric" })) !== annee) continue
    parMois[Number(formater(m.date_joined, { month: "numeric" })) - 1] += 1
  }
  const total = parMois.reduce((a, b) => a + b, 0)
  const moisEnCours = Number(formater(new Date(), { month: "numeric" })) - 1
  const meilleurs = parMois
    .map((v, i) => ({ v, i }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .filter(({ v }) => v > 0)
  const nomMois = (i: number) => formater(new Date(Date.UTC(annee, i, 15)), { month: "long" })

  return (
    <Carte className="flex flex-col gap-2.5 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-serif text-2xl font-medium">Nouveaux inscrits par mois</h2>
        <span className="text-[13px] text-gris">
          {annee} · {nomMois(moisEnCours)} en cours
        </span>
      </div>
      {erreur ? (
        <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
      ) : chargement ? (
        <Squelette lignes={3} />
      ) : (
        <>
          <p className="text-sm text-gris">
            {total} compte{total > 1 ? "s" : ""} créé{total > 1 ? "s" : ""} cette année
            {meilleurs.length > 0 && `, surtout en ${meilleurs.map(({ i }) => nomMois(i)).join(" et ")}`}.
          </p>
          <GraphiqueMois
            valeurs={parMois}
            moisEnCours={moisEnCours}
            label={`Nouveaux comptes par mois en ${annee} : ${parMois.map((v, i) => `${nomMois(i)} ${v}`).join(", ")}`}
          />
        </>
      )}
    </Carte>
  )
}

function ProchainsEvenements({ evenements, chargement }: { evenements: Evenement[]; chargement: boolean }) {
  const { can } = usePermissions()
  const prochains = evenements.filter((e) => e.statut !== "brouillon" && !estPasse(e)).sort(parDate).slice(0, 3)
  return (
    <Carte className="flex flex-col gap-1 p-6">
      <TitreCarte titre="Prochains événements" lien={{ href: "/dashboard/events", label: "Tous les événements" }} />
      <div className="mt-2.5">
        {chargement ? (
          <Squelette lignes={3} />
        ) : prochains.length === 0 ? (
          <p className="py-6 text-sm text-gris">Aucun événement à venir pour le moment.</p>
        ) : (
          prochains.map((e) => (
            <LigneEvenement
              key={e.id}
              evenement={e}
              actions={
                <>
                  <LienBouton href={`/dashboard/events/${e.id}#inscrits`} variante="discret" taille="sm" className="min-h-10 px-4">
                    Inscrits
                  </LienBouton>
                  {can("events:update") && (
                    <Link
                      href={`/dashboard/events/${e.id}`}
                      aria-label={`Modifier « ${e.titre} »`}
                      className="inline-flex size-10 items-center justify-center rounded-full border border-bordure text-vert hover:border-vert"
                    >
                      <Pencil className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
                    </Link>
                  )}
                </>
              }
            />
          ))
        )}
      </div>
    </Carte>
  )
}

const CLASSE_ACTION =
  "flex min-h-12 items-center gap-2.5 rounded-[14px] border border-trait bg-white px-3 py-2 text-left text-sm font-semibold leading-tight text-encre transition-colors hover:border-[#9FBCAD] hover:bg-[#F6F9F7] disabled:pointer-events-none disabled:opacity-60"

/** Envoie une notification d'essai à tous les téléphones abonnés (push:send) */
function EssaiNotification() {
  const { toast } = useToast()
  const [envoi, setEnvoi] = useState(false)
  const envoyer = async () => {
    setEnvoi(true)
    try {
      const r = await api.push.tester({ title: "AJEMIUA", body: "Notification d'essai du bureau", url: "/" })
      const recus = r?.success_count ?? 0
      toast({
        title: "Notification d'essai envoyée",
        description: recus ? `Reçue par ${recus} appareil${recus > 1 ? "s" : ""}.` : "Aucun appareil n'est abonné pour l'instant.",
      })
    } catch (e) {
      toast({ title: "Envoi impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <button type="button" onClick={envoyer} disabled={envoi} className={CLASSE_ACTION}>
      <BellRing className="size-[19px] flex-none text-bleu-fonce" strokeWidth={1.8} aria-hidden="true" />
      {envoi ? "Envoi…" : "Tester les notifications"}
    </button>
  )
}

function ActionsRapides() {
  const { can } = usePermissions()
  const actions = ACTIONS.filter((a) => can(a.code))
  const essai = can("push:send")
  if (!actions.length && !essai) return null
  return (
    <Carte className="flex flex-col gap-3.5 p-6">
      <TitreCarte titre="Actions rapides" />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2">
        {actions.map(({ label, href, icone: Icone }) => (
          <Link
            key={label}
            href={href}
            className={CLASSE_ACTION}
          >
            <Icone className="size-[19px] flex-none text-bleu-fonce" strokeWidth={1.8} aria-hidden="true" />
            {label}
          </Link>
        ))}
        {essai && <EssaiNotification />}
      </div>
    </Carte>
  )
}

/** Toutes les inscriptions en CSV (ouvrable dans Excel) : événement, nom, contact, présence */
function exporterInscriptions(liste: InscriptionEvenement[], titres: Map<number, string>) {
  const cellule = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`
  const lignes = [
    ["Événement", "Nom", "Matricule", "Téléphone", "E-mail", "Billet", "Présence", "Inscrit le"],
    ...liste.map((i) => [
      titres.get(i.evenement) ?? i.evenement,
      i.user_display || i.nom_complet || "Invité",
      i.user_matricule ?? "",
      i.user_telephone || i.telephone || "",
      i.email ?? "",
      i.code ?? "",
      i.presence === "present" ? "Présent" : i.presence === "absent" ? "Absent" : "",
      i.created_at ? new Date(i.created_at).toLocaleString("fr-FR") : "",
    ]),
  ]
  const contenu = "\ufeff" + lignes.map((l) => l.map(cellule).join(";")).join("\r\n")
  const url = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" }))
  const lien = document.createElement("a")
  lien.href = url
  lien.download = `inscriptions-${new Date().toISOString().slice(0, 10)}.csv`
  lien.click()
  URL.revokeObjectURL(url)
}

function DernieresInscriptions({ evenements }: { evenements: Evenement[] }) {
  const { donnees, chargement, erreur, recharger } = useChargement<InscriptionEvenement[]>(
    () => api.inscriptions.lister(),
    [],
  )
  const titres = new Map(evenements.map((e) => [e.id, e.titre]))
  const dernieres = [...donnees]
    .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime())
    .slice(0, 5)
  return (
    <Carte className="flex flex-col gap-1.5 p-6">
      <TitreCarte
        titre="Dernières inscriptions"
        action={
          donnees.length > 0 && (
            <button type="button" onClick={() => exporterInscriptions(donnees, titres)} className="text-sm font-bold text-vert hover:text-surtitre">
              Exporter (CSV)
            </button>
          )
        }
      />
      {erreur ? (
        <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
      ) : chargement ? (
        <Squelette lignes={4} />
      ) : dernieres.length === 0 ? (
        <p className="py-4 text-sm text-gris">Aucune inscription pour le moment.</p>
      ) : (
        <ul className="mt-2">
          {dernieres.map((i) => {
            const nom = i.user_display || i.nom_complet || "Invité"
            return (
              <li key={i.id} className="flex items-center gap-3 border-t border-[#EEF2EF] py-3 first:border-t-0">
                <Avatar nom={nom} taille={36} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="text-sm text-encre">{nom}</b>
                    <Etiquette ton={i.user ? "ok" : "or"} className="px-2 py-0.5 text-[11px]">
                      {i.user ? "Membre" : "Invité"}
                    </Etiquette>
                  </span>
                  <span className="truncate text-[13px] text-gris">{titres.get(i.evenement) ?? "Événement"}</span>
                </span>
                <span className="flex-none text-xs text-gris">{ilYa(i.created_at)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </Carte>
  )
}

export default function TableauDeBord() {
  const { user } = useAuth()
  const { can } = usePermissions()
  const evenements = useChargement<Evenement[]>(
    () => (can("events:read") ? api.evenements.lister() : Promise.resolve([])),
    [],
    [can("events:read")],
  )

  return (
    <PageBureau
      surtitre={<DateDuJour />}
      titre={`Salam alaykoum, ${user?.prenom ?? ""}`}
      actions={
        <>
          <LienBouton href="/" variante="discret" taille="sm">
            <Globe className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
            Voir le site
          </LienBouton>
          {can("events:create") && (
            <LienBouton href="/dashboard/events/nouveau" taille="sm">
              <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
              Nouvel événement
            </LienBouton>
          )}
        </>
      }
    >
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-5">
          {can("members:read") && <NouveauxInscrits />}
          {can("events:read") && <ProchainsEvenements evenements={evenements.donnees} chargement={evenements.chargement} />}
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <ActionsRapides />
          {can("events:read") && <DernieresInscriptions evenements={evenements.donnees} />}
        </div>
      </div>
    </PageBureau>
  )
}
