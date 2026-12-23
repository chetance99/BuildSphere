import { useEffect, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";

/**
 * Renders a full-screen overlay when the device has no internet connection.
 * Auto-dismisses when connectivity is restored.
 */
export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);

    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "linear-gradient(135deg, #0f4866 0%, #6d3aa7 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "20px",
        padding: "32px",
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: "88px",
          height: "88px",
          borderRadius: "50%",
          background: "rgba(255,255,255,0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          animation: "pulse 2s ease-in-out infinite",
        }}
      >
        <WifiOff size={40} color="white" />
      </div>

      <div>
        <p
          style={{
            color: "white",
            fontSize: "22px",
            fontWeight: "700",
            margin: "0 0 8px",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          No Internet Connection
        </p>
        <p
          style={{
            color: "rgba(255,255,255,0.75)",
            fontSize: "15px",
            margin: 0,
            lineHeight: 1.5,
            fontFamily: "system-ui, sans-serif",
          }}
        >
          Please enable Wi-Fi or mobile data to continue using BuildSphere.
        </p>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "rgba(255,255,255,0.1)",
          borderRadius: "24px",
          padding: "10px 20px",
          marginTop: "8px",
        }}
      >
        <Wifi size={16} color="rgba(255,255,255,0.6)" />
        <span
          style={{
            color: "rgba(255,255,255,0.6)",
            fontSize: "13px",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          Waiting for connection...
        </span>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1);   opacity: 1; }
          50%       { transform: scale(1.1); opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}
