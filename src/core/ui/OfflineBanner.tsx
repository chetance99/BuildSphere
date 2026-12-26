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
      role="alert"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center gap-5 bg-background p-8 text-center"
    >
      <div className="flex size-20 animate-pulse items-center justify-center rounded-full bg-accent text-accent-foreground">
        <WifiOff className="size-9" aria-hidden="true" />
      </div>
      <div>
        <p className="text-xl font-semibold">No Internet Connection</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Please enable Wi-Fi or mobile data to continue using BuildSphere.
        </p>
      </div>
      <div className="flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 text-xs text-muted-foreground">
        <Wifi className="size-4" aria-hidden="true" />
        Waiting for connection...
      </div>
    </div>
  );
}
