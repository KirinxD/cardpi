import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import DeleteTournamentButton from "@/components/delete-tournament-button";
import { Trophy, Calendar, Tag } from "lucide-react";
import { ViewTransition } from "react";

const POINTS = [10, 7, 5, 3, 1, 1, 1, 1];

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;

  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: {
      results: {
        include: {
          user: { select: { name: true, id: true } },
          deck: { select: { id: true, name: true, cards: true } },
        },
        orderBy: { placement: "asc" },
      },
      decks: {
        include: {
          user: { select: { name: true } },
        },
      },
    },
  });

  if (!tournament) {
    notFound();
  }

  const canManage = isAdmin(session);

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              href="/tournaments"
              className="text-xs text-zinc-400 hover:text-white transition-colors mb-2 inline-block"
            >
              ← VOLVER A TORNEOS
            </Link>
            <h1 className="text-3xl text-white">{tournament.name}</h1>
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
          <div className="flex flex-wrap gap-3">
            <Link href={`/tournaments/${tournament.id}/bracket`} className="btn flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              BRACKET / ELIMINATORIAS
            </Link>
            {canManage && (
              <>
                <Link href={`/tournaments/${tournament.id}/results`} className="btn-secondary">
                  GESTIONAR RESULTADOS
                </Link>
                <Link href={`/tournaments/new`} className="btn-secondary">
                  NUEVO TORNEO
                </Link>
                <DeleteTournamentButton
                  tournamentId={tournament.id}
                  tournamentName={tournament.name}
                />
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="card">
            <h2 className="text-lg text-white mb-4">RESULTADOS / CLASIFICACIÓN</h2>
            {tournament.results.length === 0 ? (
              <p className="font-sans text-zinc-400 text-center py-8">
                Sin resultados todavía. Se generan automáticamente al finalizar la
                última ronda en el{" "}
                <Link href={`/tournaments/${tournament.id}/bracket`} className="text-cyan-400 underline">
                  BRACKET
                </Link>
                .
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="standings-table">
                  <thead>
                    <tr>
                      <th className="w-12">POS</th>
                      <th>JUGADOR</th>
                      <th className="w-24">PUNTOS</th>
                      <th className="w-32">MAZO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tournament.results.map((result) => (
                      <tr key={result.id}>
                        <td className="text-cyan-400 text-center">
                          {result.placement}º
                        </td>
                        <td className="font-sans text-zinc-100">
                          {result.user.name}
                        </td>
                        <td className="text-cyan-400 text-center">
                          +{POINTS[result.placement - 1] || 1}
                        </td>
                        <td>
                          {result.deck ? (
                            <Link
                              href={`/decks/${result.deck.id}`}
                              className="text-xs text-cyan-400 hover:text-cyan-300 underline truncate block"
                            >
                              {result.deck.name}
                            </Link>
                          ) : (
                            <span className="font-sans text-xs text-zinc-400">Sin mazo</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="text-lg text-white mb-4">MAZOS JUGADOS</h2>
            {tournament.decks.length === 0 ? (
              <p className="font-sans text-zinc-400 text-center py-8">
                No hay mazos vinculados a este torneo
              </p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {tournament.decks.map((deck) => (
                  <Link
                    key={deck.id}
                    href={`/decks/${deck.id}`}
                    className="deck-card flex items-center gap-3 p-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-cyan-400 truncate">{deck.name}</p>
                      <p className="font-sans text-xs text-zinc-400">
                        Pilotado por {deck.user.name}
                      </p>
                    </div>
                    <span className="text-xs text-cyan-400">VER</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="card">
          <h2 className="text-lg text-white mb-4">SISTEMA DE PUNTOS</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {POINTS.map((points, i) => (
              <div key={i} className="card p-4">
                <p className="text-2xl font-semibold text-cyan-400">{i + 1}º</p>
                <p className="font-sans text-zinc-100">{points} pts</p>
              </div>
            ))}
            <div className="card p-4 md:col-span-4">
              <p className="text-xl text-cyan-400">Participación</p>
              <p className="font-sans text-zinc-100">1 pt (posición 5+)</p>
            </div>
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}