import { useRouteError } from "react-router-dom";
import { FatalError } from "../core/errors/FatalError";
import { getErrorMessage } from "../core/errors/toAppError";

export function RouteErrorPage() {
  const error = useRouteError();
  return (
    <FatalError
      message={getErrorMessage(error, "An unexpected error occurred while loading this page.")}
    />
  );
}
