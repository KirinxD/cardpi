import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { Users, Layers, Trophy, PenLine } from "lucide-react";
import { ViewTransition } from "react";

export default async function AdminHomePage() {
  await requireAdmin();

  const [users, tournaments, decks, posts] = await Promise.all([
    prisma.user.count(),
    prisma.tournament.count(),
    prisma.deck.count(),
    prisma.post.count(),
  ]);

  const sections = [
    {
      href: "/admin/users",
      label: "USUARIOS",
      icon: Users,
      count: users,
      description: "Gestionar cuentas y roles (USER/ADMIN)",
    },
    {
      href: "/admin/decks",
      label: "MAZOS",
      icon: Layers,
      count: decks,
      description: "Ver, editar o borrar cualquier mazo",
    },
    {
      href: "/tournaments",
      label: "TORNEOS",
      icon: Trophy,
      count: tournaments,
      description: "Crear torneos y gestionar rondas y resultados",
    },
    {
      href: "/posts",
      label: "BLOG",
      icon: PenLine,
      count: posts,
      description: "Entradas del blog",
    },
  ];

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl text-white">PANEL DE ADMINISTRACIÓN</h1>
          <p className="font-sans text-zinc-400 mt-1">
            Solo administradores: torneos, usuarios y mazos de todos los jugadores
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {sections.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="card flex items-center gap-4 p-5 hover:border-cyan-400/40 transition-colors"
            >
              <section.icon className="w-8 h-8 text-zinc-100 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-lg text-white">{section.label}</h2>
                  <span className="text-2xl font-semibold text-cyan-400">{section.count}</span>
                </div>
                <p className="font-sans text-xs text-zinc-400 mt-1">
                  {section.description}
                </p>
              </div>
            </Link>
          ))}
        </div>

        <div className="card">
          <h2 className="text-lg text-white mb-4">ACCIONES RÁPIDAS</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/tournaments/new" className="btn">
              + NUEVO TORNEO
            </Link>
            <Link href="/decks/new" className="btn-secondary">
              + NUEVO MAZO (PARA UN USUARIO)
            </Link>
            <Link href="/admin/users" className="btn-secondary">
              + GESTIONAR ROLES
            </Link>
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}
