"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, Calendar, BookOpen, GraduationCap, MapPin, MessageCircle, ArrowRight } from "lucide-react"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, staggerItem } from "@/components/animations/stagger-children"
import { HoverLift } from "@/components/animations/hover-lift"
import { motion } from "framer-motion"

const quickLinks = [
  {
    icon: Users,
    title: "À propos de nous",
    description: "Découvrez notre histoire, mission et valeurs islamiques",
    href: "/about",
    color: "bg-ajemiua-primary",
  },
  {
    icon: Calendar,
    title: "Nos activités",
    description: "Conférences, cours et temps forts de l'association",
    href: "/evenements",
    color: "bg-ajemiua-secondary",
  },
  {
    icon: BookOpen,
    title: "Ressources islamiques",
    description: "Articles, rappels et supports de cours",
    href: "/resources",
    color: "bg-ajemiua-accent",
  },
  {
    icon: GraduationCap,
    title: "Vie étudiante",
    description: "Soutien scolaire et activités académiques",
    href: "/student-life",
    color: "bg-ajemiua-primary",
  },
  {
    icon: MapPin,
    title: "Espaces de prière",
    description: "Mosquées et lieux de prière sur les campus",
    href: "/prayer-spaces",
    color: "bg-ajemiua-secondary",
  },
  {
    icon: MessageCircle,
    title: "Nous contacter",
    description: "Rejoignez-nous ou posez vos questions",
    href: "/contact",
    color: "bg-ajemiua-accent",
  },
]

export function QuickLinksSection() {
  return (
    <section className="py-12 sm:py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn>
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Explorez nos services</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
            Découvrez tout ce que l'AJEMIUA a à offrir pour enrichir votre parcours étudiant et spirituel.
          </p>
        </div>
        </FadeIn>

        <StaggerChildren className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {quickLinks.map((link, index) => (
            <motion.div key={index} variants={staggerItem}>
              <HoverLift>
                <Card className="group hover:shadow-lg transition-all duration-300">
              <CardHeader className="pb-4">
                <div
                  className={`inline-flex items-center justify-center w-12 h-12 rounded-lg ${link.color} text-white mb-4`}
                >
                  <link.icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-xl font-semibold text-gray-900 group-hover:text-ajemiua-primary transition-colors">
                  {link.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-gray-600 mb-4 leading-relaxed">{link.description}</p>
                <Button
                  asChild
                  variant="ghost"
                  className="p-0 h-auto font-medium text-ajemiua-primary hover:text-ajemiua-accent group"
                >
                  <Link href={link.href}>
                    En savoir plus
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
            </HoverLift>
          </motion.div>
          ))}
      </StaggerChildren>
      </div>
    </section>
  )
}
