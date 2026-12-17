import Link from "next/link"
import { CONTENEUR, Photo, Surtitre, Titre } from "@/components/site/elements"
import { BUREAU, MANDAT, PHOTOS } from "@/lib/site"
import { cn } from "@/lib/utils"

const VALEURS = [
  { nom: "Fraternité", texte: "Cultiver l’amour et la solidarité entre les membres" },
  { nom: "Savoir", texte: "Promouvoir l’apprentissage et l’excellence académique" },
  { nom: "Entraide", texte: "Soutenir nos frères et sœurs dans leurs défis" },
]

export function QuiSommesNous() {
  return (
    <section className={cn(CONTENEUR, "flex flex-wrap items-center gap-12 py-20 sm:gap-16 sm:pb-[100px] sm:pt-[110px]")}>
      <div className="relative h-[420px] min-w-0 flex-[1_1_min(100%,440px)] sm:h-[540px]">
        <div className="absolute left-0 top-0 h-[86%] w-[66%] overflow-hidden rounded-[22px]">
          <Photo src={PHOTOS.repasFraternel} alt="Repas fraternel de l’AJEMIUA" sizes="(min-width: 1024px) 380px, 66vw" />
        </div>
        <div className="absolute bottom-0 right-0 h-[64%] w-[46%] overflow-hidden rounded-[999px_999px_22px_22px] border-8 border-white">
          <Photo src={PHOTOS.etudiantes} alt="Étudiantes de l’AJEMIUA" sizes="(min-width: 1024px) 270px, 46vw" />
        </div>
        <div className="absolute bottom-6 left-3 flex max-w-[200px] flex-col gap-0.5 rounded-2xl bg-vert px-[22px] py-[18px] text-white sm:left-6">
          <span className="font-serif text-[34px] leading-none">15+</span>
          <span className="text-[13px] text-menthe">projets sociaux d’entraide et de solidarité</span>
        </div>
      </div>

      <div className="flex min-w-0 flex-[1_1_min(100%,440px)] flex-col gap-[22px]">
        <Surtitre>Qui sommes-nous</Surtitre>
        <Titre>Une communauté de foi et de savoir au cœur du campus.</Titre>
        <p className="text-[17px] leading-[1.7] text-texte">
          L’AJEMIUA rassemble les étudiants musulmans de l’Institut Universitaire d’Abidjan autour de la prière, de
          l’apprentissage et de l’entraide, pour réussir ses études sans perdre de vue l’essentiel.
        </p>
        <ul className="mt-1.5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5">
          {VALEURS.map(({ nom, texte }) => (
            <li key={nom} className="flex flex-col gap-1.5 rounded-2xl bg-brume p-[18px]">
              <span className="font-bold text-vert">{nom}</span>
              <span className="text-sm leading-normal text-gris">{texte}</span>
            </li>
          ))}
        </ul>
        <Link
          href="/about"
          className="inline-flex min-h-12 items-center self-start border-b-2 border-bleu text-[15px] font-bold text-vert hover:text-bleu-fonce"
        >
          Notre histoire et nos valeurs
        </Link>
      </div>
    </section>
  )
}

export function MotDuPresident() {
  const president = BUREAU[0]
  return (
    <section className="px-5 pb-20 sm:px-10 sm:pb-[110px]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-stretch overflow-hidden rounded-[28px] bg-brume">
        <div className="relative flex min-w-0 flex-[1_1_100%] items-end justify-center px-6 pt-10 lg:flex-[0_1_400px] lg:pl-12 lg:pr-0 lg:pt-12">
          <span aria-hidden="true" className="absolute left-6 top-6 size-[300px] rounded-full bg-bleu-pale" />
          <div className="relative h-[440px] w-full max-w-[330px] overflow-hidden rounded-t-full">
            <Photo
              src={PHOTOS.president}
              alt="Le président de l’AJEMIUA"
              sizes="330px"
              className="object-[50%_20%]"
            />
          </div>
          <div className="absolute bottom-9 right-4 flex flex-col gap-0.5 rounded-2xl bg-white px-[18px] py-3.5 shadow-[0_16px_40px_rgba(11,74,49,.14)] lg:right-2">
            <span className="text-[15px] font-bold">{president.nom}</span>
            <span className="text-[13px] text-gris">Président de l’AJEMIUA · {MANDAT}</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-[1_1_min(100%,480px)] flex-col gap-[22px] px-6 pb-10 pt-12 sm:p-16 sm:pb-14">
          <Surtitre>Le mot du président</Surtitre>
          <span
            aria-hidden="true"
            className="mt-1 block h-12 overflow-hidden font-serif text-[100px] leading-[100px] text-bleu"
          >
            “
          </span>
          <p className="font-serif text-[clamp(24px,2.3vw,31px)] leading-[1.35]">
            Chers frères et sœurs, l’AJEMIUA est d’abord une famille. Ici, chacun trouve un cadre pour prier, apprendre
            et réussir ses études sans perdre de vue l’essentiel.
          </p>
          <p className="text-base leading-[1.7] text-gris">
            Cette année, nous voulons aller plus loin : plus de cours, plus d’actions de solidarité et un accompagnement
            de chaque nouvel étudiant dès son arrivée à l’IUA. Notre porte vous est ouverte, venez tels que vous êtes.
          </p>
          <div className="flex flex-wrap items-center gap-[18px] border-t border-bordure pt-[18px]">
            <span dir="rtl" lang="ar" className="font-arabic text-[26px] text-vert">
              بارك الله فيكم
            </span>
            <span className="text-sm text-gris">Qu’Allah vous bénisse.</span>
            <Link
              href="/about#bureau"
              className="border-b-2 border-bleu pb-1 text-[15px] font-bold text-vert hover:text-bleu-fonce sm:ml-auto"
            >
              Découvrir le bureau
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
