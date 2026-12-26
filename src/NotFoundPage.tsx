import { useNavigate } from "react-router-dom";
import { Compass, Home } from "lucide-react";
import { useAuth } from "./core/auth/useAuth";
import { Button } from "./core/ui/primitives/button";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { session } = useAuth();

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center px-4 py-10 text-center">
      <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Compass className="size-8" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold tracking-widest text-muted-foreground">404</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Button className="mt-5" onClick={() => navigate(session ? "/dashboard" : "/signin")}>
        <Home aria-hidden="true" />
        {session ? "Back to Dashboard" : "Go to Sign In"}
      </Button>
    </div>
  );
}
