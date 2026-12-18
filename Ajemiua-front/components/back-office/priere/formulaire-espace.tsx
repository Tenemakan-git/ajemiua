"use client"

import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { Bouton, CLASSE_SAISIE, CLASSE_ZONE_TEXTE, Champ, Interrupteur, PanneauFormulaire } from "@/components/back-office/ui"
import { useToast } from "@/hooks/use-toast"
import { DataService } from "@/lib/api/data"
import type { EspacePriere } from "@/lib/api/priere"

const LocationPicker = dynamic(() => import("@/components/maps/location-picker").then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <div className="h-[260px] animate-pulse rounded-2xl bg-[#E9F1EC]" />,
})

interface Saisie {
  name: string
  campus: string
  location: string
  description: string
  capacity: string
  latitude: number | null
  longitude: number | null
  map_url: string
  facilities: string
  images: string
  is_active: boolean
}

const VIDE: Saisie = {
  name: "",
  campus: "",
  location: "",
  description: "",
  capacity: "",
  latitude: null,
  longitude: null,
  map_url: "",
  facilities: "Ablutions, Tapis de prière",
  images: "",
  is_active: true,
}

const nombre = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

const liste = (texte: string) =>
  texte
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

function saisieDepuis(e: EspacePriere): Saisie {
  return {
    name: e.name ?? "",
    campus: e.campus ?? "",
    location: e.location ?? "",
    description: e.description ?? "",
    capacity: e.capacity === null || e.capacity === undefined ? "" : String(e.capacity),
    latitude: nombre(e.latitude),
    longitude: nombre(e.longitude),
    map_url: e.map_url ?? "",
    facilities: (e.facilities ?? []).join(", "),
    images: (e.images ?? []).join(", "),
    is_active: e.is_active !== false,
  }
}

/** Panneau de création / modification d'un espace de prière */
export function FormulaireEspace({
  ouvert,
  onOuvertChange,
  espace,
  onEnregistre,
}: {
  ouvert: boolean
  onOuvertChange: (v: boolean) => void
  /** espace à modifier ; absent = création */
  espace: EspacePriere | null
  onEnregistre: () => void
}) {
  const { toast } = useToast()
  const [saisie, setSaisie] = useState<Saisie>(VIDE)
  const [erreurs, setErreurs] = useState<Partial<Record<keyof Saisie, string>>>({})
  const [envoi, setEnvoi] = useState(false)
  // Le clic sur la carte remplit l'emplacement et le lien tant que l'utilisateur ne les a pas tapés lui-même
  const emplacementManuel = useRef(false)
  const lienManuel = useRef(false)

  useEffect(() => {
    if (!ouvert) return
    setSaisie(espace ? saisieDepuis(espace) : VIDE)
    setErreurs({})
    emplacementManuel.current = !!espace?.location
    lienManuel.current = !!espace?.map_url
  }, [ouvert, espace])

  const changer = <K extends keyof Saisie>(cle: K, valeur: Saisie[K]) => setSaisie((s) => ({ ...s, [cle]: valeur }))

  async function enregistrer() {
    const manquants: Partial<Record<keyof Saisie, string>> = {}
    if (!saisie.name.trim()) manquants.name = "Indiquez le nom de l'espace."
    if (!saisie.campus.trim()) manquants.campus = "Indiquez le campus."
    if (!saisie.location.trim()) manquants.location = "Indiquez l'emplacement."
    setErreurs(manquants)
    if (Object.keys(manquants).length) return

    const donnees = {
      name: saisie.name.trim(),
      campus: saisie.campus.trim(),
      location: saisie.location.trim(),
      description: saisie.description,
      capacity: nombre(saisie.capacity),
      latitude: saisie.latitude,
      longitude: saisie.longitude,
      map_url: saisie.map_url.trim(),
      facilities: liste(saisie.facilities),
      images: liste(saisie.images),
      is_active: saisie.is_active,
    } as unknown as Partial<EspacePriere>

    setEnvoi(true)
    try {
      if (espace) await DataService.updatePrayerSpace(espace.id, donnees)
      else await DataService.createPrayerSpace(donnees)
      toast({ title: espace ? "Espace modifié" : "Espace ajouté" })
      onOuvertChange(false)
      onEnregistre()
    } catch (e) {
      toast({ title: "Enregistrement impossible", description: (e as Error).message, variant: "destructive" })
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <PanneauFormulaire
      ouvert={ouvert}
      onOuvertChange={onOuvertChange}
      titre={espace ? "Modifier l'espace" : "Ajouter un espace"}
      description="Les espaces actifs sont listés sur la page publique des espaces de prière."
      large
      onSubmit={enregistrer}
      pied={
        <>
          <Bouton variante="discret" taille="sm" onClick={() => onOuvertChange(false)}>
            Annuler
          </Bouton>
          <Bouton type="submit" taille="sm" disabled={envoi}>
            {envoi ? "Enregistrement…" : espace ? "Enregistrer" : "Ajouter l'espace"}
          </Bouton>
        </>
      }
    >
      <Champ label="Nom" requis erreur={erreurs.name}>
        {(id) => (
          <input
            id={id}
            value={saisie.name}
            maxLength={150}
            onChange={(e) => changer("name", e.target.value)}
            placeholder="Salle de prière, campus Plateau"
            className={CLASSE_SAISIE}
          />
        )}
      </Champ>

      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <Champ label="Campus" requis erreur={erreurs.campus}>
          {(id) => (
            <input
              id={id}
              value={saisie.campus}
              maxLength={150}
              onChange={(e) => changer("campus", e.target.value)}
              className={CLASSE_SAISIE}
            />
          )}
        </Champ>
        <Champ label="Capacité" aide="Nombre de places">
          {(id) => (
            <input
              id={id}
              type="number"
              min={0}
              inputMode="numeric"
              value={saisie.capacity}
              onChange={(e) => changer("capacity", e.target.value)}
              className={CLASSE_SAISIE}
            />
          )}
        </Champ>
      </div>

      <Champ label="Emplacement" requis erreur={erreurs.location} aide="Bâtiment, étage ou adresse">
        {(id) => (
          <input
            id={id}
            value={saisie.location}
            maxLength={255}
            onChange={(e) => {
              emplacementManuel.current = true
              changer("location", e.target.value)
            }}
            className={CLASSE_SAISIE}
          />
        )}
      </Champ>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-encre">Position sur la carte</span>
        <span className="text-[13px] text-gris">
          Cliquez sur la carte ou cherchez une adresse : l'emplacement et le lien se remplissent s'ils sont vides.
        </span>
        <div className="overflow-hidden rounded-2xl border border-bordure">
          <LocationPicker
            value={saisie.latitude !== null && saisie.longitude !== null ? { lat: saisie.latitude, lng: saisie.longitude } : null}
            onChange={(point) => {
              const lat = Number(Number(point.lat).toFixed(6))
              const lng = Number(Number(point.lng).toFixed(6))
              setSaisie((s) => ({
                ...s,
                latitude: lat,
                longitude: lng,
                location: !emplacementManuel.current && point.label ? point.label : s.location,
                map_url: lienManuel.current ? s.map_url : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
              }))
            }}
          />
        </div>
        {saisie.latitude !== null && saisie.longitude !== null && (
          <span className="text-[13px] tabular-nums text-gris">
            {saisie.latitude}, {saisie.longitude}{" "}
            <button
              type="button"
              className="font-bold text-vert underline underline-offset-2"
              onClick={() => setSaisie((s) => ({ ...s, latitude: null, longitude: null }))}
            >
              Effacer la position
            </button>
          </span>
        )}
      </div>

      <Champ label="Lien du lieu (Google Maps, OpenStreetMap…)">
        {(id) => (
          <input
            id={id}
            type="url"
            value={saisie.map_url}
            maxLength={500}
            onChange={(e) => {
              lienManuel.current = true
              changer("map_url", e.target.value)
            }}
            placeholder="https://"
            className={CLASSE_SAISIE}
          />
        )}
      </Champ>

      <Champ label="Description">
        {(id) => (
          <textarea
            id={id}
            value={saisie.description}
            onChange={(e) => changer("description", e.target.value)}
            className={CLASSE_ZONE_TEXTE}
          />
        )}
      </Champ>

      <Champ label="Équipements" aide="Séparés par des virgules : Ablutions, Tapis de prière, Climatisation">
        {(id) => (
          <input
            id={id}
            value={saisie.facilities}
            onChange={(e) => changer("facilities", e.target.value)}
            className={CLASSE_SAISIE}
          />
        )}
      </Champ>

      <Champ label="Photos" aide="Adresses des images, séparées par des virgules. La première sert de vignette.">
        {(id) => (
          <input
            id={id}
            value={saisie.images}
            onChange={(e) => changer("images", e.target.value)}
            placeholder="https://…"
            className={CLASSE_SAISIE}
          />
        )}
      </Champ>

      <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
        <Interrupteur actif={saisie.is_active} onChange={(v) => changer("is_active", v)} label="Espace visible sur le site" />
        <span className="flex flex-col gap-0.5 text-sm">
          <b className="text-encre">{saisie.is_active ? "Visible sur le site" : "Masqué"}</b>
          <span className="text-[13px] text-gris">
            {saisie.is_active ? "Affiché sur la page des espaces de prière." : "Seul le bureau le voit."}
          </span>
        </span>
      </div>
    </PanneauFormulaire>
  )
}
