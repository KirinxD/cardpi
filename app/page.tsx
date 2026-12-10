"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  Layers,
  Trophy,
  BarChart3,
  PenLine,
  UserPlus,
  Heart,
  Wrench,
} from "lucide-react";
import { isAdmin } from "@/lib/roles";
import { ViewTransition } from "react";

export default function Home() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="text-cyan-400 text-lg animate-pulse">
          CARGANDO...
        </div>
        <div className="mt-4 w-32 h-4 border border-cyan-400/40 relative overflow-hidden">
          <div className="bg-cyan-400 h-full w-1/3 animate-ping" />
        </div>
      </div>
    );
  }

  return (
    <ViewTransition>
      <div className="flex flex-col flex-1 min-h-screen">
        <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between bg-zinc-900/90 backdrop-blur-sm sticky top-0 z-50">
          <Link
            href="/"
            className="font-display text-xl text-white hover:text-cyan-300 transition-colors select-none"
          >
            DTP-LOSPI
          </Link>
          <nav className="flex items-center gap-4">
            {session ? (
              <>
                {isAdmin(session) && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-1 px-4 py-2 text-xs text-cyan-400 hover:text-white hover:bg-white/5 transition-all rounded-lg border border-cyan-400/40 hover:border-white/10"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>PANEL</span>
                  </Link>
                )}
                <span className="font-sans text-xs text-zinc-400 px-3 py-1 border border-white/10">
                  {session.user?.name}
                </span>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="btn-secondary text-xs"
                >
                  SALIR
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/auth/signin" className="btn text-xs">
                  ENTRAR
                </Link>
                <Link
                  href="/auth/signup"
                  className="btn-secondary text-xs"
                >
                  REGISTRO
                </Link>
              </div>
            )}
          </nav>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
          <div className="max-w-4xl w-full space-y-8">
            <section className="text-center space-y-6 stagger">
              <h1 className="text-4xl md:text-6xl text-white tracking-wider drop-shadow-[0_0_30px_rgba(34,211,238,0.2)]">
                DTP-LOSPI
              </h1>
              <p className="font-sans text-lg text-zinc-100 max-w-2xl mx-auto leading-relaxed">
                Rastrea tus torneos, comparte mazos, compite con amigos y domina
                la clasificación anual.
                <br />
                Estilo retro pixelado para verdaderos DigiDestined.
              </p>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger">
              <Link
                href={session ? "/decks/new" : "/auth/signup"}
                className="card group hover:border-cyan-400/40 hover:-translate-y-1 transition-all duration-200"
              >
                <Layers className="w-16 h-16 mb-4 text-cyan-400" />
                <h3 className="text-lg text-white mb-2">
                  CONSTRUCTOR DE MAZOS
                </h3>
                <p className="font-sans text-zinc-400 text-sm leading-relaxed">
                  Crea y comparte tus mazos. Busca cartas de la API oficial.
                  Exporta en JSON para compartir.
                </p>
              </Link>

              <Link
                href={session ? "/tournaments/new" : "/auth/signup"}
                className="card group hover:border-cyan-400/40 hover:-translate-y-1 transition-all duration-200"
              >
                <Trophy className="w-16 h-16 mb-4 text-cyan-400" />
                <h3 className="text-lg text-white mb-2">
                  TORNEOS MENSUALES
                </h3>
                <p className="font-sans text-zinc-400 text-sm leading-relaxed">
                  Registra torneos, añade resultados, vincula mazos usados. Top
                  automático por evento.
                </p>
              </Link>

              <Link
                href="/standings"
                className="card group hover:border-cyan-400/40 hover:-translate-y-1 transition-all duration-200"
              >
                <BarChart3 className="w-16 h-16 mb-4 text-cyan-400" />
                <h3 className="text-lg text-white mb-2">
                  CLASIFICACIÓN ANUAL
                </h3>
                <p className="font-sans text-zinc-400 text-sm leading-relaxed">
                  Puntos por posición: 1º=10, 2º=7, 3º=5, 4º=3, participación=1.
                  Tabla por temporada.
                </p>
              </Link>
            </div>

            <section className="card stagger">
              <h3 className="text-xl text-white mb-6 text-center flex items-center justify-center gap-3">
                <PenLine className="w-6 h-6" />
                ZONA LIBRE - BLOG
              </h3>
              <p className="font-sans text-zinc-100 text-center mb-6 leading-relaxed">
                Escribe sobre nuevas expansiones, haz predicciones, comparte
                estrategias o lo que quieras. Markdown completo con estilo
                pixelado.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link
                  href={session ? "/posts/new" : "/auth/signup"}
                  className="btn"
                >
                  NUEVO POST
                </Link>
                <Link href="/posts" className="btn-secondary">
                  LEER POSTS
                </Link>
              </div>
            </section>

            {!session && (
              <section className="card text-center stagger">
                <h3 className="text-xl text-white mb-4 flex items-center justify-center gap-3">
                  <UserPlus className="w-6 h-6" />
                  ÚNETE AL GRUPO
                </h3>
                <p className="font-sans text-zinc-100 mb-6 leading-relaxed">
                  Regístrate para crear mazos, registrar torneos y escribir en el
                  blog. Cada amigo tiene su cuenta, todo vinculado a su perfil.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <Link
                    href="/auth/signup"
                    className="btn-secondary text-base px-8 py-4"
                  >
                    CREAR CUENTA
                  </Link>
                  <Link
                    href="/auth/signin"
                    className="btn text-base px-8 py-4"
                  >
                    YA TENGO CUENTA
                  </Link>
                </div>
              </section>
            )}

            <footer className="text-center py-8">
              <p className="text-xs text-zinc-400">
                HECHO CON{" "}
                <Heart className="inline-block w-4 h-4 mx-1 text-cyan-400 align-[-2px]" />{" "}
                PARA LOS PIBES | NEXT.JS + PRISMA + NEON
              </p>
              <p className="font-sans text-xs text-zinc-400 mt-2">
                API DE CARTAS: DIGIMONCARD.IO | PWA INSTALABLE EN MÓVIL
              </p>
            </footer>
          </div>
        </main>
      </div>
    </ViewTransition>
  );
}
