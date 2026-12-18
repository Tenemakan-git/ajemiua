"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { Mail } from "lucide-react"
import { Bouton, Pastille, Surtitre } from "@/components/site/elements"
import { useContact } from "@/hooks/use-contact"

const SUJETS = [
  "Adhésion",
  "Activités",
  "Ressources islamiques",
  "Soutien scolaire",
  "Espaces de prière",
  "Partenariat",
  "Autre",
]

const CHAMP =
  "w-full rounded-[14px] border border-bordure bg-[#F6F9F7] px-[18px] text-[15px] text-encre placeholder:text-[#8A988F] focus:border-vert focus:bg-white focus:outline-none focus:ring-2 focus:ring-vert/15"

function Champ({ libelle, requis, children }: { libelle: string; requis?: boolean; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-[1_1_240px] flex-col gap-2">
      <span className="text-sm font-semibold">
        {libelle} {requis && <span className="text-bleu-fonce">*</span>}
      </span>
      {children}
    </label>
  )
}

/**
 * L'API n'a pas (encore) de point d'envoi de messages : le formulaire prépare un e-mail
 * dans la messagerie du visiteur, adressé au bureau, prêt à partir.
 */
export function FormulaireContact() {
  const contact = useContact()
  const [sujet, setSujet] = useState(SUJETS[0])
  const [prepare, setPrepare] = useState(false)

  const envoyer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const donnees = new FormData(e.currentTarget)
    const lire = (cle: string) => String(donnees.get(cle) ?? "").trim()
    const signature = [lire("nom"), lire("email"), lire("telephone"), lire("filiere") && `Filière : ${lire("filiere")}`]
    const corps = `${lire("message")}\n\n—\n${signature.filter(Boolean).join("\n")}`
    const objet = `[Site AJEMIUA] ${sujet} – ${lire("nom")}`
    window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps)}`
    setPrepare(true)
  }

  return (
    <form
      onSubmit={envoyer}
      className="flex min-w-0 flex-[1.5_1_min(100%,560px)] flex-col gap-6 rounded-[28px] border border-trait bg-white p-6 shadow-[0_30px_70px_rgba(11,74,49,.14)] sm:p-12"
    >
      <div className="flex flex-col gap-2.5">
        <Surtitre>Formulaire de contact</Surtitre>
        <h2 className="font-serif text-[34px] font-medium leading-[1.1] sm:text-[40px]">Envoyez-nous un message</h2>
      </div>
      <div className="flex flex-wrap gap-[18px]">
        <Champ libelle="Nom complet" requis>
          <input name="nom" required autoComplete="name" placeholder="Votre nom complet" className={`${CHAMP} min-h-[54px]`} />
        </Champ>
        <Champ libelle="E-mail" requis>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="votre.email@exemple.com"
            className={`${CHAMP} min-h-[54px]`}
          />
        </Champ>
      </div>
      <div className="flex flex-wrap gap-[18px]">
        <Champ libelle="Téléphone">
          <input
            name="telephone"
            type="tel"
            autoComplete="tel"
            placeholder="+225 07 00 00 00 00"
            className={`${CHAMP} min-h-[54px]`}
          />
        </Champ>
        <Champ libelle="Filière et niveau">
          <input name="filiere" placeholder="Ex. Licence 2, Finance" className={`${CHAMP} min-h-[54px]`} />
        </Champ>
      </div>
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-sm font-semibold">
          Votre demande concerne <span className="text-bleu-fonce">*</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {SUJETS.map((s) => (
            <Pastille key={s} actif={s === sujet} onClick={() => setSujet(s)} className="min-h-10 px-4">
              {s}
            </Pastille>
          ))}
        </div>
      </fieldset>
      <Champ libelle="Message" requis>
        <textarea
          name="message"
          required
          rows={6}
          placeholder="As-salamu alaykum, je souhaiterais…"
          className={`${CHAMP} min-h-[150px] resize-y py-4`}
        />
      </Champ>
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1.5">
        <span className="max-w-[330px] text-[13px] leading-normal text-discret">
          {prepare ? (
            <span role="status" className="text-vert">
              Votre messagerie s’est ouverte avec le message prêt à partir : il ne reste qu’à l’envoyer. Rien ne
              s’ouvre ? Écrivez-nous directement à {contact.email}.
            </span>
          ) : (
            "Le message s’ouvre dans votre messagerie, adressé au bureau. Vos informations servent uniquement à vous répondre."
          )}
        </span>
        <Bouton type="submit" taille="lg" className="px-[34px] shadow-[0_12px_28px_rgba(11,74,49,.25)]">
          <Mail className="size-5" aria-hidden="true" />
          Envoyer le message
        </Bouton>
      </div>
    </form>
  )
}
