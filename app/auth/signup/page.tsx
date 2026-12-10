"use client";

import { useState , ViewTransition} from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authErrorMessage } from "@/lib/auth-errors";

export default function SignUpPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (password !== confirmPassword) {
      setFormError("Las contraseñas no coinciden");
      return;
    }

    if (password.length < 6) {
      setFormError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    if (name.length < 2) {
      setFormError("El nombre debe tener al menos 2 caracteres");
      return;
    }

    setIsLoading(true);

    const result = await signIn("credentials", {
      name,
      email,
      password,
      redirect: false,
    });

    setIsLoading(false);

    if (result?.error) {
      setFormError(authErrorMessage(result.error, result.code));
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <ViewTransition>
      <div className="flex flex-col flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="card text-center mb-8">
            <h1 className="text-2xl text-white mb-2">REGISTRARSE</h1>
            <p className="font-sans text-zinc-400">
              Únete al grupo de DigiDestined
            </p>
          </div>

          {formError && (
            <div className="card mb-6 text-center">
              <p className="font-sans text-cyan-400">{formError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="card space-y-6">
            <div>
              <label htmlFor="name" className="text-xs text-zinc-400 block mb-2">
                NOMBRE
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="Tu nombre de DigiDestined"
                required
                autoComplete="name"
                disabled={isLoading}
                maxLength={30}
              />
            </div>

            <div>
              <label htmlFor="email" className="text-xs text-zinc-400 block mb-2">
                EMAIL
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="tu@email.com"
                required
                autoComplete="email"
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="password" className="text-xs text-zinc-400 block mb-2">
                CONTRASEÑA
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="Mínimo 6 caracteres"
                required
                autoComplete="new-password"
                disabled={isLoading}
                minLength={6}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="text-xs text-zinc-400 block mb-2">
                CONFIRMAR CONTRASEÑA
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input"
                placeholder="Repite la contraseña"
                required
                autoComplete="new-password"
                disabled={isLoading}
              />
            </div>

            <button
              type="submit"
              className="btn-secondary w-full text-sm"
              disabled={isLoading}
            >
              {isLoading ? "CREANDO CUENTA..." : "CREAR CUENTA"}
            </button>
          </form>

          <p className="font-sans text-xs text-zinc-400 text-center mt-6">
            ¿Ya tienes cuenta?{" "}
            <Link href="/auth/signin" className="text-cyan-400 hover:text-cyan-300 underline">
              INICIA SESIÓN
            </Link>
          </p>

          <Link href="/" className="block text-center mt-4">
            <span className="text-xs text-zinc-400 hover:text-white transition-colors">
              ← VOLVER AL INICIO
            </span>
          </Link>
        </div>
      </div>
    </ViewTransition>
  );
}