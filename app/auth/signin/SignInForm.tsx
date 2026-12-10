"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authErrorMessage } from "@/lib/auth-errors";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const error = searchParams.get("error");
  const errorCode = searchParams.get("code");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFormError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setIsLoading(false);

    if (result?.error) {
      setFormError(authErrorMessage(result.error, result.code));
    } else {
      router.push(callbackUrl);
      router.refresh();
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="card text-center mb-8">
        <h1 className="text-2xl text-white mb-2">INICIAR SESIÓN</h1>
        <p className="font-sans text-zinc-400">
          Accede a tu cuenta de DigiDestined
        </p>
      </div>

      {error && (
        <div className="card mb-6 text-center">
          <p className="font-sans text-rose-400">
            {authErrorMessage(error, errorCode)}
          </p>
        </div>
      )}

      {formError && (
        <div className="card mb-6 text-center">
          <p className="font-sans text-rose-400">{formError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card space-y-6">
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
            placeholder="••••••••"
            required
            minLength={6}
            autoComplete="current-password"
            disabled={isLoading}
          />
        </div>

        <button
          type="submit"
          className="btn w-full text-sm"
          disabled={isLoading}
        >
          {isLoading ? "ACCEDIENDO..." : "ENTRAR"}
        </button>
      </form>

      <p className="font-sans text-xs text-zinc-400 text-center mt-6">
        ¿No tienes cuenta?{" "}
        <Link href="/auth/signup" className="text-cyan-400 hover:text-white underline">
          REGÍSTRATE
        </Link>
      </p>

      <Link href="/" className="block text-center mt-4">
        <span className="text-xs text-zinc-400 hover:text-white transition-colors">
          ← VOLVER AL INICIO
        </span>
      </Link>
    </div>
  );
}