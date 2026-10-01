import { useEffect, useState } from "react";

/** Matches the chips in the tracker sidebar. P00, P0, and P1 share one running app. */
export const PROTOTYPE_EDITIONS = ["P00", "P0", "P1"] as const;

export type PrototypeEdition = (typeof PROTOTYPE_EDITIONS)[number];

const STORAGE_KEY = "prior-auth:prototype-version";
const EDITION_EVENT = "prior-auth:prototype-version";

function loadEdition(): PrototypeEdition {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return PROTOTYPE_EDITIONS.includes(stored as PrototypeEdition) ? (stored as PrototypeEdition) : "P00";
  } catch {
    return "P00";
  }
}

/** The sidebar chips write this key. The chart reads it so a version can diverge without a reload. */
export function usePrototypeEdition(): PrototypeEdition {
  const [edition, setEdition] = useState<PrototypeEdition>(loadEdition);

  useEffect(() => {
    function sync(event: Event) {
      const next = (event as CustomEvent<PrototypeEdition>).detail;
      setEdition(PROTOTYPE_EDITIONS.includes(next) ? next : loadEdition());
    }
    window.addEventListener(EDITION_EVENT, sync);
    return () => window.removeEventListener(EDITION_EVENT, sync);
  }, []);

  return edition;
}
