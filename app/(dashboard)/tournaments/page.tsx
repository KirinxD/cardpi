import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Trophy, Calendar, Tag } from "lucide-react";
import { ViewTransition } from "react";

export default async function TournamentsPage() {
  const session = await auth();
  const admin = isAdmin(session);

  const tournaments = await prisma.tournament.findMany({
    include: {
      _count: { select: { results: true, decks: true } },
    },
    orderBy: { date: "desc" },
  });

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl text-white">TORNEOS</h1>
            <p className="font-sans text-zinc-400 mt-1">
              {tournaments.length} torneo{tournaments.length !== 1 ? "s" : ""} registrado{tournaments.length !== 1 ? "s" : ""}
            </p>
          </div>
          {admin && (
            <Link href="/tournaments/new" className="btn-secondary">
              + NUEVO TORNEO
            </Link>
          )}
        </div>

        {tournaments.length === 0 ? (
          <div className="card text-center py-16">
            <Trophy className="w-16 h-16 mb-4 text-cyan-400" />
            <h2 className="text-xl text-white mb-2">SIN TORNEOS AÚN</h2>
            <p className="font-sans text-zinc-400 mb-6 max-w-md mx-auto">
              {admin
                ? "Crea el primer torneo para empezar a registrar resultados y mazos ganadores."
                : "Cuando se juegue un torneo aparecerá aquí con sus resultados y mazos."}
            </p>
            {admin && (
              <Link href="/tournaments/new" className="btn-secondary inline-flex">
                CREAR PRIMER TORNEO
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {tournaments.map((tournament) => (
              <Link
                key={tournament.id}
                href={`/tournaments/${tournament.id}`}
                className="tournament-row group hover:border-cyan-400/40 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg text-white truncate">
                    {tournament.name}
                  </h3>
                  <div className="flex flex-wrap gap-4 mt-2 text-sm font-sans text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 shrink-0" />
                      {format(new Date(tournament.date), "dd 'de' MMMM 'de' yyyy", { locale: es })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="w-4 h-4 shrink-0" />
                      {tournament.season}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-right">
                  <div className="text-center">
                    <p className="text-2xl font-semibold text-cyan-400">{tournament._count.results}</p>
                    <p className="font-sans text-xs text-zinc-400">PARTICIPANTES</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-semibold text-cyan-400">{tournament._count.decks}</p>
                    <p className="font-sans text-xs text-zinc-400">MAZOS</p>
                  </div>
                  <span className="text-sm text-cyan-400 group-hover:text-white transition-colors">
                    VER →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </ViewTransition>
  );
}