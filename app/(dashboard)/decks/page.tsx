import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Layers, Trophy } from "lucide-react";
import { getDeckComposition, normalizeDeckCards } from "@/lib/deck-schema";
import { ViewTransition } from "react";

export default async function DecksPage() {
  const session = await auth();
  
  if (!session?.user?.id) {
    return null;
  }

  const decks = await prisma.deck.findMany({
    where: { userId: session.user.id },
    include: {
      tournament: {
        select: { name: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const describeCards = (cards: unknown) => {
    const { mainCount, level2Count } = getDeckComposition(
      normalizeDeckCards(cards),
    );
    const parts = [`${mainCount} cartas`];
    if (level2Count > 0) parts.push(`${level2Count} nivel 2`);
    return parts.join(" + ");
  };

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl text-white">MIS MAZOS</h1>
            <p className="font-sans text-zinc-400 mt-1">
              {decks.length} mazo{decks.length !== 1 ? "s" : ""} creado{decks.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Link href="/decks/new" className="btn">
            + NUEVO MAZO
          </Link>
        </div>

        {decks.length === 0 ? (
          <div className="card text-center py-16">
            <Layers className="w-16 h-16 mb-4 text-cyan-400" />
            <h2 className="text-xl text-white mb-2">SIN MAZOS AÚN</h2>
            <p className="font-sans text-zinc-400 mb-6 max-w-md mx-auto">
              Crea tu primer mazo para los torneos. Busca cartas, ajusta cantidades y exporta para compartir.
            </p>
            <Link href="/decks/new" className="btn inline-flex">
              CREAR PRIMER MAZO
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {decks.map((deck) => (
              <Link
                key={deck.id}
                href={`/decks/${deck.id}`}
                className="deck-card group"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg text-white truncate">
                      {deck.name}
                    </h3>
                    <p className="font-sans text-xs text-zinc-400 mt-1">
                      {describeCards(deck.cards)}
                    </p>
                  </div>
                  {deck.tournament && (
                    <span className="text-xs text-cyan-400 bg-zinc-900 px-2 py-1 border border-cyan-400/40 whitespace-nowrap inline-flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 shrink-0" />
                      {deck.tournament.name}
                    </span>
                  )}
                </div>
                {deck.description && (
                  <p className="font-sans text-sm text-zinc-100/80 line-clamp-2 mb-4">
                    {deck.description}
                  </p>
                )}
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="font-sans text-xs text-zinc-400">
                    Actualizado:{" "}
                    {format(new Date(deck.updatedAt), "dd MMM yyyy", { locale: es })}
                  </span>
                  <span className="text-xs text-cyan-400 group-hover:text-cyan-300 transition-colors">
                    VER DETALLES →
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