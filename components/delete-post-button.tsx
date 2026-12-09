"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDialog } from "@/components/dialog-provider";

/**
 * Botón de borrado de post (confirmación en modal). Componente cliente porque
 * la página de detalle es un Server Component y no puede usar useDialog.
 */
export default function DeletePostButton({ postId }: { postId: string }) {
  const router = useRouter();
  const dialog = useDialog();
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    const confirmed = await dialog.confirm("¿Eliminar este post?", {
      title: "ELIMINAR POST",
      danger: true,
      confirmLabel: "ELIMINAR",
    });
    if (!confirmed) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/posts");
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => null);
      await dialog.alert(body?.error || "Error al eliminar el post", {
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
      style={{ borderColor: "#ff0000" }}
    >
      {busy ? "ELIMINANDO..." : "ELIMINAR"}
    </button>
  );
}
