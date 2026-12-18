"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Camera, CameraOff, CircleAlert, CircleCheck, Info } from "lucide-react"
import { api, messageErreur } from "@/lib/api"
import { heure } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { InscriptionEvenement } from "@/types"
import { Bouton, Carte, Champ, CLASSE_SAISIE, Etiquette, type Ton } from "../ui"
import { nomInscrit } from "./outils"

/** Lecteur de QR intégré au navigateur (Chrome Android, Edge…) ; absent de Safari et de Firefox */
interface LecteurQr {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>
}
type FabriqueLecteur = new (options: { formats: string[] }) => LecteurQr
const fabriqueLecteur = () =>
  typeof window === "undefined" ? undefined : (window as unknown as { BarcodeDetector?: FabriqueLecteur }).BarcodeDetector

export const PRESENCES: Record<string, { label: string; ton: Ton }> = {
  present: { label: "Présent", ton: "ok" },
  absent: { label: "Absent", ton: "rouge" },
}

export function EtiquettePresence({ presence }: { presence?: string | null }) {
  const p = presence ? PRESENCES[presence] : undefined
  return <Etiquette ton={p?.ton ?? "gris"}>{p?.label ?? "À pointer"}</Etiquette>
}

/** Image de la caméra ; appelle `onCode` à chaque QR lu (le même code est ignoré pendant 3 secondes) */
function Scanner({ onCode, onErreur }: { onCode: (code: string) => void; onErreur: (message: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const rappels = useRef({ onCode, onErreur })
  rappels.current = { onCode, onErreur }

  useEffect(() => {
    const Lecteur = fabriqueLecteur()
    if (!Lecteur) return
    let arrete = false
    let flux: MediaStream | null = null
    let attente: ReturnType<typeof setTimeout>
    let dernier = { code: "", le: 0 }

    const lire = async (lecteur: LecteurQr) => {
      if (arrete) return
      try {
        const [qr] = video.current && video.current.readyState >= 2 ? await lecteur.detect(video.current) : []
        if (qr && !arrete && (qr.rawValue !== dernier.code || Date.now() - dernier.le > 3000)) {
          dernier = { code: qr.rawValue, le: Date.now() }
          rappels.current.onCode(qr.rawValue)
        }
      } catch {
        // image illisible : on réessaie à la suivante
      }
      attente = setTimeout(() => lire(lecteur), 250)
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then(async (s) => {
        flux = s
        if (arrete || !video.current) return s.getTracks().forEach((t) => t.stop())
        video.current.srcObject = s
        await video.current.play()
        lire(new Lecteur({ formats: ["qr_code"] }))
      })
      .catch(() => rappels.current.onErreur("Caméra inaccessible : autorise-la dans le navigateur, ou saisis le code du billet."))

    return () => {
      arrete = true
      clearTimeout(attente)
      flux?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return <video ref={video} muted playsInline aria-label="Caméra : vise le QR code du billet" className="aspect-square w-full max-w-[320px] rounded-2xl bg-encre object-cover" />
}

type Retour = { ton: "ok" | "deja" | "erreur"; texte: string }

/** Pointage à l'entrée : scan du QR ou saisie du code du billet */
export function Pointage({
  evenementId,
  inscrits,
  onPointe,
}: {
  evenementId: number
  inscrits: InscriptionEvenement[]
  onPointe: (i: InscriptionEvenement) => void
}) {
  const [code, setCode] = useState("")
  const [retour, setRetour] = useState<Retour | null>(null)
  const [camera, setCamera] = useState(false)
  const [scanPossible, setScanPossible] = useState(false)
  const enCours = useRef(false)

  useEffect(() => setScanPossible(!!fabriqueLecteur() && !!navigator.mediaDevices), [])

  const presents = inscrits.filter((i) => i.presence === "present").length

  const pointer = useCallback(
    async (brut: string) => {
      const propre = brut.trim()
      if (!propre || enCours.current) return
      enCours.current = true
      try {
        const { inscription, deja_pointe } = await api.inscriptions.pointer(propre, evenementId)
        onPointe(inscription)
        setCode("")
        setRetour(
          deja_pointe
            ? { ton: "deja", texte: `${nomInscrit(inscription)} est déjà pointé (${heure(inscription.pointe_le)}).` }
            : { ton: "ok", texte: `${nomInscrit(inscription)} : présence enregistrée.` },
        )
      } catch (e) {
        setRetour({ ton: "erreur", texte: messageErreur(e) })
      } finally {
        enCours.current = false
      }
    },
    [evenementId, onPointe],
  )

  const Icone = retour?.ton === "ok" ? CircleCheck : retour?.ton === "deja" ? Info : CircleAlert

  return (
    <Carte id="pointage" className="flex scroll-mt-6 flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-[26px] font-medium text-encre">Pointage à l&apos;entrée</h2>
        <Etiquette ton="ok" className="text-sm">
          {presents} présent{presents > 1 ? "s" : ""} sur {inscrits.length}
        </Etiquette>
      </div>

      <form
        className="flex flex-wrap items-end gap-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          pointer(code)
        }}
      >
        <Champ label="Code du billet" className="flex-[1_1_220px] sm:max-w-[320px]">
          {(id) => (
            <input
              id={id}
              className={cn(CLASSE_SAISIE, "font-mono uppercase tracking-[.1em] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal")}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="10 caractères, sous le QR code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={20}
            />
          )}
        </Champ>
        <Bouton type="submit" taille="sm" className="min-h-12" disabled={!code.trim()}>
          Pointer
        </Bouton>
        {scanPossible && (
          <Bouton variante="discret" taille="sm" className="min-h-12" onClick={() => setCamera((v) => !v)}>
            {camera ? <CameraOff className="size-4" aria-hidden="true" /> : <Camera className="size-4" aria-hidden="true" />}
            {camera ? "Arrêter la caméra" : "Scanner un billet"}
          </Bouton>
        )}
      </form>

      {!scanPossible && (
        <p className="text-[13px] text-gris">
          Pour scanner les billets avec la caméra, ouvre cette page dans Chrome sur un téléphone Android. Ici, saisis le code ou
          coche les présents dans la liste.
        </p>
      )}

      {camera && (
        <Scanner
          onCode={pointer}
          onErreur={(texte) => {
            setCamera(false)
            setRetour({ ton: "erreur", texte })
          }}
        />
      )}

      <div role="status">
        {retour && (
          <p
            className={cn(
              "flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold",
              retour.ton === "ok" && "bg-[#E2F3EA] text-vert",
              retour.ton === "deja" && "bg-[#F7EEDC] text-[#5E4012]",
              retour.ton === "erreur" && "bg-[#FBE7E4] text-[#7A2418]",
            )}
          >
            <Icone className="size-5 flex-none" strokeWidth={1.9} aria-hidden="true" />
            {retour.texte}
          </p>
        )}
      </div>
    </Carte>
  )
}
