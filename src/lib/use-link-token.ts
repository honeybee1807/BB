// Reads the one-time code after the # in an invite or reset link. Only the browser ever sees it,
// because the part after the # is never sent to the server or written to its logs.
import { useSyncExternalStore } from "react";

const subscribe = (change: () => void) => {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
};

// null while the page is still loading, "" when the link has no code.
export function useLinkToken(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => null,
  );
}
