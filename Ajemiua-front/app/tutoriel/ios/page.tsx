import Image from "next/image"
import Link from "next/link"

import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { Button } from "@/components/ui/button"

const steps = [
  {
    title: "Étape 1",
    src: "/images/tuto/etape1.jpeg",
    alt: "Tutoriel iOS - étape 1",
  },
  {
    title: "Étape 2",
    src: "/images/tuto/etape2.jpeg",
    alt: "Tutoriel iOS - étape 2",
  },
  {
    title: "Étape 3",
    src: "/images/tuto/etape3.jpeg",
    alt: "Tutoriel iOS - étape 3",
  },
  {
    title: "Étape 4",
    src: "/images/tuto/etape4.jpeg",
    alt: "Tutoriel iOS - étape 4",
  },
  {
    title: "Étape 5",
    src: "/images/tuto/etape5.jpeg",
    alt: "Tutoriel iOS - étape 5",
  },
  {
    title: "Étape 6",
    src: "/images/tuto/etape6.jpeg",
    alt: "Tutoriel iOS - étape 6",
  },
] as const

export default function IOSTutorialPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 py-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold">Tutoriel iOS</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {"Ajoute AJEMIUA à l’écran d’accueil via Safari : Partager → Sur l’écran d’accueil."}
              </p>
            </div>

            <Button asChild variant="outline">
              <Link href="/">Retour</Link>
            </Button>
          </div>

          <div className="mt-6 space-y-6">
            {steps.map((step) => (
              <section key={step.src} className="rounded-2xl border bg-background p-3 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base font-semibold">{step.title}</h2>
                </div>

                <div className="mt-3 overflow-hidden rounded-xl border bg-muted">
                  <Image
                    src={step.src}
                    alt={step.alt}
                    width={1170}
                    height={2532}
                    className="h-auto w-full"
                    priority={step.src.endsWith("etape1.jpeg")}
                  />
                </div>
              </section>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border bg-background p-4">
            <p className="text-sm text-muted-foreground">
              {"Astuce : si ‘Sur l’écran d’accueil’ n’apparaît pas, vérifie que tu es bien dans Safari (pas un navigateur intégré) et recharge la page."}
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
