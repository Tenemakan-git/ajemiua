import { LienBouton, Photo, Titre } from "@/components/site/elements"
import { PHOTOS } from "@/lib/site"

/** Bandeau « rejoignez-nous », juste au-dessus du pied de page. S'élargit jusqu'à 1600 px. */
export function Rejoindre() {
  return (
    <section className="px-[clamp(20px,4vw,80px)] py-20 sm:py-[100px]">
      <div className="relative mx-auto flex w-full max-w-[1600px] flex-wrap items-stretch overflow-hidden rounded-[32px] bg-vert text-white">
        <Photo src={PHOTOS.cours} sizes="100vw" className="scale-[1.02] blur-[3px]" />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,74,49,.92)_0%,rgba(11,74,49,.82)_55%,rgba(11,74,49,.6)_100%)]"
        />
        <div className="relative flex min-w-0 flex-[1.3_1_min(100%,460px)] flex-col justify-center gap-[22px] p-[clamp(32px,4vw,80px)]">
          <p dir="rtl" lang="ar" className="self-start font-arabic text-[clamp(24px,2.4vw,30px)] leading-normal text-bleu-clair">
            الْمُؤْمِنُ لِلْمُؤْمِنِ كَالْبُنْيَانِ يَشُدُّ بَعْضُهُ بَعْضًا
          </p>
          <p className="font-serif text-[17px] italic text-menthe">
            « Le croyant est pour le croyant comme une construction dont les parties se soutiennent mutuellement. » ·
            Al-Bukhari et Muslim
          </p>
          <Titre>Étudiant à l’IUA ? Rejoignez la communauté.</Titre>
          <div className="flex flex-wrap gap-3">
            <LienBouton href="/contact" variante="blanc">
              Nous contacter
            </LienBouton>
            <LienBouton href="/prayer-spaces" variante="contourClair">
              Trouver un espace de prière
            </LienBouton>
          </div>
        </div>
        <div className="relative flex min-h-[380px] min-w-0 flex-[1_1_min(100%,340px)] items-end justify-center px-8 pt-4 sm:px-10 sm:pt-10">
          <div className="relative h-[clamp(380px,30vw,520px)] w-full max-w-[440px] overflow-hidden rounded-t-full">
            <Photo src={PHOTOS.soeursSourires} alt="Trois membres souriantes" sizes="440px" />
          </div>
        </div>
      </div>
    </section>
  )
}
