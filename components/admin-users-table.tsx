"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDialog } from "@/components/dialog-provider";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  active: boolean;
  _count?: { decks: number };
}

export default function AdminUsersTable({
  users,
  currentUserId,
}: {
  users: AdminUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const dialog = useDialog();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // PATCH genérico: role | active | password.
  const patch = async (user: AdminUser, payload: Record<string, unknown>) => {
    setBusyId(user.id);
    setError(null);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.refresh();
        return true;
      }
      const body = await res.json().catch(() => null);
      setError(body?.error || "Error al actualizar el usuario");
      return false;
    } catch {
      setError("Error de conexión");
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const toggleRole = async (user: AdminUser) => {
    const next = user.role === "ADMIN" ? "USER" : "ADMIN";
    if (next === "USER") {
      const confirmed = await dialog.confirm(
        `¿Quitar el rol de administrador a ${user.name}?`,
        { title: "CAMBIAR ROL", danger: true }
      );
      if (!confirmed) return;
    }
    await patch(user, { role: next });
  };

  const toggleActive = async (user: AdminUser) => {
    if (user.active) {
      const confirmed = await dialog.confirm(
        `¿Dar de baja a ${user.name}? No podrá iniciar sesión y se cerrará su sesión actual.`,
        { title: "BAJA DE USUARIO", danger: true, confirmLabel: "BAJA" }
      );
      if (!confirmed) return;
    } else {
      const confirmed = await dialog.confirm(
        `¿Reactivar la cuenta de ${user.name}?`,
        { title: "REACTIVAR CUENTA", confirmLabel: "ALTA" }
      );
      if (!confirmed) return;
    }
    await patch(user, { active: !user.active });
  };

  const changePassword = async (user: AdminUser) => {
    const pw = await dialog.prompt(
      `Nueva contraseña para ${user.name} (mínimo 6 caracteres):`,
      {
        title: "CAMBIAR CONTRASEÑA",
        inputType: "password",
        placeholder: "Nueva contraseña",
        confirmLabel: "GUARDAR",
        validate: (v) =>
          v.length >= 6
            ? null
            : "La contraseña debe tener al menos 6 caracteres",
      }
    );
    if (pw === null) return;
    if (await patch(user, { password: pw })) {
      await dialog.alert(`Contraseña de ${user.name} actualizada`, {
        title: "CONTRASEÑA ACTUALIZADA",
      });
    }
  };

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
              <th className="text-xs text-zinc-400 pb-2 text-left">JUGADOR</th>
              <th className="text-xs text-zinc-400 pb-2 text-left">EMAIL</th>
              <th className="text-xs text-zinc-400 pb-2 text-left w-20">MAZOS</th>
              <th className="text-xs text-zinc-400 pb-2 text-left w-24">ROL</th>
              <th className="text-xs text-zinc-400 pb-2 text-left w-72">ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr
                key={user.id}
                className={`border-b border-white/10 ${user.active ? "" : "opacity-60"}`}
              >
                <td className="font-sans text-sm text-zinc-100 py-2">
                  {user.name}
                  {user.id === currentUserId && (
                    <span className="text-cyan-400"> (tú)</span>
                  )}
                  {!user.active && (
                    <span className="text-xs text-rose-400 ml-2 border border-rose-400/40 px-1">
                      BAJA
                    </span>
                  )}
                </td>
                <td className="font-sans text-xs text-zinc-400 py-2">
                  {user.email}
                </td>
                <td className="text-sm text-cyan-400 text-center py-2">
                  {user._count?.decks ?? 0}
                </td>
                <td className="py-2">
                  <span
                    className={`text-xs px-2 py-1 border ${
                      user.role === "ADMIN"
                        ? "text-cyan-400 border-cyan-400/40"
                        : "text-zinc-400 border-white/10"
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td className="py-2">
                  <div className="flex flex-wrap gap-2">
                    {user.id !== currentUserId && (
                      <>
                        <button
                          onClick={() => toggleRole(user)}
                          disabled={busyId === user.id}
                          className="btn-secondary text-xs"
                        >
                          {user.role === "ADMIN" ? "QUITAR ADMIN" : "HACER ADMIN"}
                        </button>
                        <button
                          onClick={() => toggleActive(user)}
                          disabled={busyId === user.id}
                          className="btn-secondary text-xs"
                        >
                          {user.active ? "BAJA" : "ALTA"}
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => changePassword(user)}
                      disabled={busyId === user.id}
                      className="btn-secondary text-xs"
                    >
                      PASSWORD
                    </button>
                  </div>
                  {busyId === user.id && (
                    <span className="font-sans text-xs text-zinc-400 block mt-1">
                      GUARDANDO...
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
