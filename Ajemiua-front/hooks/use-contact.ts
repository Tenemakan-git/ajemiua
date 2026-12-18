"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import type { ParametresPublics } from "@/lib/api/parametres"
import { CONTACT } from "@/lib/site"

/** Un seul appel par visite, partagé entre le pied de page, la page Contact et la connexion */
let promesse: Promise<ParametresPublics | null> | null = null
const charger = () =>
  (promesse ??= api.parametres.publics().catch(() => {
    promesse = null
    return null
  }))

/** « facebook.com/… » → « https://facebook.com/… » */
const lienWeb = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url.replace(/^\/+/, "")}`)

/** Réglages publics du bureau ; null tant qu'ils ne sont pas chargés (ou si l'API est injoignable) */
export function useParametresPublics(): ParametresPublics | null {
  const [p, setP] = useState<ParametresPublics | null>(null)
  useEffect(() => {
    let annule = false
    charger().then((r) => !annule && setP(r))
    return () => {
      annule = true
    }
  }, [])
  return p
}

/** Coordonnées publiques : celles des Paramètres du bureau, sinon celles de lib/site.ts */
export function useContact() {
  const p = useParametresPublics()
  return {
    ...CONTACT,
    email: p?.email_contact || CONTACT.email,
    telephone: p?.telephone
      ? { affiche: p.telephone, lien: `tel:${p.telephone.replace(/[^\d+]/g, "")}` }
      : CONTACT.telephone,
    whatsapp: p?.whatsapp ? lienWeb(p.whatsapp) : CONTACT.whatsapp,
    facebook: p?.facebook ? lienWeb(p.facebook) : CONTACT.facebook,
    adresse: p?.adresse || null,
    nomComplet: p?.nom_complet || "Association des Jeunes Étudiants Musulmans de l’Institut Universitaire d’Abidjan",
    sigle: p?.sigle || "AJEMIUA",
  }
}
