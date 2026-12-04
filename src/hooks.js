import { useEffect, useState } from "react";

// Returns the current URL hash (without "#") and re-renders when it changes.
// This is the tiny router: "" = scanner, "history", or "share=...".
export function useHash() {
  const [hash, setHash] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const onChange = () => setHash(location.hash.slice(1));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}
