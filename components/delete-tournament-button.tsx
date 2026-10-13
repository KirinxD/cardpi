"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Botón de administración para borrar un torneo (con confirmación).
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
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    if (
      !confirm(
        `¿Eliminar el torneo "${tournamentName}"?\n\nSe borrarán sus rondas, combates, inscripciones y resultados. Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }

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
      alert(body?.error || "Error al eliminar el torneo");
    } catch {
      alert("Error de conexión");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={busy}
      className="pixel-button-secondary text-xs"
      style={{ borderColor: "#cc5400", color: "#ff7043" }}
    >
      {busy ? "ELIMINANDO..." : "ELIMINAR TORNEO"}
    </button>
  );
}
