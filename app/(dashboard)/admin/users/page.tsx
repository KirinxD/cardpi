import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import AdminUsersTable from "@/components/admin-users-table";
import AdminCreateUserForm from "@/components/admin-create-user-form";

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
    <div className="space-y-6">
      <div>
        <h1 className="font-pixel text-3xl text-digimon-yellow">USUARIOS</h1>
        <p className="font-mono-pixel text-pixel-gray mt-1">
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
  );
}
