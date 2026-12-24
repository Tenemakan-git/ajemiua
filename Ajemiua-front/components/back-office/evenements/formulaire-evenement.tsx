"use client"

import { api, urlMedia } from "@/lib/api"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { FileText, Link2, Loader2, Trash2, X } from "lucide-react"
import { useOngletUrl } from "@/hooks/use-onglet-url"
import { useToast } from "@/hooks/use-toast"
import type { Evenement } from "@/types"
import { cn } from "@/lib/utils"
import {
  Bouton,
  BoutonIcone,
  CLASSE_SAISIE,
  CLASSE_ZONE_TEXTE,
  Carte,
  Champ,
  LienBouton,
  MessageErreur,
  Onglets,
  PiedFormulaire,
  ZoneDepot,
} from "../ui"
import { erreurProgrammation, Reglage, ReglageProgrammation } from "../reglage"
import { ApercuEvenement } from "./apercu-evenement"
import { ChoixSegmente } from "../choix-segmente"
import {
  EXTENSIONS_SUPPORT,
  FUSEAUX_SUGGERES,
  MAX_FICHIER,
  MAX_LIEU_ADRESSE,
  MAX_LIEU_NOM,
  MAX_TITRE,
  MAX_TYPE,
  TYPES_SUGGERES,
  estBrouillon,
  estProgramme,
  extension,
  tailleLisible,
  valeursInitiales,
  type Ressource,
  type ValeursEvenement,
} from "./outils"

export type OngletEvenement = "infos" | "lieu" | "fichiers" | "publication" | "inscrits"
const ONGLETS: OngletEvenement[] = ["infos", "lieu", "fichiers", "publication", "inscrits"]

/** Onglet où corriger chaque champ (les autres sont dans « Infos ») */
const ONGLET_DU_CHAMP: Partial<Record<string, OngletEvenement>> = {
  lieu_nom: "lieu",
  lieu_adresse: "lieu",
  timezone: "lieu",
  media: "fichiers",
  fichiers: "fichiers",
  lien_resource: "fichiers",
  places: "publication",
  programme_le: "publication",
}

type Erreurs = Partial<Record<keyof ValeursEvenement | "media" | "fichiers", string>>

function valider(v: ValeursEvenement, fichiers: File[], pdfsExistants: number): Erreurs {
  const e: Erreurs = {}
  if (!v.titre.trim()) e.titre = "Le titre est requis."
  else if (v.titre.length > MAX_TITRE) e.titre = `${MAX_TITRE} caractères au maximum.`
  if (!v.description.trim()) e.description = "La description est requise."
  if (!v.type.trim()) e.type = "Le type est requis."
  if (!v.date_debut) e.date_debut = "La date et l'heure de début sont requises."
  if (v.date_fin && v.date_debut && v.date_fin < v.date_debut) e.date_fin = "La fin doit être après le début."
  if (v.limiter && !(Number(v.places) >= 1 && Number.isInteger(Number(v.places))))
    e.places = "Indiquez un nombre de places (1 ou plus)."
  e.programme_le = erreurProgrammation(v.programmer, v.programme_le)
  if (v.ressource === "lien") {
    if (!v.lien_resource.trim()) e.lien_resource = "Indiquez le lien."
    else if (!/^https?:\/\/\S+$/i.test(v.lien_resource.trim())) e.lien_resource = "Le lien doit commencer par https://"
  }
  if (v.ressource === "pdf") {
    if (!fichiers.length && !pdfsExistants) e.fichiers = "Ajoutez au moins un fichier."
    const mauvais = fichiers.find((f) => !EXTENSIONS_SUPPORT.includes(extension(f.name)))
    const lourd = fichiers.find((f) => f.size > MAX_FICHIER)
    if (mauvais) e.fichiers = `« ${mauvais.name} » : formats acceptés ${EXTENSIONS_SUPPORT.join(", ")}.`
    else if (lourd) e.fichiers = `« ${lourd.name} » dépasse 10 Mo.`
  }
  return e
}

/** Construit le corps multipart attendu par POST / PATCH /api/evenements/ */
function versFormData(
  v: ValeursEvenement,
  {
    evenement,
    affiche,
    retirerAffiche,
    fichiers,
    brouillon,
  }: { evenement?: Evenement; affiche: File | null; retirerAffiche: boolean; fichiers: File[]; brouillon: boolean },
): FormData {
  const fd = new FormData()
  fd.append("titre", v.titre.trim())
  fd.append("description", v.description.trim())
  fd.append("type", v.type.trim())
  fd.append("date", v.date_debut.slice(0, 10))
  fd.append("date_debut", v.date_debut)
  if (v.date_fin || evenement?.date_fin) fd.append("date_fin", v.date_fin)
  fd.append("timezone", v.timezone.trim())
  fd.append("lieu_nom", v.lieu_nom.trim())
  fd.append("lieu_adresse", v.lieu_adresse.trim())
  fd.append("statut", brouillon ? "brouillon" : v.archive ? "archive" : "active")
  fd.append("visibilite", v.membres ? "membres" : "public")
  fd.append("inscriptions_ouvertes", String(v.ouvertes))
  fd.append("places", v.limiter ? String(Number(v.places)) : "")
  if (!evenement || estBrouillon(evenement) || estProgramme(evenement)) {
    fd.append("notifier", String(v.notifier))
    fd.append("programme_le", v.programmer ? v.programme_le : "")
  }

  if (affiche) fd.append("media", affiche)
  else if (retirerAffiche && evenement?.media) fd.append("media", "")

  if (v.ressource === "lien") {
    fd.append("type_resource", "lien")
    fd.append("lien_resource", v.lien_resource.trim())
  } else if (v.ressource === "pdf") {
    // Sans nouveau fichier, on garde les fichiers déjà en ligne (l'API exige des fichiers si type_resource est envoyé)
    if (fichiers.length) {
      fd.append("type_resource", "pdf")
      fd.append("lien_resource", "")
      fichiers.forEach((f) => fd.append("fichiers_resource", f))
    }
  } else if (evenement?.type_resource) {
    fd.append("type_resource", "")
    fd.append("lien_resource", "")
  }
  return fd
}

/**
 * Formulaire de création / modification d'un événement, en onglets pour tenir dans la page,
 * avec l'aperçu sur le site à droite. Changer d'onglet ne perd pas la saisie.
 * Utilisé par /dashboard/events/nouveau et /dashboard/events/[id].
 */
export function FormulaireEvenement({
  evenement,
  initial,
  lectureSeule,
  onEnregistre,
  lienAnnuler = "/dashboard/events",
  inscrits,
  actionDanger,
}: {
  /** événement modifié ; absent en création */
  evenement?: Evenement
  /** valeurs de départ en création (ex. duplication) */
  initial?: ValeursEvenement
  lectureSeule?: boolean
  onEnregistre: (e: Evenement) => void
  lienAnnuler?: string
  /** onglet « Inscrits » (événement existant) */
  inscrits?: { nombre: number; contenu: ReactNode }
  /** à gauche des boutons d'enregistrement (ex. Supprimer) */
  actionDanger?: ReactNode
}) {
  const { toast } = useToast()
  const [v, setV] = useState<ValeursEvenement>(() => initial ?? valeursInitiales(evenement))
  const [affiche, setAffiche] = useState<File | null>(null)
  const [retirerAffiche, setRetirerAffiche] = useState(false)
  const [fichiers, setFichiers] = useState<File[]>([])
  const [erreurs, setErreurs] = useState<Erreurs>({})
  const [erreurApi, setErreurApi] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [ongletUrl, ouvrir] = useOngletUrl(ONGLETS, "infos")
  const onglet = ongletUrl === "inscrits" && !inscrits ? "infos" : ongletUrl

  // Quand l'événement est rechargé après un enregistrement, on repart de ses valeurs
  useEffect(() => {
    if (!evenement) return
    setV(valeursInitiales(evenement))
    setAffiche(null)
    setRetirerAffiche(false)
    setFichiers([])
  }, [evenement])

  const urlAffiche = useMemo(() => (affiche ? URL.createObjectURL(affiche) : null), [affiche])
  useEffect(
    () => () => {
      if (urlAffiche) URL.revokeObjectURL(urlAffiche)
    },
    [urlAffiche],
  )
  const afficheActuelle = urlAffiche ?? (!retirerAffiche && evenement?.media ? urlMedia(evenement.media) : null)

  const pdfsExistants = evenement?.type_resource === "pdf" ? (evenement.pdfs ?? []) : []
  const nbExistants =
    pdfsExistants.length || (evenement?.type_resource === "pdf" && evenement.fichier_resource_url ? 1 : 0)

  const maj = <K extends keyof ValeursEvenement>(cle: K, valeur: ValeursEvenement[K]) => {
    setV((p) => ({ ...p, [cle]: valeur }))
    if (erreurs[cle]) setErreurs((p) => ({ ...p, [cle]: undefined }))
  }

  const enBrouillon = !evenement || estBrouillon(evenement)
  const programme = !!evenement && estProgramme(evenement)
  /** pas encore visible du public : on peut programmer et choisir de notifier */
  const avantPublication = enBrouillon || programme

  const envoyer = async (brouillon: boolean) => {
    if (lectureSeule) return
    const e = valider(v, fichiers, nbExistants)
    setErreurs(e)
    setErreurApi(null)
    if (Object.values(e).some(Boolean)) {
      setErreurApi("Certains champs sont à corriger.")
      // On reste sur l'onglet ouvert s'il a une erreur, sinon on ouvre le premier qui en a une
      const fautifs = Object.entries(e)
        .filter(([, m]) => m)
        .map(([c]) => ONGLET_DU_CHAMP[c] ?? "infos")
      if (!fautifs.includes(onglet)) ouvrir(ONGLETS.find((o) => fautifs.includes(o)) ?? "infos")
      return
    }
    setEnvoi(true)
    try {
      const fd = versFormData(v, { evenement, affiche, retirerAffiche, fichiers, brouillon })
      const resultat = evenement ? await api.evenements.modifier(evenement.id, fd) : await api.evenements.creer(fd)
      const vientDEtrePublie = !brouillon && enBrouillon
      toast({
        title: brouillon
          ? "Brouillon enregistré"
          : vientDEtrePublie
            ? v.programmer
              ? "Mise en ligne programmée"
              : "Événement publié"
            : "Modifications enregistrées",
        description:
          vientDEtrePublie && v.notifier && !v.membres && !v.programmer
            ? "Les abonnés aux notifications sont prévenus."
            : resultat.titre,
      })
      onEnregistre(resultat)
    } catch (err) {
      setErreurApi(err instanceof Error ? err.message : "Enregistrement impossible.")
    } finally {
      setEnvoi(false)
    }
  }

  const desactive = lectureSeule || envoi

  return (
    <div className="flex flex-col gap-4">
      <Onglets<OngletEvenement>
        label="Rubriques de l'événement"
        actif={onglet}
        onChange={ouvrir}
        onglets={[
          { cle: "infos", label: "Infos" },
          { cle: "lieu", label: "Lieu" },
          { cle: "fichiers", label: "Affiche et supports" },
          { cle: "publication", label: "Publication" },
          ...(inscrits ? [{ cle: "inscrits" as const, label: "Inscrits", nombre: inscrits.nombre }] : []),
        ]}
      />
      {onglet === "inscrits" && inscrits?.contenu}
      <div className={cn("flex items-start gap-5", onglet === "inscrits" && "hidden")}>
        <Carte className="min-w-0 flex-1 p-5 sm:p-[26px]">
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(ev) => {
              ev.preventDefault()
              envoyer(false)
            }}
          >
            <fieldset disabled={desactive} className="flex min-w-0 flex-col gap-5">
              <legend className="sr-only">Détails de l&apos;événement</legend>
              {onglet === "infos" && (
                <>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
                    <Champ
                      label="Titre"
                      requis
                      erreur={erreurs.titre}
                      aide={`${v.titre.length} / ${MAX_TITRE} caractères`}
                    >
                      {(id) => (
                        <input
                          id={id}
                          className={CLASSE_SAISIE}
                          value={v.titre}
                          maxLength={MAX_TITRE}
                          onChange={(e) => maj("titre", e.target.value)}
                          placeholder="Ex. Journée culturelle"
                          aria-invalid={!!erreurs.titre}
                        />
                      )}
                    </Champ>

                    <Champ label="Type" requis erreur={erreurs.type}>
                      {(id) => (
                        <>
                          <input
                            id={id}
                            list={`${id}-types`}
                            className={CLASSE_SAISIE}
                            value={v.type}
                            maxLength={MAX_TYPE}
                            onChange={(e) => maj("type", e.target.value)}
                            placeholder="Conférence, cours…"
                            aria-invalid={!!erreurs.type}
                          />
                          <datalist id={`${id}-types`}>
                            {TYPES_SUGGERES.map((t) => (
                              <option key={t} value={t} />
                            ))}
                          </datalist>
                        </>
                      )}
                    </Champ>
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
                    <Champ label="Début" requis erreur={erreurs.date_debut}>
                      {(id) => (
                        <input
                          id={id}
                          type="datetime-local"
                          className={CLASSE_SAISIE}
                          value={v.date_debut}
                          onChange={(e) => maj("date_debut", e.target.value)}
                          aria-invalid={!!erreurs.date_debut}
                        />
                      )}
                    </Champ>
                    <Champ label="Fin (facultatif)" erreur={erreurs.date_fin}>
                      {(id) => (
                        <input
                          id={id}
                          type="datetime-local"
                          className={CLASSE_SAISIE}
                          value={v.date_fin}
                          min={v.date_debut || undefined}
                          onChange={(e) => maj("date_fin", e.target.value)}
                          aria-invalid={!!erreurs.date_fin}
                        />
                      )}
                    </Champ>
                  </div>

                  <Champ label="Description" requis erreur={erreurs.description}>
                    {(id) => (
                      <textarea
                        id={id}
                        className={CLASSE_ZONE_TEXTE}
                        value={v.description}
                        onChange={(e) => maj("description", e.target.value)}
                        placeholder="Programme, intervenants, public visé…"
                        aria-invalid={!!erreurs.description}
                      />
                    )}
                  </Champ>
                </>
              )}
              {onglet === "lieu" && (
                <div className="flex min-w-0 flex-col gap-5">
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
                    <Champ label="Nom du lieu" aide="Ou « Google Meet » pour un événement en ligne">
                      {(id) => (
                        <input
                          id={id}
                          className={CLASSE_SAISIE}
                          value={v.lieu_nom}
                          maxLength={MAX_LIEU_NOM}
                          onChange={(e) => maj("lieu_nom", e.target.value)}
                          placeholder="Amphi A, campus Plateau"
                        />
                      )}
                    </Champ>
                    <Champ label="Adresse">
                      {(id) => (
                        <input
                          id={id}
                          className={CLASSE_SAISIE}
                          value={v.lieu_adresse}
                          maxLength={MAX_LIEU_ADRESSE}
                          onChange={(e) => maj("lieu_adresse", e.target.value)}
                          placeholder="Boulevard de la République, Plateau"
                        />
                      )}
                    </Champ>
                  </div>
                  <Champ label="Fuseau horaire" aide="Les heures de début et de fin sont lues dans ce fuseau.">
                    {(id) => (
                      <>
                        <input
                          id={id}
                          list={`${id}-fuseaux`}
                          className={CLASSE_SAISIE}
                          value={v.timezone}
                          maxLength={50}
                          onChange={(e) => maj("timezone", e.target.value)}
                        />
                        <datalist id={`${id}-fuseaux`}>
                          {FUSEAUX_SUGGERES.map((t) => (
                            <option key={t} value={t} />
                          ))}
                        </datalist>
                      </>
                    )}
                  </Champ>
                </div>
              )}
              {onglet === "fichiers" && (
                <>
                  <div className="flex min-w-0 flex-col gap-2.5">
                    <span className="text-sm font-bold text-encre" id="libelle-affiche">
                      Affiche
                    </span>
                    {afficheActuelle ? (
                      <div className="flex items-center gap-3.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={afficheActuelle}
                          alt="Affiche actuelle"
                          className="h-[120px] w-24 flex-none rounded-xl object-cover"
                        />
                        <span className="flex min-w-0 flex-col gap-2 text-[13px] text-texte">
                          {affiche && (
                            <span className="break-all">
                              {affiche.name} · {tailleLisible(affiche.size)}
                            </span>
                          )}
                          <span className="flex gap-2">
                            <label
                              className={cn(
                                "inline-flex min-h-[38px] cursor-pointer items-center rounded-full border border-bordure bg-white px-4 text-sm font-semibold text-vert hover:border-vert has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bleu",
                                desactive && "pointer-events-none opacity-60",
                              )}
                            >
                              Remplacer
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => {
                                  const f = e.target.files?.[0]
                                  if (f) {
                                    setAffiche(f)
                                    setRetirerAffiche(false)
                                  }
                                  e.target.value = ""
                                }}
                              />
                            </label>
                            <BoutonIcone
                              icone={Trash2}
                              danger
                              label="Retirer l'affiche"
                              className="size-[38px]"
                              onClick={() => {
                                setAffiche(null)
                                setRetirerAffiche(true)
                              }}
                            />
                          </span>
                        </span>
                      </div>
                    ) : (
                      <ZoneDepot
                        accept="image/*"
                        titre="Glissez l'affiche ici"
                        aide="JPG ou PNG, format portrait de préférence"
                        onFichiers={([f]) => {
                          if (!f) return
                          if (!f.type.startsWith("image/")) {
                            setErreurs((p) => ({ ...p, media: "Choisissez une image." }))
                            return
                          }
                          setErreurs((p) => ({ ...p, media: undefined }))
                          setAffiche(f)
                          setRetirerAffiche(false)
                        }}
                        className={cn("p-4", desactive && "pointer-events-none opacity-60")}
                      />
                    )}
                    {erreurs.media && <span className="text-[13px] font-medium text-[#9A2D1F]">{erreurs.media}</span>}
                  </div>

                  <div className="border-t border-[#EEF2EF] pt-4">
                    <div className="flex flex-col gap-3.5">
                      <ChoixSegmente<Ressource>
                        legende="Supports de l'événement"
                        valeur={v.ressource}
                        onChange={(r) => maj("ressource", r)}
                        options={[
                          { valeur: "aucune", label: "Aucun" },
                          {
                            valeur: "lien",
                            label: (
                              <>
                                <Link2 className="size-4" strokeWidth={1.9} aria-hidden="true" /> Lien
                              </>
                            ),
                          },
                          {
                            valeur: "pdf",
                            label: (
                              <>
                                <FileText className="size-4" strokeWidth={1.9} aria-hidden="true" /> Fichiers
                              </>
                            ),
                          },
                        ]}
                      />
                      {v.ressource === "lien" && (
                        <Champ
                          label="Lien"
                          requis
                          erreur={erreurs.lien_resource}
                          aide="Replay, diaporama en ligne, formulaire…"
                        >
                          {(id) => (
                            <input
                              id={id}
                              type="url"
                              inputMode="url"
                              className={CLASSE_SAISIE}
                              value={v.lien_resource}
                              onChange={(e) => maj("lien_resource", e.target.value)}
                              placeholder="https://…"
                              aria-invalid={!!erreurs.lien_resource}
                            />
                          )}
                        </Champ>
                      )}
                      {v.ressource === "pdf" && (
                        <div className="flex flex-col gap-3">
                          {nbExistants > 0 && (
                            <div className="flex flex-col gap-1.5 text-sm">
                              <span className="font-semibold text-encre">
                                En ligne{fichiers.length ? " (seront remplacés par les nouveaux fichiers)" : ""}
                              </span>
                              <ul className="flex flex-col gap-1">
                                {(pdfsExistants.length
                                  ? pdfsExistants.map((p) => ({ id: p.id, url: p.fichier_url || p.fichier }))
                                  : [{ id: 0, url: evenement?.fichier_resource_url ?? "" }]
                                ).map((p, n) => (
                                  <li key={p.id}>
                                    <a
                                      href={p.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className={cn(
                                        "inline-flex items-center gap-2 font-semibold text-vert hover:text-surtitre",
                                        fichiers.length && "line-through opacity-60",
                                      )}
                                    >
                                      <FileText className="size-4" strokeWidth={1.9} aria-hidden="true" />
                                      Support {n + 1}
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <ZoneDepot
                            multiple
                            accept={EXTENSIONS_SUPPORT.join(",")}
                            titre={nbExistants ? "Remplacer par de nouveaux fichiers" : "Glissez les supports ici"}
                            aide="PDF, Word ou PowerPoint · 10 Mo max par fichier"
                            onFichiers={(f) => {
                              setFichiers((p) => [...p, ...f])
                              setErreurs((p) => ({ ...p, fichiers: undefined }))
                            }}
                            className={cn("p-4", desactive && "pointer-events-none opacity-60")}
                          />
                          {fichiers.length > 0 && (
                            <ul className="flex flex-col gap-2">
                              {fichiers.map((f, n) => (
                                <li
                                  key={`${f.name}-${n}`}
                                  className="flex items-center gap-3 rounded-xl border border-trait px-3 py-2 text-sm"
                                >
                                  <FileText
                                    className="size-4 flex-none text-bleu-fonce"
                                    strokeWidth={1.9}
                                    aria-hidden="true"
                                  />
                                  <span className="min-w-0 flex-1 truncate text-encre">{f.name}</span>
                                  <span className="flex-none text-xs text-gris">{tailleLisible(f.size)}</span>
                                  <BoutonIcone
                                    icone={X}
                                    label={`Retirer ${f.name}`}
                                    className="size-8"
                                    onClick={() => setFichiers((p) => p.filter((_, i) => i !== n))}
                                  />
                                </li>
                              ))}
                            </ul>
                          )}
                          {erreurs.fichiers && (
                            <span className="text-[13px] font-medium text-[#9A2D1F]">{erreurs.fichiers}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
              {onglet === "publication" && (
                <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
                  <Reglage
                    label="Réservé aux membres"
                    aide="L'événement n'apparaît pas sur le site et n'accepte pas d'inscriptions."
                    actif={v.membres}
                    onChange={(x) => maj("membres", x)}
                    disabled={desactive}
                  />
                  <Reglage
                    label="Inscriptions ouvertes"
                    aide="Les visiteurs et les membres peuvent s'inscrire depuis le site."
                    actif={v.ouvertes}
                    onChange={(x) => maj("ouvertes", x)}
                    disabled={desactive}
                  />
                  <div className="flex flex-col gap-2">
                    <Reglage
                      label="Limiter les places"
                      aide="Les inscriptions se ferment quand toutes les places sont prises."
                      actif={v.limiter}
                      onChange={(x) => maj("limiter", x)}
                      disabled={desactive}
                    />
                    {v.limiter && (
                      <Champ label="Nombre de places" requis erreur={erreurs.places}>
                        {(id) => (
                          <input
                            id={id}
                            type="number"
                            min={1}
                            inputMode="numeric"
                            className={cn(CLASSE_SAISIE, "max-w-[160px]")}
                            value={v.places}
                            onChange={(e) => maj("places", e.target.value)}
                            placeholder="200"
                            aria-invalid={!!erreurs.places}
                          />
                        )}
                      </Champ>
                    )}
                  </div>
                  {avantPublication && (
                    <ReglageProgrammation
                      actif={v.programmer}
                      date={v.programme_le}
                      onActif={(x) => maj("programmer", x)}
                      onDate={(x) => maj("programme_le", x)}
                      erreur={erreurs.programme_le}
                      disabled={desactive}
                    />
                  )}
                  {avantPublication && (
                    <Reglage
                      label="Prévenir les membres"
                      aide="Une notification part à la publication (pas pour un brouillon)."
                      actif={v.notifier}
                      onChange={(x) => maj("notifier", x)}
                      disabled={desactive}
                    />
                  )}
                  {!enBrouillon && (
                    <Reglage
                      label="Archivé"
                      aide="Retiré du site et inscriptions fermées. Un événement passé est archivé automatiquement."
                      actif={v.archive}
                      onChange={(x) => maj("archive", x)}
                      disabled={desactive}
                    />
                  )}
                </div>
              )}
            </fieldset>

            {erreurApi && <MessageErreur>{erreurApi}</MessageErreur>}

            {(!lectureSeule || actionDanger) && (
              <PiedFormulaire>
                {actionDanger && <div className="mr-auto">{actionDanger}</div>}
                {!lectureSeule && (
                  <>
                    <LienBouton href={lienAnnuler} variante="discret" taille="sm">
                      Annuler
                    </LienBouton>
                    {enBrouillon && (
                      <Bouton variante="discret" taille="sm" disabled={envoi} onClick={() => envoyer(true)}>
                        Enregistrer le brouillon
                      </Bouton>
                    )}
                    <Bouton type="submit" taille="sm" disabled={envoi}>
                      {envoi && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                      {enBrouillon
                        ? v.programmer
                          ? "Programmer l'événement"
                          : "Publier l'événement"
                        : programme && !v.programmer
                          ? "Publier maintenant"
                          : "Enregistrer les modifications"}
                    </Bouton>
                  </>
                )}
              </PiedFormulaire>
            )}
          </form>
        </Carte>

        <div className="hidden w-[320px] flex-none xl:block">
          <ApercuEvenement
            titre={v.titre}
            type={v.type}
            debut={v.date_debut}
            lieu={v.lieu_nom}
            affiche={afficheActuelle}
          />
        </div>
      </div>
    </div>
  )
}
