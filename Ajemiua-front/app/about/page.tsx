import type { Metadata } from "next"
import { Footer } from "@/components/layout/footer"
import { Bandeau } from "@/components/site/bandeau"
import { CONTENEUR, FilAriane, Khatam, Photo, Surtitre, Titre } from "@/components/site/elements"
import { Rejoindre } from "@/components/site/rejoindre"
import { BUREAU, MANDAT, PHOTOS } from "@/lib/site"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "À propos - AJEMIUA",
  description:
    "Découvrez l'histoire, la mission, les valeurs et l'équipe dirigeante de l'Association des Jeunes Étudiants Musulmans de l'IUA.",
  keywords: "AJEMIUA, à propos, histoire, mission, valeurs islamiques, bureau exécutif, IUA",
}

const CHIFFRES = [
  { valeur: "11 000+", libelle: "membres" },
  { valeur: "2018", libelle: "année de fondation" },
  { valeur: "50+", libelle: "activités par an" },
  { valeur: "15+", libelle: "projets d’entraide" },
]

const ENGAGEMENTS = [
  {
    titre: "Notre mission",
    texte:
      "Promouvoir l’entraide, l’apprentissage et les activités islamiques et estudiantines au sein de l’Institut Universitaire d’Abidjan, en créant un environnement propice à l’épanouissement spirituel et académique.",
  },
  {
    titre: "Notre vision",
    texte:
      "Devenir la référence en matière d’association étudiante musulmane, formant des leaders conscients de leurs responsabilités spirituelles et sociales, capables de contribuer positivement à la société.",
  },
  {
    titre: "Nos objectifs",
    texte:
      "Renforcer la fraternité islamique, faciliter l’intégration des nouveaux étudiants, organiser des activités éducatives et culturelles, et créer des opportunités d’entraide et de solidarité.",
  },
]

const VALEURS = [
  { nom: "Fraternité", arabe: "أُخُوَّة", texte: "Cultiver l’amour et la solidarité entre les membres de notre communauté." },
  { nom: "Savoir", arabe: "عِلْم", texte: "Promouvoir l’apprentissage continu et l’excellence académique." },
  { nom: "Entraide", arabe: "تَعَاوُن", texte: "Soutenir nos frères et sœurs dans leurs défis académiques et personnels." },
  { nom: "Excellence", arabe: "إِحْسَان", texte: "Viser l’excellence dans tous nos projets et toutes nos activités." },
  { nom: "Respect", arabe: "اِحْتِرَام", texte: "Respecter la diversité et promouvoir le dialogue interculturel." },
  { nom: "Intégrité", arabe: "أَمَانَة", texte: "Agir avec honnêteté et transparence dans toutes nos actions." },
]

const HISTOIRE = [
  { annee: "2018", titre: "Fondation de l’AJEMIUA", texte: "Création de l’association par un groupe d’étudiants musulmans passionnés." },
  { annee: "2019", titre: "Premiers programmes", texte: "Lancement des premiers cours de Tajwid et des conférences islamiques." },
  { annee: "2020", titre: "Expansion des activités", texte: "Diversification avec des projets sociaux et d’entraide étudiante." },
  { annee: "2021", titre: "Reconnaissance officielle", texte: "Obtention du statut officiel d’association étudiante de l’IUA." },
  { annee: "2022-2024", titre: "Croissance continue", texte: "Plus de membres et des partenariats renforcés." },
  { annee: "Aujourd’hui", titre: "11 000+ membres", texte: "Une communauté présente à chaque étape de la vie étudiante." },
]

function EnTete({ surtitre, titre, texte, clair }: { surtitre: string; titre: string; texte?: string; clair?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex max-w-[640px] flex-col gap-3.5">
        <Surtitre clair={clair}>{surtitre}</Surtitre>
        <Titre className="text-[clamp(36px,3.8vw,54px)]">{titre}</Titre>
      </div>
      {texte && <p className="max-w-[400px] text-[17px] leading-[1.7] text-gris">{texte}</p>}
    </div>
  )
}

function Silhouette() {
  return (
    <div role="img" aria-label="Photo à venir" className="fond-motif flex h-[300px] w-full items-end justify-center overflow-hidden rounded-[999px_999px_20px_20px]">
      <svg width="150" height="190" viewBox="0 0 150 190" aria-hidden="true">
        <circle cx="75" cy="62" r="38" fill="#CFE0D6" />
        <path d="M8 190c4-50 32-78 67-78s63 28 67 78z" fill="#CFE0D6" />
      </svg>
    </div>
  )
}

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <main className="flex-1">
        <Bandeau photo={PHOTOS.amphiPlein} className="flex flex-wrap items-center gap-14 pb-24 pt-9 sm:pt-14">
          <div className="flex min-w-0 flex-[1.15_1_min(100%,520px)] flex-col gap-6">
            <FilAriane page="À propos" clair />
            <p dir="rtl" lang="ar" className="self-start font-arabic text-[28px] leading-[1.4] text-bleu-clair">
              وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ
            </p>
            <h1 className="font-serif text-[clamp(46px,5.6vw,80px)] font-medium leading-none tracking-[-.02em]">
              Une famille de foi au cœur de <em className="text-bleu-clair">l’IUA</em>
            </h1>
            <p className="max-w-[32em] text-[17px] leading-[1.65] text-menthe sm:text-[19px]">
              Depuis 2018, l’Association des Jeunes Étudiants Musulmans de l’Institut Universitaire d’Abidjan offre à
              chaque étudiant un cadre pour prier, apprendre et s’entraider, sans jamais séparer la réussite des études
              de l’épanouissement spirituel.
            </p>
            <dl className="flex flex-wrap gap-7 border-t border-white/15 pt-[22px]">
              {CHIFFRES.map(({ valeur, libelle }, i) => (
                <div
                  key={libelle}
                  className={cn("flex flex-col-reverse gap-1", i < CHIFFRES.length - 1 && "border-white/15 pr-7 sm:border-r")}
                >
                  <dt className="text-sm text-menthe-fonce">{libelle}</dt>
                  <dd className="font-serif text-[44px] leading-none">{valeur}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative h-[460px] min-w-0 flex-[1_1_min(100%,400px)] sm:h-[560px]">
            <div className="absolute right-0 top-0 h-full w-[78%] overflow-hidden rounded-[999px_999px_24px_24px] border-8 border-white/10">
              <Photo src={PHOTOS.soeursGroupe} alt="Groupe de sœurs de l’AJEMIUA" sizes="440px" className="object-[50%_35%]" />
            </div>
            <div className="absolute bottom-10 left-0 size-[170px] overflow-hidden rounded-full border-8 border-vert sm:size-[210px]">
              <Photo src={PHOTOS.freresDuo} alt="Deux frères de l’AJEMIUA" sizes="210px" />
            </div>
            <div className="absolute left-0 top-10 flex items-center gap-3 rounded-2xl bg-white px-[18px] py-3.5 text-encre shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:left-[30px]">
              <span className="flex size-11 items-center justify-center rounded-xl bg-bleu-fonce text-white">
                <Khatam className="size-[22px]" />
              </span>
              <span className="flex flex-col leading-[1.3]">
                <span className="text-[15px] font-bold">Association officielle</span>
                <span className="text-[13px] text-gris">reconnue par l’IUA depuis 2021</span>
              </span>
            </div>
          </div>
        </Bandeau>

        <section className={cn(CONTENEUR, "flex flex-col gap-14 py-20 sm:pb-[100px] sm:pt-[110px]")}>
          <EnTete
            surtitre="Ce qui nous anime"
            titre="L’excellence académique et spirituelle, ensemble."
            texte="Trois engagements guident chacune de nos actions, du premier jour de l’étudiant à l’IUA jusqu’à sa remise de diplôme."
          />
          <div className="flex flex-wrap gap-12">
            {ENGAGEMENTS.map(({ titre, texte }, i) => (
              <div
                key={titre}
                className={cn(
                  "flex min-w-0 flex-[1_1_min(100%,300px)] flex-col gap-4 border-t-2 pt-[26px]",
                  i === 0 ? "border-bleu" : "border-bordure",
                )}
              >
                <span className={cn("font-serif text-[64px] leading-[.9]", i === 0 ? "text-bleu-fonce" : "text-[#6E9884]")}>
                  0{i + 1}
                </span>
                <h3 className="font-serif text-[30px] font-medium text-vert">{titre}</h3>
                <p className="text-base leading-[1.75] text-texte">{texte}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-5 sm:px-10">
          <div className="mx-auto flex max-w-[1280px] flex-wrap gap-5">
            <div className="relative h-[300px] min-w-0 flex-[2_1_min(100%,520px)] overflow-hidden rounded-3xl sm:h-[420px]">
              <Photo src={PHOTOS.amphiConference} alt="Amphithéâtre plein lors d’une conférence de l’AJEMIUA" sizes="(min-width: 1024px) 800px, 100vw" />
            </div>
            <div className="flex min-w-0 flex-[1_1_min(100%,320px)] flex-col gap-5">
              <div className="relative h-[250px] overflow-hidden rounded-3xl">
                <Photo src={PHOTOS.diplomeePortrait} alt="Une diplômée de l’IUA, membre de l’AJEMIUA" sizes="420px" className="object-[50%_25%]" />
              </div>
              <div className="flex flex-1 flex-col justify-center gap-2 rounded-3xl bg-bleu-fonce px-7 py-[26px] text-white">
                <span className="font-serif text-[23px] leading-[1.3]">
                  Chaque année, des centaines de nos membres reçoivent leur diplôme de l’IUA.
                </span>
                <span className="text-sm text-bleu-pale">Réussir ses études fait partie de notre engagement.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 pt-20 sm:px-10 sm:pt-[110px]">
          <div className="relative mx-auto max-w-[1280px] overflow-hidden rounded-[32px] bg-brume px-6 py-12 sm:px-14 sm:py-[72px]">
            <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute -right-[60px] -top-[60px] size-[360px] opacity-50">
              <g fill="none" stroke="#DCE5DF" strokeWidth="1">
                <rect x="20" y="20" width="60" height="60" />
                <rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" />
                <circle cx="50" cy="50" r="16" />
              </g>
            </svg>
            <div className="relative mb-11">
              <EnTete surtitre="Nos valeurs islamiques" titre="Six principes qui nous rassemblent." />
            </div>
            <ul className="relative grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-[18px]">
              {VALEURS.map(({ nom, arabe, texte }) => (
                <li key={nom} className="flex flex-col gap-2.5 rounded-[20px] border border-[#E1EBE5] bg-white px-7 py-[30px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-serif text-[27px] text-vert">{nom}</span>
                    <span dir="rtl" lang="ar" className="font-arabic text-[30px] leading-none text-bleu-fonce">
                      {arabe}
                    </span>
                  </div>
                  <p className="text-[15px] leading-[1.65] text-gris">{texte}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="px-5 pt-20 sm:px-10 sm:pt-[110px]">
          <div className="relative mx-auto max-w-[1280px] overflow-hidden rounded-[32px] bg-vert text-white">
            <Photo src={PHOTOS.cours} sizes="1280px" className="scale-[1.02] blur-[3px]" />
            <span aria-hidden="true" className="absolute inset-0 bg-vert/90" />
            <div className="relative flex flex-col gap-12 px-6 pb-16 pt-12 sm:px-14 sm:pt-[72px]">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div className="flex max-w-[620px] flex-col gap-3.5">
                  <Surtitre clair>Notre histoire</Surtitre>
                  <Titre className="text-[clamp(36px,3.8vw,54px)]">De quelques étudiants à une grande famille.</Titre>
                </div>
                <p dir="rtl" lang="ar" className="font-arabic text-[26px] text-bleu-clair">
                  وَقُل رَّبِّ زِدْنِي عِلْمًا
                </p>
              </div>
              <ol className="relative flex flex-wrap gap-x-2 gap-y-7">
                <span aria-hidden="true" className="absolute inset-x-0 top-2 hidden h-0.5 bg-[linear-gradient(90deg,rgba(255,255,255,.5),rgba(127,211,245,.9))] lg:block" />
                {HISTOIRE.map(({ annee, titre, texte }, i) => {
                  const dernier = i === HISTOIRE.length - 1
                  return (
                    <li key={annee} className="flex min-w-0 flex-[1_1_170px] flex-col gap-3 pr-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "relative z-[1] size-[18px] rounded-full border-4 shadow-[0_0_0_1px_rgba(255,255,255,.4)]",
                          dernier ? "border-bleu-fonce bg-bleu-clair" : "border-vert bg-white",
                        )}
                      />
                      <span className={cn("mt-2 font-serif text-[34px] leading-none", dernier && "text-bleu-clair")}>{annee}</span>
                      <span className="text-base font-bold">{titre}</span>
                      <span className="text-sm leading-[1.6] text-menthe">{texte}</span>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>
        </section>

        <section id="bureau" className={cn(CONTENEUR, "flex scroll-mt-6 flex-col gap-11 pt-20 sm:pt-[110px]")}>
          <EnTete
            surtitre={`Le bureau exécutif ${MANDAT}`}
            titre="Les visages derrière l’AJEMIUA."
            texte="Des étudiants bénévoles, élus pour un an, qui font vivre l’association au quotidien."
          />
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-6">
            {BUREAU.map((membre) => (
              <li key={membre.poste} className="flex flex-col gap-3.5">
                {membre.photo ? (
                  <div className="relative h-[300px] overflow-hidden rounded-[999px_999px_20px_20px]">
                    <Photo src={membre.photo} alt={membre.nom} sizes="240px" className="object-[50%_18%]" />
                  </div>
                ) : (
                  <Silhouette />
                )}
                <div className="flex flex-col gap-[3px] px-1">
                  <span className="text-[17px] font-bold">{membre.nom}</span>
                  <span className="text-sm font-semibold text-bleu-fonce">{membre.poste}</span>
                  <span className="text-[13px] text-discret">{membre.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <Rejoindre />
      </main>
      <Footer />
    </div>
  )
}
