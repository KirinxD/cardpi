"use client";

import { useState , ViewTransition} from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Package, Sparkles, PenLine } from "lucide-react";
import { useDialog } from "@/components/dialog-provider";

const postSchema = z.object({
  title: z.string().min(5, "Mínimo 5 caracteres").max(100),
  content: z.string().min(10, "Mínimo 10 caracteres"),
  type: z.enum(["EXPANSION", "PREDICTION", "GENERAL"]),
});

type PostForm = z.infer<typeof postSchema>;

const TYPES = [
  { value: "EXPANSION", label: "EXPANSIÓN", icon: Package, desc: "Nuevas cartas, sets, productos" },
  { value: "PREDICTION", label: "PREDICCIÓN", icon: Sparkles, desc: "Meta, banlist, cartas rotas" },
  { value: "GENERAL", label: "GENERAL", icon: PenLine, desc: "Estrategias, crónicas, lo que sea" },
];

export default function NewPostPage() {
  const router = useRouter();
  const dialog = useDialog();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [preview, setPreview] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<PostForm>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: "",
      content: "",
      type: "GENERAL",
    },
  });

  const content = watch("content") || "";

  const onSubmit = async (data: PostForm) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        const post = await response.json();
        router.push(`/posts/${post.id}`);
        router.refresh();
      } else {
        const body = await response.json().catch(() => null);
        await dialog.alert(body?.error || "Error al crear el post", {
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

  // Simple markdown rendering for preview
  const renderMarkdown = (text: string) => {
    return text
      .replace(/^### (.*$)/gim, "<h3 class='text-lg text-white mb-2'>$1</h3>")
      .replace(/^## (.*$)/gim, "<h2 class='text-xl text-white mb-3'>$1</h2>")
      .replace(/^# (.*$)/gim, "<h1 class='text-2xl text-white mb-4'>$1</h1>")
      .replace(/\*\*(.*?)\*\*/g, "<strong class='font-sans'>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em class='font-sans'>$1</em>")
      .replace(/`(.*?)`/g, "<code class='font-sans bg-zinc-900 px-1 rounded border border-white/10'>$1</code>")
      .replace(/^- (.*$)/gim, "<li class='font-sans ml-4'>$1</li>")
      .replace(/\n\n/g, "</p><p class='font-sans text-zinc-100 leading-relaxed'>")
      .replace(/\n/g, "<br/>");
  };

  return (
    <ViewTransition>
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl text-white">NUEVO POST</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg text-white border-b border-white/10 pb-2">
              INFORMACIÓN
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-2">TÍTULO</label>
                <input
                  {...register("title")}
                  className="input"
                  placeholder="Ej: Análisis de la nueva expansión BT-18"
                />
                {errors.title && (
                  <p className="font-sans text-xs text-rose-400 mt-1">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-2">TIPO</label>
                <div className="grid grid-cols-3 gap-3">
                  {TYPES.map((t) => (
                    <label
                      key={t.value}
                      className="card p-3 text-center cursor-pointer transition-colors has-[:checked]:border-cyan-400/40 has-[:checked]:ring-2 has-[:checked]:ring-cyan-400"
                    >
                      <input
                        type="radio"
                        {...register("type")}
                        value={t.value}
                        className="sr-only"
                      />
                      <p className="text-xs text-cyan-400 mb-1 flex items-center gap-2">
                        <t.icon className="w-4 h-4" />
                        {t.label}
                      </p>
                      <p className="font-sans text-xs text-zinc-400">{t.desc}</p>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg text-white">CONTENIDO (MARKDOWN)</h2>
              <button
                type="button"
                onClick={() => setPreview(!preview)}
                className="btn-secondary text-xs"
              >
                {preview ? "EDITAR" : "VISTA PREVIA"}
              </button>
            </div>

            {!preview && (
              <div className="space-y-2">
                <div className="flex gap-2 font-sans text-xs text-zinc-400 px-2">
                  <kbd className="bg-zinc-900 px-1.5 py-0.5 border border-white/10">#</kbd> Título
                  <kbd className="bg-zinc-900 px-1.5 py-0.5 border border-white/10">##</kbd> Subtítulo
                  <kbd className="bg-zinc-900 px-1.5 py-0.5 border border-white/10">**</kbd> Negrita
                  <kbd className="bg-zinc-900 px-1.5 py-0.5 border border-white/10">*</kbd> Cursiva
                  <kbd className="bg-zinc-900 px-1.5 py-0.5 border border-white/10">`</kbd> Código
                  <kbd className="bg-zinc-900 px-1.5 py-0.5 border border-white/10">-</kbd> Lista
                </div>
                <textarea
                  {...register("content")}
                  className="input min-h-[300px] resize-y font-sans"
                  placeholder="Escribe tu post en Markdown..."
                />
                {errors.content && (
                  <p className="font-sans text-xs text-rose-400">{errors.content.message}</p>
                )}
              </div>
            )}

            {preview && (
              <div
                className="card p-6 min-h-[300px] prose"

                dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
              />
            )}
          </div>

          <button type="submit" className="btn w-full py-4 text-base" disabled={isSubmitting}>
            {isSubmitting ? "PUBLICANDO..." : "PUBLICAR POST"}
          </button>
        </form>
      </div>
    </ViewTransition>
  );
}