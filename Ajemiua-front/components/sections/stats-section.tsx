"use client"

import { useState, useEffect, useRef } from "react"
import { Users, Calendar, BookOpen, Heart } from "lucide-react"
import { motion, useInView } from "framer-motion"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, staggerItem } from "@/components/animations/stagger-children"

const stats = [
  {
    icon: Users,
    value: 3000,
    suffix: "+",
    label: "Membres actifs",
    description: "Étudiants engagés dans nos activités",
  },
  {
    icon: Calendar,
    value: 50,
    suffix: "+",
    label: "Événements par an",
    description: "Conférences, cours et activités sociales",
  },
  {
    icon: BookOpen,
    value: 100,
    suffix: "+",
    label: "Ressources disponibles",
    description: "Articles, PDF et supports de cours",
  },
  {
    icon: Heart,
    value: 15,
    suffix: "+",
    label: "Projets sociaux",
    description: "Initiatives d'entraide et de solidarité",
  },
]

function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })
  
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      animate={isInView ? { opacity: 1 } : { opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.span
        className="text-3xl sm:text-4xl font-bold mb-2 inline-block"
        initial={{ scale: 0 }}
        animate={isInView ? { scale: 1 } : { scale: 0 }}
        transition={{ 
          type: "spring", 
          stiffness: 100, 
          delay: 0.2 
        }}
      >
        {isInView && (
          <CountUp value={value} suffix={suffix} />
        )}
      </motion.span>
    </motion.div>
  )
}

function CountUp({ value, suffix }: { value: number; suffix: string }) {
  const [count, setCount] = useState(0)
  
  useEffect(() => {
    const duration = 2000
    const steps = 60
    const increment = value / steps
    const stepDuration = duration / steps
    
    let current = 0
    const timer = setInterval(() => {
      current += increment
      if (current >= value) {
        setCount(value)
        clearInterval(timer)
      } else {
        setCount(Math.floor(current))
      }
    }, stepDuration)
    
    return () => clearInterval(timer)
  }, [value])
  
  return <>{count}{suffix}</>
}

export function StatsSection() {
  return (
    <section className="py-12 sm:py-16 bg-ajemiua-primary text-ajemiua-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn>
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4">Notre Impact</h2>
          <p className="text-base sm:text-lg opacity-90 max-w-2xl mx-auto">
            Découvrez les chiffres qui témoignent de notre engagement et de notre croissance au sein de la communauté
            étudiante.
          </p>
        </div>
        </FadeIn>

        <StaggerChildren className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              variants={staggerItem}
              whileHover={{ scale: 1.05, y: -5 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="text-center space-y-4">
                <motion.div
                  className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 bg-white/10 rounded-full"
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.6 }}
                >
                <stat.icon className="h-8 w-8 text-ajemiua-secondary" />
                </motion.div>
              <div>
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                <div className="text-xl font-semibold mb-1">{stat.label}</div>
                <div className="text-sm opacity-80 leading-relaxed">{stat.description}</div>
              </div>
            </div>
            </motion.div>
          ))}
        </StaggerChildren>
      </div>
    </section>
  )
}
