import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { PenLine, Package, Sparkles } from "lucide-react";
import { ViewTransition } from "react";

const TYPE_LABELS = {
  EXPANSION: "EXPANSIÓN",
  PREDICTION: "PREDICCIÓN",
  GENERAL: "GENERAL",
};

const TYPE_ICONS = {
  EXPANSION: Package,
  PREDICTION: Sparkles,
  GENERAL: PenLine,
};

const TYPE_COLORS = {
  EXPANSION: "text-cyan-400",
  PREDICTION: "text-cyan-400",
  GENERAL: "text-cyan-400",
};

export default async function PostsPage() {
  const posts = await prisma.post.findMany({
    include: {
      author: { select: { name: true, id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <ViewTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl text-white">BLOG / ZONA LIBRE</h1>
            <p className="font-sans text-zinc-400 mt-1">
              {posts.length} post{posts.length !== 1 ? "s" : ""} publicado{posts.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Link href="/posts/new" className="btn">
            + NUEVO POST
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="card text-center py-16">
            <PenLine className="w-16 h-16 mb-4 text-cyan-400" />
            <h2 className="text-xl text-white mb-2">SIN POSTS AÚN</h2>
            <p className="font-sans text-zinc-400 mb-6 max-w-md mx-auto">
              Escribe sobre nuevas expansiones, haz predicciones, comparte estrategias o lo que quieras.
            </p>
            <Link href="/posts/new" className="btn inline-flex">
              ESCRIBIR PRIMER POST
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/posts/${post.id}`}
                className="card group hover:border-cyan-400/40 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`text-xs ${TYPE_COLORS[post.type]} inline-flex items-center gap-1.5`}>
                        {(() => {
                          const Icon = TYPE_ICONS[post.type];
                          return <Icon className="w-3.5 h-3.5" />;
                        })()}
                        {TYPE_LABELS[post.type]}
                      </span>
                      <span className="font-sans text-xs text-zinc-400">
                        Por {post.author.name}
                      </span>
                      <span className="font-sans text-xs text-zinc-400">
                        • {format(new Date(post.createdAt), "dd 'de' MMMM 'de' yyyy", { locale: es })}
                      </span>
                    </div>
                    <h3 className="text-lg text-white truncate group-hover:text-cyan-300 transition-colors">
                      {post.title}
                    </h3>
                    <p className="font-sans text-sm text-zinc-400 mt-2 line-clamp-2">
                      {post.content.replace(/[#*`_\[\]()]/g, "").slice(0, 200)}...
                    </p>
                  </div>
                  <span className="text-xs text-cyan-400 group-hover:text-cyan-300 transition-colors whitespace-nowrap">
                    LEER MÁS →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </ViewTransition>
  );
}