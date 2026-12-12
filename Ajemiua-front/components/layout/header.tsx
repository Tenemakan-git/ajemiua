"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ChevronDown, Menu, User, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  variant?: "default" | "transparent";
}

export function Header({ variant = "default" }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathName: string = usePathname();
  const { user, isAuthenticated, isLoading } = useAuth();
  const navigation = [
    { name: "Accueil", href: "/" },
    { name: "Événements", href: "/evenements" },
    { name: "Galerie", href: "/galerie" },
    { name: "Ressources", href: "/resources" },
    { name: "Espaces de prière", href: "/prayer-spaces" },
    { name: "À propos", href: "/about" },
    { name: "Contact", href: "/contact" },
  ];

  const primaryNavigation = navigation.filter((item) =>
    ["Accueil", "Événements", "Espaces de prière", "Ressources", "Contact"].includes(item.name),
  );
  const secondaryNavigation = navigation.filter((item) => !primaryNavigation.includes(item));
  const isSecondaryActive = secondaryNavigation.some((item) => item.href === pathName);

  const headerStyles =
    variant === "transparent"
      ? "sticky top-0 z-50 bg-ajemiua-primary/80 backdrop-blur-md shadow-sm border-b border-white/10 transition-all duration-300"
      : "sticky top-0 z-50 bg-white/80 backdrop-blur-md shadow-sm border-b border-ajemiua-muted transition-all duration-300";

  const textStyles = variant === "transparent" ? "text-white" : "text-gray-700";
  const logoTextStyles =
    variant === "transparent"
      ? "text-white group-hover:text-white/80"
      : "text-ajemiua-primary group-hover:text-ajemiua-primary/80";
  const logoSubTextStyles =
    variant === "transparent"
      ? "text-white/80"
      : "text-ajemiua-muted-foreground";

  return (
    <header className={`${headerStyles} py-2 md:py-3.5`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3">
            <Image
              src="images/AJEMIUA-logo.jpeg"
              alt="Logo AJEMIUA"
              width={44}
              height={44}
              className="rounded-full"
            />
            <div>
              <h1 className={`text-sm md:text-base font-bold ${logoTextStyles}`}>AJEMIUA</h1>
              <p className={`text-xs max-w-[160px] truncate md:max-w-none md:whitespace-normal ${logoSubTextStyles}`}>
                Association des Jeunes Étudiants Musulmans
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {primaryNavigation.map((item, index) => (
              <Link
                key={item.name}
                href={item.href}
                className={`px-3 py-2 text-sm font-medium rounded-full transition-colors ${item.href === pathName ? "text-ajemiua-primary bg-ajemiua-muted" : "text-gray-700 hover:text-ajemiua-primary hover:bg-ajemiua-muted"}`}
              >
                {item.name}
              </Link>
            ))}

            {secondaryNavigation.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={`px-3 py-2 text-sm font-medium inline-flex items-center gap-1 rounded-full transition-colors ${isSecondaryActive ? "text-ajemiua-primary bg-ajemiua-muted" : "text-gray-700 hover:text-ajemiua-primary hover:bg-ajemiua-muted"}`}
                  >
                    Plus
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {secondaryNavigation.map((item) => (
                    <DropdownMenuItem key={item.name} asChild>
                      <Link href={item.href}>{item.name}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Auth Buttons */}
            <div
              className={`flex items-center space-x-2 ml-4 pl-4 border-l ${variant === "transparent" ? "border-white/20" : "border-ajemiua-muted"}`}
            >
              {!isLoading && (
                <Link
                  href={
                    isAuthenticated
                      ? user?.is_admin
                        ? "/dashboard"
                        : "/profil"
                      : "/authentification/login"
                  }
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`cursor-pointer rounded-full ${variant === "transparent" ? "text-white hover:bg-white/10" : ""} ${isAuthenticated ? "px-2" : "gap-2"}`}
                    aria-label={isAuthenticated ? "Compte utilisateur" : "Connexion"}
                  >
                    <User className="h-4 w-4" />
                    {!isAuthenticated && "Connexion"}
                  </Button>
                </Link>
              )}
            </div>
          </nav>

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="lg"
            className="lg:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </Button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="lg:hidden border-t border-ajemiua-muted">
            <div className="px-2 pt-3 pb-4 space-y-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`block px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${item.href === pathName ? "text-ajemiua-primary bg-ajemiua-muted" : "text-gray-700 hover:text-ajemiua-primary hover:bg-ajemiua-muted"}`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}

              {/* Mobile Auth Buttons */}
              <div
                className={`pt-4 mt-4 border-t ${variant === "transparent" ? "border-white/20" : "border-ajemiua-muted"} space-y-2`}
              >
                {!isLoading && (
                  <Link
                    href={
                      isAuthenticated
                        ? user?.is_admin
                          ? "/dashboard"
                          : "/profil"
                        : "/authentification/login"
                    }
                    className="block"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Button
                      variant="outline"
                      className={`w-full cursor-pointer ${variant === "transparent" ? "border-white text-white hover:bg-white/10" : ""} ${isAuthenticated ? "justify-center" : "justify-start gap-2"}`}
                      aria-label={isAuthenticated ? "Compte utilisateur" : "Connexion"}
                    >
                      <User className="h-4 w-4" />
                      {!isAuthenticated && "Connexion"}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
