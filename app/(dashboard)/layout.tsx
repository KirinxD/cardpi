import { ReactNode } from "react";
import Link from "next/link";
import { Layers, Trophy, BarChart3, PenLine, Wrench } from "lucide-react";
import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import SignOutButton from "@/components/sign-out-button";

const navigation = [
  { href: "/decks", label: "MAZOS", icon: Layers },
  { href: "/tournaments", label: "TORNEOS", icon: Trophy },
  { href: "/standings", label: "CLASIFICACIÓN", icon: BarChart3 },
  { href: "/posts", label: "BLOG", icon: PenLine },
];

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();
  const admin = isAdmin(session);

  return (
    <div className="flex flex-col min-h-screen">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between bg-zinc-900/95 backdrop-blur-sm sticky top-0 z-50">
        <Link href="/" className="font-display text-xl text-white hover:text-cyan-300 transition-colors select-none">
          DTP-LOSPI
        </Link>
        <nav className="flex items-center gap-2">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-1 px-4 py-2 text-xs text-zinc-100 hover:text-white hover:bg-white/5 transition-all rounded-lg border border-transparent hover:border-white/10"
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          ))}
          {admin && (
            <Link
              href="/admin"
              className="flex items-center gap-1 px-4 py-2 text-xs text-cyan-400 hover:text-white hover:bg-white/5 transition-all rounded-lg border border-cyan-400/40 hover:border-white/10"
            >
              <Wrench className="w-4 h-4" />
              <span>PANEL</span>
            </Link>
          )}
          <div className="flex items-center gap-3 ml-4 border-l border-white/10 pl-4">
            {session?.user ? (
              <>
                <span className="font-sans text-xs text-zinc-400 hidden sm:block">
                  {session.user.name}
                </span>
                <SignOutButton />
              </>
            ) : (
              <Link href="/auth/signin" className="btn">
                ENTRAR
              </Link>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 animate-fade-up">
        {children}
      </main>

      <footer className="border-t border-white/10 px-6 py-4 bg-zinc-900/50">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-400">DTP-LOSPI v1.0</p>
          <p className="font-sans text-xs text-zinc-400">
            API: DIGIMONCARD.IO | PWA READY
          </p>
        </div>
      </footer>
    </div>
  );
}
