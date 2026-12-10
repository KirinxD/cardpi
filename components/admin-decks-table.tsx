"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useDialog } from "@/components/dialog-provider";

interface AdminDeck {
  id: string;
  name: string;
  ownerName: string;
  tournamentName: string | null;
  updatedAt: string;
}

export default function AdminDecksTable({ decks }: { decks: AdminDeck[] }) {
  const router = useRouter();
  const dialog = useDialog();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const removeDeck = async (deck: AdminDeck) => {
    const confirmed = await dialog.confirm(
      `¿Eliminar el mazo "${deck.name}" de ${deck.ownerName}?`,
      { title: "ELIMINAR MAZO", danger: true, confirmLabel: "ELIMINAR" }
    );
    if (!confirmed) return;

    setBusyId(deck.id);
    setError(null);
    try {
      const res = await fetch(`/api/decks/${deck.id}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
      } else {
        const body = await res.json().catch(() => null);
        setError(body?.error || "Error al borrar el mazo");
      }
    } catch {
      setError("Error de conexión");
    } finally {
      setBusyId(null);
    }
  };

  if (decks.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="font-sans text-zinc-400">Todavía no hay mazos</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="font-sans text-xs text-rose-400" role="alert">
          {error}
        </p>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-xs text-zinc-400 pb-2 text-left">MAZO</th>
              <th className="text-xs text-zinc-400 pb-2 text-left">JUGADOR</th>
              <th className="text-xs text-zinc-400 pb-2 text-left">TORNEO</th>
              <th className="text-xs text-zinc-400 pb-2 text-left w-32">ACTUALIZADO</th>
              <th className="text-xs text-zinc-400 pb-2 text-left w-56">ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {decks.map((deck) => (
              <tr key={deck.id} className="border-b border-white/10">
                <td className="font-sans text-sm text-zinc-100 py-2">
                  <Link
                    href={`/decks/${deck.id}`}
                    className="text-cyan-400 hover:underline"
                  >
                    {deck.name}
                  </Link>
                </td>
                <td className="font-sans text-xs text-zinc-400 py-2">
                  {deck.ownerName}
                </td>
                <td className="font-sans text-xs text-zinc-400 py-2">
                  {deck.tournamentName ?? "—"}
                </td>
                <td className="font-sans text-xs text-zinc-400 py-2">
                  {format(new Date(deck.updatedAt), "dd MMM yyyy", { locale: es })}
                </td>
                <td className="py-2">
                  <div className="flex items-center gap-2">
                    <Link href={`/decks/${deck.id}/edit`} className="btn text-xs">
                      EDITAR
                    </Link>
                    <button
                      onClick={() => removeDeck(deck)}
                      disabled={busyId === deck.id}
                      className="btn-secondary text-xs"
                    >
                      {busyId === deck.id ? "..." : "BORRAR"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
