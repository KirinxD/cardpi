"use client";

import { use, useCallback, useEffect, useState , ViewTransition} from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { isAdmin } from "@/lib/roles";
import { useDialog } from "@/components/dialog-provider";

const resultSchema = z.object({
  userId: z.string().min(1, "Selecciona un jugador"),
  placement: z.number().min(1).max(20),
  deckId: z.string().optional(),
});

type ResultForm = z.infer<typeof resultSchema>;

interface User {
  id: string;
  name: string;
}

interface Deck {
  id: string;
  name: string;
  userId: string;
}

interface TournamentResult {
  id: string;
  placement: number;
  user: User;
  deck: Deck | null;
}

interface LoadedData {
  users: User[];
  decks: Deck[];
  results: TournamentResult[];
}

export default function TournamentResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: tournamentId } = use(params);

  // La página es de solo lectura para visitantes; la gestión es de admin.
  const { data: session } = useSession();
  const canManage = isAdmin(session);
  const dialog = useDialog();

  const [users, setUsers] = useState<User[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [results, setResults] = useState<TournamentResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPlacement, setEditPlacement] = useState(1);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<ResultForm>({
    resolver: zodResolver(resultSchema),
    defaultValues: {
      userId: "",
      placement: 1,
      deckId: "",
    },
  });

  const watchedUserId = useWatch({ control, name: "userId" });

  const loadData = useCallback(async (): Promise<LoadedData> => {
    const [usersRes, decksRes, resultsRes] = await Promise.all([
      fetch("/api/users"),
      fetch(`/api/decks?userId=all`),
      fetch(`/api/tournaments/${tournamentId}/results`),
    ]);
    return {
      users: (await usersRes.json()) as User[],
      decks: (await decksRes.json()) as Deck[],
      results: (await resultsRes.json()) as TournamentResult[],
    };
  }, [tournamentId]);

  const applyData = useCallback((data: LoadedData) => {
    setUsers(data.users);
    setDecks(data.decks);
    setResults(data.results);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      applyData(await loadData());
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [loadData, applyData]);

  useEffect(() => {
    let active = true;

    loadData()
      .then((data) => {
        if (active) applyData(data);
      })
      .catch((error) => console.error("Error fetching data:", error))
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadData, applyData]);

  const userDecks = (userId: string) => decks.filter((d) => d.userId === userId);

  const onSubmit = async (data: ResultForm) => {
    if (!tournamentId) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        reset({ userId: "", placement: results.length + 1, deckId: "" });
        fetchData();
      } else {
        const body = await response.json().catch(() => null);
        await dialog.alert(body?.error || "Error al guardar resultado", {
          title: "ERROR",
          danger: true,
        });
      }
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  const updatePlacement = async (resultId: string, newPlacement: number) => {
    if (!tournamentId) return;
    try {
      await fetch(`/api/tournaments/${tournamentId}/results/${resultId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placement: newPlacement }),
      });
      fetchData();
    } catch {
      await dialog.alert("Error al actualizar", { title: "ERROR", danger: true });
    }
  };

  const deleteResult = async (resultId: string) => {
    if (!tournamentId) return;
    const confirmed = await dialog.confirm("¿Eliminar este resultado?", {
      title: "ELIMINAR RESULTADO",
      danger: true,
      confirmLabel: "ELIMINAR",
    });
    if (!confirmed) return;
    try {
      await fetch(`/api/tournaments/${tournamentId}/results/${resultId}`, {
        method: "DELETE",
      });
      fetchData();
    } catch {
      await dialog.alert("Error al eliminar", { title: "ERROR", danger: true });
    }
  };

  return (
    <ViewTransition>
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href={`/tournaments/${tournamentId}`} className="inline-block mb-4">
          <span className="text-xs text-zinc-400 hover:text-white transition-colors">
            ← VOLVER AL TORNEO
          </span>
        </Link>

        <h1 className="text-3xl text-white">
          {canManage ? "GESTIONAR RESULTADOS" : "RESULTADOS"}
        </h1>

        {isLoading ? (
          <div className="card text-center py-12">
            <p className="font-sans text-zinc-400">Cargando...</p>
          </div>
        ) : (
          <>
            {canManage && (
              <div className="card space-y-4">
                <h2 className="text-lg text-white border-b border-white/10 pb-2">
                  AÑADIR RESULTADO
                </h2>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs text-zinc-400 block mb-2">JUGADOR</label>
                      <select {...register("userId")} className="input" onChange={() => setValue("deckId", "")}>
                        <option value="">Seleccionar...</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                      </select>
                      {errors.userId && <p className="font-sans text-xs text-rose-400 mt-1">{errors.userId.message}</p>}
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-2">POSICIÓN</label>
                      <input
                        {...register("placement", { valueAsNumber: true })}
                        type="number"
                        min="1"
                        max="20"
                        className="input"
                      />
                      {errors.placement && <p className="font-sans text-xs text-rose-400 mt-1">{errors.placement.message}</p>}
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-2">MAZO (OPCIONAL)</label>
                      <select {...register("deckId")} className="input">
                        <option value="">Sin mazo</option>
                        {userDecks(watchedUserId).map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn-secondary w-full" disabled={isSubmitting}>
                    {isSubmitting ? "GUARDANDO..." : "AÑADIR RESULTADO"}
                  </button>
                </form>
              </div>
            )}

            <div className="card">
              <h2 className="text-lg text-white mb-4">CLASIFICACIÓN ACTUAL</h2>
              {results.length === 0 ? (
                <p className="font-sans text-zinc-400 text-center py-8">No hay resultados</p>
              ) : (
                <div className="space-y-2">
                  {[...results]
                    .sort((a, b) => a.placement - b.placement)
                    .map((result) => (
                      <div
                        key={result.id}
                        className={`card flex items-center justify-between gap-4 p-3${
                          editingId === result.id ? " border-cyan-400/60" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xl text-cyan-400 w-12 text-center">
                            {result.placement}º
                          </span>
                          <div>
                            <p className="text-sm text-cyan-400">{result.user.name}</p>
                            {result.deck && (
                              <p className="font-sans text-xs text-zinc-400">
                                Mazo: {result.deck.name}
                              </p>
                            )}
                          </div>
                        </div>
                        {canManage && (
                          editingId === result.id ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="1"
                                max="20"
                                value={editPlacement}
                                onChange={(e) => setEditPlacement(Number(e.target.value))}
                                className="input w-20 text-center"
                              />
                              <button
                                onClick={() => updatePlacement(result.id, editPlacement)}
                                className="btn text-xs"
                              >
                                OK
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="btn-secondary text-xs"
                              >
                                CANCELAR
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setEditPlacement(result.placement);
                                  setEditingId(result.id);
                                }}
                                className="btn text-xs"
                              >
                                EDITAR POS
                              </button>
                              <button
                                onClick={() => deleteResult(result.id)}
                                className="btn-secondary text-xs"
                              >
                                ELIMINAR
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </ViewTransition>
  );
}