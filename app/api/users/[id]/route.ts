import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { adminOnly } from "@/lib/api-guards";
import bcrypt from "bcryptjs";

/**
 * PATCH /api/users/[id] — gestión de usuarios (solo admin).
 * Body (uno o varios campos):
 *  - { role: "USER" | "ADMIN" }
 *  - { active: boolean }     ← baja/alta de la cuenta
 *  - { password: string }    ← nueva contraseña (mínimo 6)
 *
 * Rol y baja surten efecto inmediato: `lib/auth.ts` comprueba el usuario en
 * base de datos en cada petición (la sesión de un dado de baja se invalida).
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const denied = adminOnly(session);
  if (denied) return denied;

  const { id } = await params;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Cuerpo no válido" }, { status: 400 });
  }
  const { role, active, password } = body as {
    role?: unknown;
    active?: unknown;
    password?: unknown;
  };

  if (role === undefined && active === undefined && password === undefined) {
    return NextResponse.json(
      { error: "Nada que actualizar" },
      { status: 400 }
    );
  }

  if (role !== undefined && role !== "ADMIN" && role !== "USER") {
    return NextResponse.json({ error: "Rol no válido" }, { status: 400 });
  }
  if (active !== undefined && typeof active !== "boolean") {
    return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
  }
  if (
    password !== undefined &&
    (typeof password !== "string" || password.length < 6)
  ) {
    return NextResponse.json(
      { error: "La contraseña debe tener al menos 6 caracteres" },
      { status: 400 }
    );
  }

  // Un admin no puede bloquearse a sí mismo: evitar bloqueos accidentales.
  if (id === session?.user?.id) {
    if (active === false) {
      return NextResponse.json(
        { error: "No puedes darte de baja a ti mismo" },
        { status: 400 }
      );
    }
    if (role !== undefined && role !== "ADMIN") {
      return NextResponse.json(
        { error: "No puedes quitar tu propio rol de administrador" },
        { status: 400 }
      );
    }
  }

  try {
    const data: { role?: "USER" | "ADMIN"; active?: boolean; passwordHash?: string } = {};
    if (role !== undefined) data.role = role;
    if (active !== undefined) data.active = active;
    if (password !== undefined) data.passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }
}
