import { auth } from "@/lib/auth";
import { adminOnly } from "@/lib/api-guards";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

/**
 * DELETE /api/tournaments/[id] — elimina el torneo (solo admin).
 *
 * La cascada de `prisma/schema.prisma` borra en la misma transacción rondas,
 * combates, inscripciones y resultados del torneo; los mazos de los jugadores
 * sobreviven (solo pierden la referencia al torneo).
 */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const denied = adminOnly(session);
  if (denied) return denied;

  const { id } = await params;

  const tournament = await prisma.tournament.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!tournament) {
    return NextResponse.json({ error: "Torneo no encontrado" }, { status: 404 });
  }

  try {
    await prisma.tournament.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting tournament:", error);
    return NextResponse.json({ error: "Error al eliminar el torneo" }, { status: 500 });
  }
}
