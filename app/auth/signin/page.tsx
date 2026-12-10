import { Suspense , ViewTransition} from "react";
import { SignInForm } from "./SignInForm";

export default function SignInPage() {
  return (
    <ViewTransition>
      <div className="flex flex-col flex-1 items-center justify-center px-4 py-12">
        <Suspense fallback={
          <div className="w-full max-w-md">
            <div className="card text-center py-12">
              <div className="text-cyan-400 text-lg animate-pulse">CARGANDO...</div>
            </div>
          </div>
        }>
          <SignInForm />
        </Suspense>
      </div>
    </ViewTransition>
  );
}