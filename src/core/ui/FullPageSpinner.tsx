import { Spinner } from "./primitives/spinner";

export function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner className="size-7 text-primary" />
    </div>
  );
}
