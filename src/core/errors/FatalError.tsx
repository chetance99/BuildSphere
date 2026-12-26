import { AlertTriangle } from "lucide-react";
import { Button } from "../ui/primitives/button";

export function FatalError({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="max-w-md text-sm break-words text-muted-foreground">{message}</p>
      <Button type="button" className="mt-2" onClick={() => window.location.reload()}>
        Reload app
      </Button>
    </div>
  );
}
