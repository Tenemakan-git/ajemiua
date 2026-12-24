"use client"

import { CalendarPlus, Check, Clock, FileText, Link2, MapPin, Mic, Share2, Users, X } from "lucide-react"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Bouton, Photo } from "@/components/site/elements"
import { dateLongue } from "@/lib/dates"
import { debutEvenement, estPasse, horaireEvenement, inscriptionImpossible, LIBELLE_INSCRIPTION_IMPOSSIBLE, placesRestantes } from "@/lib/evenements"
import type { Evenement } from "@/types"
import { imageEvenement, lienCarte, supportsEvenement } from "./outils"

export function Details({
  evenement,
  inscrit,
  onFermer,
  onInscrire,
  onPartager,
  onAgenda,
}: {
  evenement: Evenement | null
  inscrit: boolean
  onFermer: () => void
  onInscrire: (e: Evenement) => void
  onPartager: (e: Evenement) => void
  onAgenda: (e: Evenement) => void
}) {
  const e = evenement
  const image = e ? imageEvenement(e) : null
  const passe = e ? estPasse(e) : false
  const carte = e ? lienCarte(e) : null
  const supports = e ? supportsEvenement(e) : []
  const inscrits = e?.inscriptions_count ?? 0

  return (
    <Dialog open={!!e} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92vh] max-w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-[28px] border-0 bg-white p-0 shadow-[0_50px_120px_rgba(0,0,0,.45)] sm:max-w-[760px]"
      >
        {e && (
          <>
            <div className="relative h-[220px] bg-vert sm:h-[320px]">
              {image && <Photo src={image} alt={`Affiche : ${e.titre}`} sizes="760px" />}
              <DialogClose
                aria-label="Fermer"
                className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-white/90 text-encre shadow transition-colors hover:bg-white"
              >
                <X className="size-[18px]" />
              </DialogClose>
            </div>
            <div className="flex flex-col gap-5 p-6 sm:p-9">
              <div className="flex flex-col gap-2">
                {e.type && <span className="text-xs font-bold uppercase tracking-[.08em] text-[#0A6FA3]">{e.type}</span>}
                <DialogTitle className="font-serif text-[30px] font-medium leading-[1.15] text-encre sm:text-[36px]">
                  {e.titre}
                </DialogTitle>
              </div>
              <ul className="flex flex-col gap-2 text-[15px] text-texte">
                <li className="inline-flex items-center gap-2.5">
                  <Clock className="size-4 text-bleu-fonce" aria-hidden="true" />
                  {dateLongue(debutEvenement(e))}
                  {horaireEvenement(e) && ` · ${horaireEvenement(e)}`}
                </li>
                {(e.lieu_nom || e.lieu_adresse) && (
                  <li className="inline-flex items-center gap-2.5">
                    <MapPin className="size-4 text-bleu-fonce" aria-hidden="true" />
                    {carte ? (
                      <a href={carte} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-vert">
                        {[e.lieu_nom, e.lieu_adresse].filter(Boolean).join(", ")}
                      </a>
                    ) : (
                      [e.lieu_nom, e.lieu_adresse].filter(Boolean).join(", ")
                    )}
                  </li>
                )}
                {e.intervenant && (
                  <li className="inline-flex items-center gap-2.5">
                    <Mic className="size-4 text-bleu-fonce" aria-hidden="true" />
                    {e.intervenant}
                  </li>
                )}
                {inscrits > 0 && (
                  <li className="inline-flex items-center gap-2.5">
                    <Users className="size-4 text-bleu-fonce" aria-hidden="true" />
                    {inscrits} inscrit{inscrits > 1 ? "s" : ""}
                  </li>
                )}
              </ul>
              <DialogDescription asChild>
                <div className="whitespace-pre-line text-base leading-[1.7] text-texte">
                  {e.description || "Pas de description pour cet événement."}
                </div>
              </DialogDescription>

              {supports.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <span className="text-sm font-bold text-encre">Supports</span>
                  {supports.map((s) => (
                    <a
                      key={s.url}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-2xl border border-trait px-4 py-3 text-[15px] font-semibold text-vert transition-colors hover:border-vert"
                    >
                      {s.lien ? <Link2 className="size-5" aria-hidden="true" /> : <FileText className="size-5" aria-hidden="true" />}
                      <span className="min-w-0 truncate">{s.lien ? s.url : s.titre}</span>
                    </a>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-trait pt-5">
                {!passe &&
                  (inscrit ? (
                    <span className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-bleu-pale px-6 text-[15px] font-bold text-surtitre">
                      <Check className="size-4" aria-hidden="true" />
                      Vous êtes inscrit
                    </span>
                  ) : inscriptionImpossible(e) ? (
                    <span className="inline-flex min-h-[52px] items-center rounded-full bg-brume px-6 text-[15px] font-bold text-gris">
                      {LIBELLE_INSCRIPTION_IMPOSSIBLE[inscriptionImpossible(e)!]}
                    </span>
                  ) : (
                    <Bouton onClick={() => onInscrire(e)}>S’inscrire</Bouton>
                  ))}
                {!passe && placesRestantes(e) && <span className="text-sm text-gris">{placesRestantes(e)}</span>}
                {!passe && (
                  <Bouton variante="discret" onClick={() => onAgenda(e)}>
                    <CalendarPlus className="size-[18px]" aria-hidden="true" />
                    Ajouter à l’agenda
                  </Bouton>
                )}
                <Bouton variante="discret" onClick={() => onPartager(e)}>
                  <Share2 className="size-[18px]" aria-hidden="true" />
                  Partager
                </Bouton>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
