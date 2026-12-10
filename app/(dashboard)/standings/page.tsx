import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { ViewTransition } from "react";

export default async function StandingsIndexPage() {
  const seasons = await prisma.tournament.findMany({
    select: { season: true },
    distinct: ["season"],
    orderBy: { season: "desc" },
  });

  // Get stats for each season
  const seasonsWithStats = await Promise.all(
    seasons.map(async (s) => {
      const tournaments = await prisma.tournament.findMany({
        where: { season: s.season },
        include: {
          results: {
            select: { userId: true, placement: true },
          },
        },
      });

      const totalTournaments = tournaments.length;
      const totalPlayers = new Set(tournaments.flatMap((t) => t.results.map((r) => r.userId))).size;

      return { season: s.season, totalTournaments, totalPlayers };
    })
  );

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl text-white">CLASIFICACIÓN ANUAL</h1>
          <p className="font-sans text-zinc-400 mt-1">
            Selecciona una temporada para ver la tabla de posiciones
          </p>
        </div>

        {seasonsWithStats.length === 0 ? (
          <div className="card text-center py-16">
            <BarChart3 className="w-16 h-16 mb-4 text-cyan-400" />
            <h2 className="text-xl text-white mb-2">SIN TEMPORADAS</h2>
            <p className="font-sans text-zinc-400 mb-6 max-w-md mx-auto">
              Crea torneos y asigna una temporada para que aparezca la clasificación anual.
            </p>
            <Link href="/tournaments/new" className="btn inline-flex">
              CREAR TORNEO
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {seasonsWithStats.map((season) => (
              <Link
                key={season.season}
                href={`/standings/${encodeURIComponent(season.season)}`}
                className="card hover:border-cyan-400/40 transition-all duration-200"
              >
                <div className="text-center mb-4">
                  <span className="text-4xl font-semibold text-cyan-400">{season.season}</span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="card p-3">
                    <p className="text-2xl font-semibold text-cyan-400">{season.totalTournaments}</p>
                    <p className="font-sans text-xs text-zinc-400">TORNEOS</p>
                  </div>
                  <div className="card p-3">
                    <p className="text-2xl font-semibold text-cyan-400">{season.totalPlayers}</p>
                    <p className="font-sans text-xs text-zinc-400">JUGADORES</p>
                  </div>
                  <div className="card p-3">
                    <p className="text-2xl font-semibold text-cyan-400">VER</p>
                    <p className="font-sans text-xs text-zinc-400">CLASIFICACIÓN</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="card">
          <h2 className="text-lg text-white mb-4">SISTEMA DE PUNTUACIÓN</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {[
              { pos: "1º", pts: 10, color: "text-cyan-400" },
              { pos: "2º", pts: 7, color: "text-cyan-400" },
              { pos: "3º", pts: 5, color: "text-cyan-300" },
              { pos: "4º", pts: 3, color: "text-cyan-400" },
            ].map((p) => (
              <div key={p.pos} className="card p-4">
                <p className={`text-2xl font-semibold ${p.color}`}>{p.pos}</p>
                <p className="font-sans text-zinc-100">{p.pts} pts</p>
              </div>
            ))}
            <div className="md:col-span-4 card p-4">
              <p className="text-xl text-cyan-400">5º en adelante (Participación)</p>
              <p className="font-sans text-zinc-100">1 pt</p>
            </div>
          </div>
          <p className="font-sans text-xs text-zinc-400 mt-4 text-center">
            Desempate: Puntos totales → Victorias → Top 3 → Nombre alfabético
          </p>
        </div>
      </div>
    </ViewTransition>
  );
}