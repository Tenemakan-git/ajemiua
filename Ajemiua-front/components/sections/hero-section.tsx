"use client"

import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Users, BookOpen, Heart } from "lucide-react"
import { motion } from "framer-motion"
import { FadeIn } from "@/components/animations/fade-in"
import { ScaleIn } from "@/components/animations/scale-in"

export function HeroSection() {
  return (
    <section className="relative bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent text-ajemiua-primary-foreground overflow-hidden">
      <div className="absolute inset-0 bg-black/10"></div>
      
      {/* Animated background elements */}
      <motion.div
        className="absolute top-20 left-10 w-72 h-72 bg-ajemiua-secondary/20 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      <motion.div
        className="absolute bottom-20 right-10 w-96 h-96 bg-ajemiua-primary/20 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <FadeIn delay={0.2}>
            <div className="space-y-4">
                <motion.h1
                  className="text-3xl sm:text-4xl lg:text-6xl font-bold leading-tight text-balance"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                >
                Bienvenue à l'
                  <motion.span
                    className="text-ajemiua-secondary inline-block"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.6, type: "spring" }}
                  >
                    AJEMIUA
                  </motion.span>
                </motion.h1>
                <FadeIn delay={0.4}>
              <p className="text-base sm:text-xl lg:text-2xl opacity-90 text-pretty">
                Association des Jeunes Étudiants Musulmans de l'Institut Universitaire d'Abidjan
              </p>
                </FadeIn>
            </div>
            </FadeIn>

            <FadeIn delay={0.5}>
            <p className="text-base sm:text-lg opacity-80 leading-relaxed text-pretty">
              Nous œuvrons pour promouvoir l'entraide, l'apprentissage et les activités islamiques et estudiantines au
              sein de notre communauté universitaire.
            </p>
            </FadeIn>

            <FadeIn delay={0.6}>
            <div className="flex flex-col sm:flex-row gap-4">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button asChild size="lg" className="bg-white text-ajemiua-primary hover:bg-white/90 w-full sm:w-auto">
                <Link href="/about">
                  Découvrir l'association
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-white text-white hover:bg-white hover:text-ajemiua-primary bg-transparent w-full sm:w-auto"
              >
                <Link href="/evenements">Nos événements</Link>
              </Button>
                </motion.div>
              </div>
            </FadeIn>

            <FadeIn delay={0.7}>
              <motion.div
                className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-8 pt-4"
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: { opacity: 0 },
                  visible: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.1,
                    },
                  },
                }}
              >
                {[
                  { icon: Users, text: "3000+ Membres Actifs" },
                  { icon: BookOpen, text: "Formations" },
                  { icon: Heart, text: "Entraide" },
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    className="flex items-center space-x-2"
                    variants={{
                      hidden: { opacity: 0, x: -20 },
                      visible: { opacity: 1, x: 0 },
                    }}
                    whileHover={{ scale: 1.1 }}
                  >
                    <item.icon className="h-5 w-5 sm:h-6 sm:w-6 text-ajemiua-secondary" />
                    <span className="text-sm opacity-80">{item.text}</span>
                  </motion.div>
                ))}
              </motion.div>
            </FadeIn>
          </div>

          <ScaleIn delay={0.4}>
          <div className="relative">
              <motion.div
                className="relative rounded-full overflow-hidden shadow-2xl"
                whileHover={{ scale: 1.05, rotate: 2 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
              <Image
                  src="/images/AJEMIUA-logo.jpeg"
                alt="Logo AJEMIUA"
                width={600}
                height={600}
                className="w-full h-auto"
                priority
              />
              </motion.div>
              <motion.div
                className="absolute -bottom-10 right-6 sm:right-28 sm:-bottom-16.5 md:right-56 md:-bottom-14 bg-ajemiua-primary rounded-2xl md:p-1 shadow-xl"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8, type: "spring", stiffness: 200 }}
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
              <Image
                src="/images/iua-logo-bg.png"
                alt="Logo IUA"
                width={120}
                height={120}
                className="w-20 h-20 sm:w-24 sm:h-24"
              />
              </motion.div>
            </div>
          </ScaleIn>
        </div>
      </div>
    </section>
  )
}
