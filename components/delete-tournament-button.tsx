"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDialog } from "@/components/dialog-provider";

/**
 * Botón de administración para borrar un torneo (confirmación en modal).
 * Borra el torneo y toda su cascada (rondas, combates, inscripciones,
 * resultados) vía DELETE /api/tournaments/[id].
 */
export default function DeleteTournamentButton({
  tournamentId,
  tournamentName,
}: {
  tournamentId: string;
  tournamentName: string;
}) {
  const router = useRouter();
  const dialog = useDialog();
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    const confirmed = await dialog.confirm(
      `¿Eliminar el torneo "${tournamentName}"?\n\nSe borrarán sus rondas, combates, inscripciones y resultados. Esta acción no se puede deshacer.`,
      { title: "ELIMINAR TORNEO", danger: true, confirmLabel: "ELIMINAR" }
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/tournaments");
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => null);
      await dialog.alert(body?.error || "Error al eliminar el torneo", {
        title: "ERROR",
        danger: true,
      });
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={busy}
      className="pixel-button-secondary text-xs"
      style={{ borderColor: "#cc5400" }}
    >
      {busy ? "ELIMINANDO..." : "ELIMINAR TORNEO"}
    </button>
  );
}
