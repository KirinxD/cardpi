import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import AdminUsersTable from "@/components/admin-users-table";
import AdminCreateUserForm from "@/components/admin-create-user-form";
import { ViewTransition } from "react";

export default async function AdminUsersPage() {
  const session = await requireAdmin();

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      _count: { select: { decks: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl text-white">USUARIOS</h1>
          <p className="font-sans text-zinc-400 mt-1">
            Da de alta usuarios, cambia su contraseña o da de baja cuentas. Los
            cambios de rol y de baja surten efecto inmediato.
          </p>
        </div>

        <AdminCreateUserForm />

        <AdminUsersTable
          users={users}
          currentUserId={session?.user?.id ?? ""}
        />
      </div>
    </ViewTransition>
  );
}
