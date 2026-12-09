"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";

/**
 * Modales globales que sustituyen a `window.alert/confirm/prompt`.
 *
 * Uso (solo en componentes cliente):
 *   const dialog = useDialog();
 *   if (!(await dialog.confirm("¿Eliminar?", { danger: true }))) return;
 *   await dialog.alert("Guardado");
 *   const value = await dialog.prompt("Nueva contraseña", { inputType: "password" });
 */

type DialogKind = "confirm" | "alert" | "prompt";

interface ConfirmOptions {
  title?: string;
  danger?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface AlertOptions {
  title?: string;
  danger?: boolean;
  okLabel?: string;
}

interface PromptOptions {
  title?: string;
  placeholder?: string;
  defaultValue?: string;
  inputType?: "text" | "password";
  confirmLabel?: string;
  cancelLabel?: string;
  /** Devuelve un mensaje de error si el valor no es válido (null = válido). */
  validate?: (value: string) => string | null;
}

interface DialogAPI {
  confirm: (message: string, opts?: ConfirmOptions) => Promise<boolean>;
  alert: (message: string, opts?: AlertOptions) => Promise<void>;
  prompt: (message: string, opts?: PromptOptions) => Promise<string | null>;
}

interface DialogConfig {
  kind: DialogKind;
  message: string;
  title: string;
  danger: boolean;
  confirmLabel: string;
  cancelLabel: string;
  placeholder?: string;
  defaultValue?: string;
  inputType: "text" | "password";
  validate?: (value: string) => string | null;
}

const DialogContext = createContext<DialogAPI | null>(null);

export function useDialog(): DialogAPI {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error("useDialog debe usarse dentro de <DialogProvider>");
  }
  return ctx;
}

const GHOST_BUTTON =
  "font-pixel text-xs uppercase px-6 py-3 border-4 border-crt-border text-pixel-gray hover:text-pixel-white hover:border-pixel-gray transition-colors";

export function DialogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DialogConfig | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const resolveRef = useRef<((result: boolean | string | null) => void) | null>(
    null
  );

  const open = useCallback((config: DialogConfig) => {
    return new Promise<boolean | string | null>((resolve) => {
      resolveRef.current = resolve;
      setValue(config.kind === "prompt" ? (config.defaultValue ?? "") : "");
      setError(null);
      setState(config);
    });
  }, []);

  const close = useCallback((result: boolean | string | null) => {
    setState(null);
    const resolve = resolveRef.current;
    resolveRef.current = null;
    resolve?.(result);
  }, []);

  const cancel = useCallback(() => {
    close(state?.kind === "prompt" ? null : false);
  }, [close, state?.kind]);

  const submit = useCallback(() => {
    if (!state) return;
    if (state.kind === "prompt") {
      const validationError = state.validate?.(value) ?? null;
      if (validationError) {
        setError(validationError);
        return;
      }
      close(value);
    } else {
      close(true);
    }
  }, [state, value, close]);

  // Teclado: Esc cancela, Enter acepta (o envía el prompt).
  useEffect(() => {
    if (!state) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      } else if (e.key === "Enter") {
        // Si el foco está en un botón, su activación nativa se encarga
        // (así Enter sobre CANCELAR cancela de verdad).
        const target = e.target as HTMLElement | null;
        if (target?.tagName === "BUTTON") return;
        e.preventDefault();
        submit();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [state, cancel, submit]);

  // Bloquear el scroll del fondo mientras hay un modal abierto.
  useEffect(() => {
    if (!state) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [state]);

  const api = useMemo<DialogAPI>(
    () => ({
      confirm: (message, opts = {}) =>
        open({
          kind: "confirm",
          message,
          title: opts.title ?? "CONFIRMAR",
          danger: opts.danger ?? false,
          confirmLabel: opts.confirmLabel ?? "ACEPTAR",
          cancelLabel: opts.cancelLabel ?? "CANCELAR",
          inputType: "text",
        }) as Promise<boolean>,
      alert: async (message, opts = {}) => {
        await open({
          kind: "alert",
          message,
          title: opts.title ?? "AVISO",
          danger: opts.danger ?? false,
          confirmLabel: opts.okLabel ?? "ACEPTAR",
          cancelLabel: "CANCELAR",
          inputType: "text",
        });
      },
      prompt: (message, opts = {}) =>
        open({
          kind: "prompt",
          message,
          title: opts.title ?? "INTRODUCE UN VALOR",
          danger: false,
          confirmLabel: opts.confirmLabel ?? "ACEPTAR",
          cancelLabel: opts.cancelLabel ?? "CANCELAR",
          placeholder: opts.placeholder,
          defaultValue: opts.defaultValue,
          inputType: opts.inputType ?? "text",
          validate: opts.validate,
        }) as Promise<string | null>,
    }),
    [open]
  );

  return (
    <DialogContext.Provider value={api}>
      {children}
      {state &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) cancel();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={state.title}
              className="pixel-card w-full max-w-md dialog-in"
              style={state.danger ? { borderColor: "#cc5400" } : undefined}
            >
              <h2
                className={`font-pixel text-xs mb-4 ${
                  state.danger ? "text-digimon-orange" : "text-digimon-yellow"
                }`}
              >
                {state.title}
              </h2>
              <p className="font-mono-pixel text-lg text-pixel-white whitespace-pre-line leading-snug">
                {state.message}
              </p>

              {state.kind === "prompt" && (
                <div className="mt-4">
                  <input
                    type={state.inputType}
                    className="pixel-input"
                    placeholder={state.placeholder}
                    value={value}
                    autoFocus
                    onChange={(e) => {
                      setValue(e.target.value);
                      setError(null);
                    }}
                  />
                  {error && (
                    <p
                      className="font-mono-pixel text-sm text-digimon-orange mt-1"
                      role="alert"
                    >
                      {error}
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 mt-6">
                {state.kind !== "alert" && (
                  <button
                    type="button"
                    className={GHOST_BUTTON}
                    onClick={cancel}
                  >
                    {state.cancelLabel}
                  </button>
                )}
                <button
                  type="button"
                  autoFocus={state.kind !== "prompt"}
                  className={
                    state.danger ? "pixel-button-secondary" : "pixel-button"
                  }
                  onClick={submit}
                >
                  {state.confirmLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </DialogContext.Provider>
  );
}
