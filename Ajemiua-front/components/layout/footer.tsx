import Link from "next/link"
import Image from "next/image"
import { Facebook, MessageCircle, Mail, MapPin, Phone } from "lucide-react"

export function Footer() {
  return (
    <footer className="bg-ajemiua-primary text-ajemiua-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Logo et description */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Image
                src="images/AJEMIUA-logo.jpeg"
                alt="Logo AJEMIUA"
                width={40}
                height={40}
                className="rounded-full"
              />
              <div>
                <h3 className="text-lg font-bold">AJEMIUA</h3>
                <p className="text-sm opacity-90">Association des Jeunes Étudiants Musulmans</p>
              </div>
            </div>
            <p className="text-sm opacity-80 leading-relaxed">
              Promouvoir l'entraide, l'apprentissage et les activités islamiques et estudiantines au sein de l'IUA.
            </p>
          </div>

          {/* Navigation rapide */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Navigation</h4>
            <ul className="space-y-2">
              <li>
                <Link href="/galerie" className="text-sm opacity-80 hover:opacity-100 transition-opacity">
                  Galerie
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-sm opacity-80 hover:opacity-100 transition-opacity">
                  À propos
                </Link>
              </li>
              <li>
                <Link href="/evenements" className="text-sm opacity-80 hover:opacity-100 transition-opacity">
                  Événements
                </Link>
              </li>
              {/* <li>
                <Link href="/resources" className="text-sm opacity-80 hover:opacity-100 transition-opacity">
                  Ressources islamiques
                </Link>
              </li>
              <li>
                <Link href="/student-life" className="text-sm opacity-80 hover:opacity-100 transition-opacity">
                  Vie étudiante
                </Link>
              </li> */}
              <li>
                <Link href="/prayer-spaces" className="text-sm opacity-80 hover:opacity-100 transition-opacity">
                  Espaces de prière
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 opacity-80" />
                <span className="text-sm opacity-80">Institut Universitaire d'Abidjan</span>
              </li>
              <li className="flex items-center space-x-2">
                <Mail className="h-4 w-4 opacity-80" />
                <span className="text-sm opacity-80">ajemiua@gmail.com</span>
              </li>
              <li className="flex items-center space-x-2">
                <Phone className="h-4 w-4 opacity-80" />
                <span className="text-sm opacity-80">+225 | 0708549286 / 0759946873</span>
              </li>
            </ul>
          </div>

          {/* Réseaux sociaux */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Suivez-nous</h4>
            <div className="flex space-x-4">
              <a href="https://www.facebook.com/ajemiua.jamat.5" className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
                <MessageCircle className="h-5 w-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/20 mt-8 pt-8 text-center">
          <p className="text-sm opacity-80">
            © 2025 AJEMIUA - Association des Jeunes Étudiants Musulmans de l'IUA. Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  )
}
