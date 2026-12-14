"use client";

import { useSyncExternalStore } from "react";
import { aiMode, aiModeServer, subscribeAiMode, type AiMode } from "@/lib/ai/client";

/** Current AI transport; re-renders when the demo key is saved or removed (in any tab). */
export function useAiMode(): AiMode {
  return useSyncExternalStore(subscribeAiMode, aiMode, aiModeServer);
}
