"use client";

import { use, useCallback, useEffect, useState , ViewTransition} from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { isAdmin } from "@/lib/roles";
import { Users, RotateCw, Trophy, Star } from "lucide-react";
import { useDialog } from "@/components/dialog-provider";

interface User {
  id: string;
  name: string;
}

interface Deck {
  id: string;
  name: string;
  userId: string;
}

interface Participant {
  id: string;
  seed: number;
  dropped: boolean;
  user: User;
  deck: Deck | null;
}

interface Match {
  id: string;
  roundId: string | null;
  round: { number: number; name: string } | null;
  tableNumber: number | null;
  player1: Participant | null;
  player2: Participant | null;
  winner: Participant | null;
  player1Score: number;
  player2Score: number;
  status: string;
}

interface Round {
  id: string;
  number: number;
  name: string;
  status: string;
  matches: Match[];
}

/** Clasificación suiza calculada por el servidor (lib/standings.ts). */
interface Standing {
  participantId: string;
  name: string;
  deckName: string | null;
  dropped: boolean;
  points: number;
  wins: number;
  draws: number;
  losses: number;
}

interface LoadedData {
  participants: Participant[];
  rounds: Round[];
  users: User[];
  decks: Deck[];
  standings: Standing[];
}

export default function TournamentBracketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"participants" | "bracket" | "rounds">("participants");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newParticipant, setNewParticipant] = useState({ userId: "", deckId: "" });
  // Marcadores en edición local: no se guardan hasta pulsar CONFIRMAR.
  const [drafts, setDrafts] = useState<Record<string, { p1: string; p2: string }>>({});
  const [savingMatchId, setSavingMatchId] = useState<string | null>(null);

  const { id: tournamentId } = use(params);

  // La página es de solo lectura para visitantes; la gestión es de admin.
  const { data: session } = useSession();
  const canManage = isAdmin(session);
  const dialog = useDialog();

  const loadData = useCallback(async (): Promise<LoadedData> => {
    const [participantsRes, roundsRes, usersRes, decksRes, standingsRes] = await Promise.all([
      fetch(`/api/tournaments/${tournamentId}/participants`),
      fetch(`/api/tournaments/${tournamentId}/rounds`),
      fetch("/api/users"),
      fetch(`/api/decks?userId=all`),
      fetch(`/api/tournaments/${tournamentId}/standings`),
    ]);
    return {
      participants: (await participantsRes.json()) as Participant[],
      rounds: (await roundsRes.json()) as Round[],
      users: (await usersRes.json()) as User[],
      decks: (await decksRes.json()) as Deck[],
      standings: (await standingsRes.json()) as Standing[],
    };
  }, [tournamentId]);

  const applyData = useCallback((data: LoadedData) => {
    setParticipants(data.participants);
    setRounds(data.rounds);
    setUsers(data.users);
    setDecks(data.decks);
    setStandings(data.standings);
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

  const addParticipant = async () => {
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newParticipant),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewParticipant({ userId: "", deckId: "" });
        fetchData();
      } else {
        const body = await res.json().catch(() => null);
        await dialog.alert(body?.error || "Error al añadir participante", {
          title: "ERROR",
          danger: true,
        });
      }
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    }
  };

  const removeParticipant = async (participantId: string) => {
    const confirmed = await dialog.confirm("¿Desinscribir a este jugador?", {
      title: "DESINSCRIBIR",
      danger: true,
      confirmLabel: "DESINSCRIBIR",
    });
    if (!confirmed) return;
    try {
      await fetch(`/api/tournaments/${tournamentId}/participants/${participantId}`, {
        method: "DELETE",
      });
      fetchData();
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    }
  };

  const generateRound = async (roundNumber: number) => {
    // Si hay rondas sin finalizar, avisamos: los emparejamientos usarán la
    // clasificación actual (aún incompleta).
    if (rounds.some((r) => r.status !== "COMPLETED")) {
      const confirmed = await dialog.confirm(
        "Hay rondas sin finalizar. Los emparejamientos usarán la clasificación actual. ¿Crear la ronda de todos modos?",
        { title: "RONDA NUEVA", confirmLabel: "CREAR" }
      );
      if (!confirmed) return;
    }
    try {
      // El servidor crea la ronda completa: empareja a todos los jugadores
      // activos de una vez (bye si hay número impar) y la deja IN_PROGRESS.
      const res = await fetch(`/api/tournaments/${tournamentId}/rounds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: roundNumber,
          name: `Ronda ${roundNumber}`,
          autoPair: true,
        }),
      });
      if (res.ok) {
        fetchData();
      } else {
        const body = await res.json().catch(() => null);
        await dialog.alert(body?.error || "Error al crear la ronda", {
          title: "ERROR",
          danger: true,
        });
      }
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    }
  };

  const generatePairings = async (roundId: string) => {
    // Para rondas existentes aún sin combates: el servidor genera las parejas.
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/rounds/${roundId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ generatePairings: true }),
      });
      if (res.ok) {
        fetchData();
      } else {
        const body = await res.json().catch(() => null);
        await dialog.alert(body?.error || "Error al generar las parejas", {
          title: "ERROR",
          danger: true,
        });
      }
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    }
  };

  // Los marcadores se escriben en local; solo se guardan al confirmar.
  // Sin confirmar quedan en 0-0; el botón CONFIRMAR está siempre disponible.
  const getDraft = (match: Match) =>
    drafts[match.id] ?? { p1: String(match.player1Score), p2: String(match.player2Score) };

  const setDraft = (match: Match, side: "p1" | "p2", value: string) => {
    if (value !== "" && !/^[0-3]$/.test(value)) return;
    const current = getDraft(match);
    setDrafts((prev) => ({ ...prev, [match.id]: { ...current, [side]: value } }));
  };

  const confirmResult = async (match: Match) => {
    const draft = getDraft(match);

    setSavingMatchId(match.id);
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/matches/${match.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player1Score: Number(draft.p1),
          player2Score: Number(draft.p2),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        await dialog.alert(body?.error || "Error al guardar el resultado", {
          title: "ERROR",
          danger: true,
        });
        return;
      }
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[match.id];
        return next;
      });
      await fetchData();
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    } finally {
      setSavingMatchId(null);
    }
  };

  const startRound = async (roundId: string) => {
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/rounds/${roundId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "IN_PROGRESS", startedAt: new Date().toISOString() }),
      });
      if (res.ok) {
        fetchData();
      } else {
        const body = await res.json().catch(() => null);
        await dialog.alert(body?.error || "Error al iniciar la ronda", {
          title: "ERROR",
          danger: true,
        });
      }
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    }
  };

  const completeRound = async (roundId: string) => {
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/rounds/${roundId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED", completedAt: new Date().toISOString() }),
      });
      if (res.ok) {
        const body = await res.json().catch(() => null);
        fetchData();
        if (body?.classificationPublished) {
          await dialog.alert(
            "Ronda finalizada. Se ha publicado la clasificación final del torneo.",
            { title: "CLASIFICACIÓN PUBLICADA" }
          );
        }
      } else {
        const body = await res.json().catch(() => null);
        await dialog.alert(body?.error || "Error al finalizar la ronda", {
          title: "ERROR",
          danger: true,
        });
      }
    } catch {
      await dialog.alert("Error de conexión", { title: "ERROR", danger: true });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="text-cyan-400 text-lg animate-pulse">CARGANDO BRACKET...</div>
      </div>
    );
  }

  const activeStandings = standings.filter((s) => !s.dropped);

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link href={`/tournaments/${tournamentId}`} className="text-xs text-zinc-400 hover:text-white transition-colors mb-2 inline-block">
              ← VOLVER AL TORNEO
            </Link>
            <h1 className="text-3xl text-white">BRACKET / ELIMINATORIAS</h1>
          </div>
        </div>

        <div className="flex gap-2 border-b border-white/10 pb-2">
          {[
            { id: "participants", label: "INSCRIPCIONES", icon: Users },
            { id: "rounds", label: "RONDAS", icon: RotateCw },
            { id: "bracket", label: "CLASIFICACIÓN", icon: Trophy },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2 text-xs transition-colors ${
                activeTab === tab.id
                  ? "text-cyan-400 border-b border-cyan-400"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* PARTICIPANTS TAB */}
        {activeTab === "participants" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="text-lg text-white">PARTICIPANTES ({participants.length})</h2>
              {canManage && (
                <button onClick={() => setShowAddModal(true)} className="btn-secondary text-xs">
                  + INSCRIBIR JUGADOR
                </button>
              )}
            </div>

            <div className="card max-h-96 overflow-y-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-xs text-zinc-400 pb-2 text-left w-12">SEED</th>
                    <th className="text-xs text-zinc-400 pb-2 text-left">JUGADOR</th>
                    <th className="text-xs text-zinc-400 pb-2 text-left">MAZO</th>
                    <th className="text-xs text-zinc-400 pb-2 text-left w-24">ESTADO</th>
                    {canManage && (
                      <th className="text-xs text-zinc-400 pb-2 text-left w-24">ACCIONES</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {participants.length === 0 ? (
                    <tr>
                      <td colSpan={canManage ? 5 : 4} className="font-sans text-zinc-400 text-center py-8">
                        Sin participantes inscritos
                      </td>
                    </tr>
                  ) : (
                    participants.map(p => (
                      <tr key={p.id} className="border-b border-white/10">
                        <td className="text-sm text-cyan-400 py-2">{p.seed}</td>
                        <td className="text-sm text-cyan-400 py-2">{p.user.name}</td>
                        <td className="font-sans text-xs text-zinc-100 py-2">
                          {p.deck ? p.deck.name : "Sin mazo asignado"}
                        </td>
                        <td className="py-2">
                          {p.dropped ? (
                            <span className="font-sans text-xs text-cyan-400">DROP</span>
                          ) : (
                            <span className="font-sans text-xs text-cyan-400">ACTIVO</span>
                          )}
                        </td>
                        <td className="py-2">
                          {canManage && (
                            <button
                              onClick={() => removeParticipant(p.id)}
                              className="btn-secondary text-xs"
                            >
                              ELIMINAR
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {showAddModal && (
              <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
                <div className="card w-full max-w-md">
                  <h3 className="text-lg text-white mb-4">INSCRIBIR JUGADOR</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-zinc-400 block mb-2">JUGADOR</label>
                      <select
                        value={newParticipant.userId}
                        onChange={(e) => setNewParticipant({ ...newParticipant, userId: e.target.value })}
                        className="input"
                      >
                        <option value="">Seleccionar...</option>
                        {users.filter(u => !participants.some(p => p.user.id === u.id)).map(u => (
                          <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-2">MAZO (OPCIONAL)</label>
                      <select
                        value={newParticipant.deckId}
                        onChange={(e) => setNewParticipant({ ...newParticipant, deckId: e.target.value })}
                        className="input"
                      >
                        <option value="">Sin mazo</option>
                        {decks.filter(d => d.userId === newParticipant.userId).map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={addParticipant} className="btn flex-1">CONFIRMAR</button>
                      <button onClick={() => setShowAddModal(false)} className="btn-secondary flex-1">CANCELAR</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ROUNDS TAB */}
        {activeTab === "rounds" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg text-white">GESTIÓN DE RONDAS</h2>
                <p className="font-sans text-xs text-zinc-400">
                  «NUEVA RONDA» empareja automáticamente a todos los jugadores activos
                  (bye si hay número impar) y la deja lista para jugar.
                </p>
              </div>
              {canManage && (
                <button onClick={() => generateRound(rounds.length + 1)} className="btn text-xs">
                  + NUEVA RONDA
                </button>
              )}
            </div>

            <div className="space-y-4">
              {rounds.length === 0 ? (
                <div className="card text-center py-12">
                  <p className="font-sans text-zinc-400">No hay rondas creadas</p>
                </div>
              ) : (
                rounds.map(round => (
                  <div key={round.id} className="card">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                      <div className="flex items-center gap-4">
                        <h3 className="text-lg text-white">{round.name}</h3>
                        <span className={`text-xs px-2 py-1 border ${
                          round.status === "COMPLETED" ? "text-cyan-400 border-cyan-400/40" :
                          round.status === "IN_PROGRESS" ? "text-cyan-400 border-cyan-400/40" :
                          "text-zinc-400 border-white/10"
                        }`}>
                          {round.status}
                        </span>
                      </div>
                      {canManage && (
                        <div className="flex gap-2">
                          {round.status === "PENDING" && (
                            <>
                              <button onClick={() => startRound(round.id)} className="btn text-xs">
                                INICIAR
                              </button>
                              {round.matches.length === 0 && (
                                <button onClick={() => generatePairings(round.id)} className="btn-secondary text-xs">
                                  GENERAR PAREJAS
                                </button>
                              )}
                            </>
                          )}
                          {round.status === "IN_PROGRESS" && (
                            <button onClick={() => completeRound(round.id)} className="btn text-xs">
                              FINALIZAR RONDA
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      {round.matches.length === 0 ? (
                        <p className="font-sans text-zinc-400 text-center py-4">Sin combates generados</p>
                      ) : (
                        round.matches.map(match => (
                          <div key={match.id} className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-3">
                            <div className="flex items-center gap-4 min-w-0">
                              {match.tableNumber && (
                                <span className="text-lg text-cyan-400 w-10 text-center">M{match.tableNumber}</span>
                              )}
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="text-right min-w-[150px]">
                                  <p className={`text-sm ${match.winner?.id === match.player1?.id ? "text-white font-semibold" : "text-zinc-500"}`}>
                                    {match.player1?.user.name || "BYE"}
                                  </p>
                                  <p className="font-sans text-xs text-zinc-400">{match.player1?.deck?.name || "Sin mazo"}</p>
                                </div>
                                {!match.player2 ? (
                                  // Bye: no se juega ni se introduce resultado.
                                  <span className="text-sm text-cyan-400 px-3 inline-flex items-center gap-1.5">
                                    <Star className="w-4 h-4" />
                                    BYE (3 PTS)
                                  </span>
                                ) : canManage ? (
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="number"
                                      min="0"
                                      max="3"
                                      value={getDraft(match).p1}
                                      onChange={(e) => setDraft(match, "p1", e.target.value)}
                                      placeholder="–"
                                      disabled={savingMatchId === match.id}
                                      className="input w-16 text-center text-lg"
                                    />
                                    <span className="text-lg text-cyan-400">-</span>
                                    <input
                                      type="number"
                                      min="0"
                                      max="3"
                                      value={getDraft(match).p2}
                                      onChange={(e) => setDraft(match, "p2", e.target.value)}
                                      placeholder="–"
                                      disabled={savingMatchId === match.id}
                                      className="input w-16 text-center text-lg"
                                    />
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <span className="text-lg text-cyan-400 w-16 text-center">{match.player1Score}</span>
                                    <span className="text-lg text-cyan-400">-</span>
                                    <span className="text-lg text-cyan-400 w-16 text-center">{match.player2Score}</span>
                                  </div>
                                )}
                                <div className="text-left min-w-[150px]">
                                  <p className={`text-sm ${match.winner?.id === match.player2?.id ? "text-white font-semibold" : "text-zinc-500"}`}>
                                    {match.player2?.user.name || "BYE"}
                                  </p>
                                  <p className="font-sans text-xs text-zinc-400">{match.player2?.deck?.name || "Sin mazo"}</p>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {match.status === "COMPLETED" && (
                                <span className="text-xs text-cyan-400">✓ FINALIZADO</span>
                              )}
                              {match.status === "IN_PROGRESS" && (
                                <span className="text-xs text-cyan-400">⏱ EN JUEGO</span>
                              )}
                              {match.status === "PENDING" && (
                                <span className="text-xs text-zinc-400">⏳ PENDIENTE</span>
                              )}
                              {match.status === "BYE" && (
                                <span className="text-xs text-cyan-400 inline-flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5" />
                                  BYE
                                </span>
                              )}
                              {canManage && match.player2 && (
                                <button
                                  onClick={() => confirmResult(match)}
                                  disabled={savingMatchId !== null}
                                  className="btn text-xs"
                                >
                                  {savingMatchId === match.id ? "GUARDANDO..." : "CONFIRMAR"}
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* BRACKET/STANDINGS TAB */}
        {activeTab === "bracket" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg text-white">CLASIFICACIÓN ACTUAL (SUIZO)</h2>
              <p className="font-sans text-xs text-zinc-400">
                Calculada de los combates. Al finalizar la última ronda se publica como
                clasificación final del torneo.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="standings-table w-full">
                <thead>
                  <tr>
                    <th className="w-12">POS</th>
                    <th>JUGADOR</th>
                    <th className="w-20">PTS</th>
                    <th className="w-16">G</th>
                    <th className="w-16">E</th>
                    <th className="w-16">P</th>
                    <th className="w-24">MAZO</th>
                  </tr>
                </thead>
                <tbody>
                  {activeStandings.map((s, i) => (
                    <tr key={s.participantId}>
                      <td className="text-cyan-400 text-center">{i + 1}º</td>
                      <td className="font-sans text-zinc-100">{s.name}</td>
                      <td className="text-cyan-400 text-center text-lg">{s.points}</td>
                      <td className="font-sans text-center text-cyan-400">{s.wins}</td>
                      <td className="font-sans text-center text-cyan-400">{s.draws}</td>
                      <td className="font-sans text-center text-cyan-400">{s.losses}</td>
                      <td className="font-sans text-center text-zinc-400">{s.deckName || "Sin mazo"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {activeStandings.length > 0 && (
              <div className="card text-center">
                <p className="text-2xl font-semibold text-cyan-400">{activeStandings[0].name}</p>
                <p className="font-sans text-zinc-400 mt-1">LÍDER ACTUAL</p>
                <p className="text-xl text-cyan-400 mt-2">{activeStandings[0].points} PTS</p>
              </div>
            )}
          </div>
        )}
      </div>
    </ViewTransition>
  );
}