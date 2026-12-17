import type { Metadata } from "next"
import { Clock, Facebook, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react"
import { FormulaireContact } from "@/components/contact/formulaire"
import { Footer } from "@/components/layout/footer"
import { Bandeau } from "@/components/site/bandeau"
import { CONTENEUR, FilAriane, Photo, Surtitre, Titre, Visages } from "@/components/site/elements"
import { CONTACT, PHOTOS } from "@/lib/site"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Contact - AJEMIUA",
  description:
    "Contactez l'AJEMIUA pour rejoindre notre association, poser vos questions ou proposer des collaborations : WhatsApp, téléphone, e-mail ou sur le campus.",
  keywords: "contact AJEMIUA, rejoindre association, questions, collaboration, formulaire contact",
}

const CANAUX: { Icone: LucideIcon; vert?: boolean; type: string; titre: string; detail: string; href: string }[] = [
  { Icone: MessageCircle, vert: true, type: "WhatsApp", titre: "Groupe AJEMIUA", detail: "Réponse rapide", href: CONTACT.whatsapp },
  { Icone: Phone, type: "Téléphone", titre: CONTACT.telephone.affiche, detail: "Lun-Ven 9h-17h", href: CONTACT.telephone.lien },
  { Icone: Mail, type: "E-mail", titre: CONTACT.email, detail: "Pour les demandes détaillées", href: `mailto:${CONTACT.email}` },
  { Icone: MapPin, type: "Sur le campus", titre: "Mosquée du campus 2", detail: "Rendez-vous sur demande", href: "/prayer-spaces" },
]

const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"]

const PERMANENCES: { qui: string; couleur: string; creneaux: (string | null)[] }[] = [
  { qui: "Bureau exécutif", couleur: "bg-vert text-white", creneaux: ["9h-17h", null, "9h-17h", null, "9h-17h", null] },
  { qui: "Responsable des activités", couleur: "bg-bleu-fonce text-white", creneaux: [null, "9h-17h", null, "9h-17h", null, null] },
  { qui: "Soutien scolaire", couleur: "bg-bleu-clair text-vert", creneaux: [null, null, null, null, null, "Matin"] },
]

const ICONE = "flex size-[46px] flex-none items-center justify-center rounded-[14px] bg-bleu-pale text-[#0A6FA3]"
const RUBRIQUE = "mb-1 text-xs font-bold uppercase tracking-[.12em] text-surtitre"

function Coordonnee({ Icone, titre, children, dernier }: { Icone: LucideIcon; titre: string; children: React.ReactNode; dernier?: boolean }) {
  return (
    <div className={cn("flex gap-4 py-[22px]", !dernier && "border-b border-[#E1EBE5]")}>
      <span className={ICONE}>
        <Icone className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="flex flex-1 flex-col gap-0.5 text-[15px] leading-[1.55]">
        <span className={RUBRIQUE}>{titre}</span>
        {children}
      </div>
    </div>
  )
}

function CarteReseau({
  photo,
  position,
  Icone,
  vert,
  reseau,
  titre,
  texte,
  lien,
  action,
}: {
  photo: string
  position: string
  Icone: LucideIcon
  vert?: boolean
  reseau: string
  titre: string
  texte: string
  lien: string
  action: string
}) {
  return (
    <div className="relative flex min-h-[320px] min-w-0 flex-[1_1_min(100%,420px)] items-end overflow-hidden rounded-[28px] text-white">
      <Photo src={photo} position={position} sizes="(min-width: 1024px) 620px, 100vw" />
      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,48,31,.2)_0%,rgba(8,48,31,.9)_70%)]" />
      <div className="relative flex w-full flex-col gap-3 p-6 sm:p-8">
        <span className={cn("flex size-[52px] items-center justify-center rounded-2xl", vert ? "bg-[#25A15A]" : "bg-bleu-fonce")}>
          <Icone className="size-[22px]" aria-hidden="true" />
        </span>
        <span className="text-[13px] font-bold uppercase tracking-[.14em] text-bleu-clair">{reseau}</span>
        <span className="font-serif text-[32px] leading-[1.15]">{titre}</span>
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <span className="max-w-[300px] text-[15px] text-menthe">{texte}</span>
          <a
            href={lien}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[50px] items-center rounded-full bg-white px-6 text-[15px] font-bold text-vert hover:bg-bleu-pale"
          >
            {action}
          </a>
        </div>
      </div>
    </div>
  )
}

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <main className="flex-1">
        <Bandeau photo={PHOTOS.amphiConference} position="center 45%" className="flex flex-col gap-10 pb-[150px] pt-9 sm:pt-14">
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div className="flex min-w-0 flex-[1_1_min(100%,560px)] flex-col gap-[22px]">
              <FilAriane page="Contact" clair />
              <h1 className="font-serif text-[clamp(46px,5.6vw,80px)] font-medium leading-none tracking-[-.02em]">
                Une question ? <em className="whitespace-nowrap text-bleu-clair">Écrivez-nous.</em>
              </h1>
              <p className="max-w-[32em] text-[17px] leading-[1.65] text-menthe sm:text-[19px]">
                Adhésion, activités, soutien scolaire, partenariat ou simple question : le bureau vous répond, sur
                WhatsApp, par téléphone ou directement sur le campus.
              </p>
            </div>
            <div className="flex items-center gap-3.5 rounded-full border border-white/15 bg-white/10 py-3 pl-3 pr-5">
              <Visages photos={[PHOTOS.membre1, PHOTOS.membre2, PHOTOS.membre3]} />
              <span className="flex flex-col leading-[1.3]">
                <span className="text-[15px] font-bold">Le bureau répond en général</span>
                <span className="text-[13px] text-menthe">en moins de 24 h sur WhatsApp</span>
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            {CANAUX.map(({ Icone, vert, type, titre, detail, href }) => (
              <a
                key={type}
                href={href}
                {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
                className="flex min-w-0 flex-[1_1_220px] flex-col gap-3.5 rounded-[20px] border border-white/15 bg-white/[.08] p-6 transition-colors hover:bg-white/[.14]"
              >
                <span className={cn("flex size-12 items-center justify-center rounded-[14px]", vert ? "bg-[#25A15A]" : "bg-bleu-fonce")}>
                  <Icone className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-[3px]">
                  <span className="text-[13px] text-menthe-fonce">{type}</span>
                  <span className="break-words text-[17px] font-bold">{titre}</span>
                  <span className="text-[13px] text-menthe">{detail}</span>
                </span>
              </a>
            ))}
          </div>
        </Bandeau>

        <section className="px-5 sm:px-10">
          <div className="relative mx-auto -mt-[100px] flex max-w-[1280px] flex-wrap items-start gap-8">
            <FormulaireContact />
            <div className="flex min-w-0 flex-[1_1_min(100%,360px)] flex-col gap-5 lg:pt-[130px]">
              <div className="rounded-3xl border border-trait bg-white px-7 pb-2.5 pt-2">
                <Coordonnee Icone={MapPin} titre="Adresse">
                  <span className="font-semibold">Institut Universitaire d’Abidjan</span>
                  <span className="text-gris">Bureau : Mosquée principale du campus 2</span>
                  <span className="text-gris">Abidjan, Côte d’Ivoire</span>
                </Coordonnee>
                <Coordonnee Icone={Phone} titre="Téléphone">
                  <a href={CONTACT.telephone.lien} className="font-semibold hover:text-bleu-fonce">
                    {CONTACT.telephone.affiche}
                  </a>
                  <a href={CONTACT.telephoneSecondaire.lien} className="text-gris hover:text-bleu-fonce">
                    {CONTACT.telephoneSecondaire.affiche} (secondaire)
                  </a>
                </Coordonnee>
                <Coordonnee Icone={Mail} titre="E-mail">
                  <a href={`mailto:${CONTACT.email}`} className="font-semibold hover:text-bleu-fonce">
                    {CONTACT.email}
                  </a>
                </Coordonnee>
                <Coordonnee Icone={Clock} titre="Horaires du bureau" dernier>
                  <span className="mt-1 flex justify-between">
                    <span>Lundi - Vendredi</span>
                    <span className="font-semibold">9h - 17h</span>
                  </span>
                  <span className="flex justify-between">
                    <span>Samedi</span>
                    <span className="font-semibold">9h - 12h</span>
                  </span>
                  <span className="flex justify-between text-[#8A988F]">
                    <span>Dimanche</span>
                    <span>Fermé</span>
                  </span>
                </Coordonnee>
              </div>
              <div className="relative flex min-h-[230px] items-end overflow-hidden rounded-3xl text-white">
                <Photo src={PHOTOS.amphiPlein} sizes="420px" />
                <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,74,49,.15)_0%,rgba(11,74,49,.92)_75%)]" />
                <div className="relative flex flex-col gap-1.5 p-6">
                  <span className="font-serif text-2xl leading-[1.2]">Passez nous voir après la prière de Dhuhr.</span>
                  <span className="text-sm text-menthe">Un membre du bureau est présent à la mosquée du campus 2.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={cn(CONTENEUR, "flex flex-wrap items-center gap-14 pt-20 sm:pt-[110px]")}>
          <div className="flex min-w-0 flex-[1_1_min(100%,300px)] flex-col gap-4">
            <Surtitre>Permanences</Surtitre>
            <Titre className="text-[clamp(34px,3.4vw,48px)]">Qui trouver, et quel jour.</Titre>
            <p className="text-[17px] leading-[1.7] text-gris">
              Pour un rendez-vous en dehors de ces créneaux, écrivez-nous sur WhatsApp : nous trouvons un moment
              ensemble.
            </p>
          </div>
          <div className="relative min-w-0 flex-[2_1_min(100%,640px)] overflow-x-auto rounded-3xl border border-trait bg-white p-5 sm:p-8">
            <table className="w-full min-w-[600px] border-separate border-spacing-2.5">
              <thead>
                <tr>
                  <td className="w-[220px]" />
                  {JOURS.map((j) => (
                    <th key={j} scope="col" className="text-center text-[13px] font-bold uppercase tracking-[.08em] text-discret">
                      {j}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMANENCES.map(({ qui, couleur, creneaux }) => (
                  <tr key={qui}>
                    <th scope="row" className="text-left text-[15px] font-semibold">
                      {qui}
                    </th>
                    {creneaux.map((c, i) => (
                      <td
                        key={JOURS[i]}
                        className={cn("h-[52px] rounded-xl text-center text-[13px] font-bold", c ? couleur : "bg-brume")}
                      >
                        {c ?? <span className="sr-only">Pas de permanence</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={cn(CONTENEUR, "flex flex-col gap-9 pb-20 pt-20 sm:pb-[100px] sm:pt-[110px]")}>
          <div className="flex max-w-[640px] flex-col gap-3.5">
            <Surtitre>Restons connectés</Surtitre>
            <Titre className="text-[clamp(34px,3.4vw,48px)]">La communauté vit aussi en ligne.</Titre>
          </div>
          <div className="flex flex-wrap gap-6">
            <CarteReseau
              photo={PHOTOS.repasSolidarite}
              position="center 40%"
              Icone={MessageCircle}
              vert
              reseau="WhatsApp"
              titre="Rejoignez le groupe AJEMIUA"
              texte="Annonces, rappels et entraide entre étudiants, chaque jour."
              lien={CONTACT.whatsapp}
              action="Rejoindre le groupe"
            />
            <CarteReseau
              photo={PHOTOS.diplomeesScene}
              position="center 35%"
              Icone={Facebook}
              reseau="Facebook"
              titre="Suivez nos activités en photos"
              texte="Conférences, remises de diplômes et journées culturelles."
              lien={CONTACT.facebook}
              action="Voir la page"
            />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
