import { useRouteError } from "react-router-dom";
import { getErrorMessage } from "../core/errors/toAppError";

export function RouteErrorPage() {
  const error = useRouteError();
  const message = getErrorMessage(error, "An unexpected error occurred while loading this page.");

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        padding: "24px",
        textAlign: "center",
        fontFamily: "system-ui, sans-serif",
        background: "#f5f7fa",
        color: "#1a202c",
      }}
    >
      <h1 style={{ margin: 0, fontSize: "24px" }}>Something went wrong</h1>
      <p style={{ margin: 0, color: "#4a5568", maxWidth: "480px" }}>{message}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{
          marginTop: "8px",
          padding: "10px 20px",
          borderRadius: "8px",
          border: "none",
          background: "linear-gradient(90deg, #0f4866 0%, #6d3aa7 100%)",
          color: "white",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Reload app
      </button>
    </div>
  );
}
