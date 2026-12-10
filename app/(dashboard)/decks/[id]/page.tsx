import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import ExportJsonButton from "@/components/export-json-button";
import DeckGallery from "@/components/deck-gallery";
import { Trophy } from "lucide-react";
import {
  getDeckComposition,
  normalizeDeckCards,
  sortCardsByLevel,
  MAIN_DECK_SIZE,
  MAX_LEVEL2_CARDS,
} from "@/lib/deck-schema";
import { ViewTransition } from "react";

export default async function DeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;

  const deck = await prisma.deck.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, id: true } },
      tournament: { select: { name: true, id: true } },
    },
  });

  if (!deck) {
    notFound();
  }

  const isOwner =
    session?.user?.id === deck.userId || isAdmin(session);
  const cards = normalizeDeckCards(deck.cards);
  const { mainCards, level2Cards, mainCount, level2Count } =
    getDeckComposition(cards);
  const orderedCards = sortCardsByLevel([...mainCards, ...level2Cards]);

  const exportData = {
    name: deck.name,
    author: deck.user.name,
    date: format(new Date(deck.createdAt), "yyyy-MM-dd"),
    mainDeck: mainCards.map((c) => ({
      cardId: c.cardId,
      name: c.name,
      quantity: c.quantity,
    })),
    level2: level2Cards.map((c) => ({
      cardId: c.cardId,
      name: c.name,
      quantity: c.quantity,
    })),
  };

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              href="/decks"
              className="text-xs text-zinc-400 hover:text-white transition-colors mb-2 inline-block"
            >
              ← VOLVER A MAZOS
            </Link>
            <h1 className="text-3xl text-white">
              {deck.name}
            </h1>
            <p className="font-sans text-zinc-400 mt-1">
              Por {deck.user.name} • {mainCount} cartas de mazo + {level2Count} de
              nivel 2
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {isOwner && (
              <Link
                href={`/decks/${deck.id}/edit`}
                className="btn-secondary"
              >
                EDITAR
              </Link>
            )}
            <ExportJsonButton
              data={exportData}
              filename={`${deck.name.replace(/\s+/g, "-")}.json`}
            />
            {deck.tournament && (
              <Link
                href={`/tournaments/${deck.tournament.id}`}
                className="btn-secondary flex items-center gap-2"
              >
                <Trophy className="w-4 h-4" />
                {deck.tournament.name}
              </Link>
            )}
          </div>
        </div>

        {deck.description && (
          <div className="card">
            <h2 className="text-lg text-white mb-3">
              DESCRIPCIÓN
            </h2>
            <p className="font-sans text-zinc-100 whitespace-pre-wrap">
              {deck.description}
            </p>
          </div>
        )}

        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg text-white">
              CARTAS DEL MAZO
            </h2>
            <div className="flex flex-wrap gap-2">
              <span
                className={`text-sm bg-zinc-900 px-3 py-1 border ${
                  mainCount === MAIN_DECK_SIZE
                    ? "text-cyan-400 border-cyan-400/40"
                    : "text-cyan-400 border-cyan-400/40"
                }`}
              >
                MAZO {mainCount}/{MAIN_DECK_SIZE}
              </span>
              <span
                className={`text-sm bg-zinc-900 px-3 py-1 border ${
                  level2Count <= MAX_LEVEL2_CARDS
                    ? "text-cyan-400 border-cyan-400/40"
                    : "text-cyan-400 border-cyan-400/40"
                }`}
              >
                DIGI-EGG {level2Count}/{MAX_LEVEL2_CARDS}
              </span>
            </div>
          </div>
          <p className="font-sans text-xs text-zinc-400 mb-4">
            Ordenadas por nivel (2 → 7), después Options y Tamers. Pasa el ratón
            por una carta (o tócala) para verla ampliada con sus efectos.
          </p>

          <DeckGallery cards={orderedCards} />
        </section>

        <div
          className="card text-center"
        >
          <p className="font-sans text-zinc-400 text-sm">
            Creado:{" "}
            {format(new Date(deck.createdAt), "dd 'de' MMMM 'de' yyyy", {
              locale: es,
            })}
            {deck.updatedAt !== deck.createdAt && (
              <>
                <span className="mx-2">•</span>
                Actualizado:{" "}
                {format(new Date(deck.updatedAt), "dd 'de' MMMM 'de' yyyy", {
                  locale: es,
                })}
              </>
            )}
          </p>
        </div>
      </div>
    </ViewTransition>
  );
}
