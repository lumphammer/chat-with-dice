import cloudflareConfig from "../cloudflare.config";
import type { WorkerConfig } from "cf/config";

/**
 * Evaluate `cloudflare.config.ts` for the given environment (`undefined` means
 * production) and return the Worker config.
 */
export function getWorkerConfig(env?: string): WorkerConfig {
  return cloudflareConfig({ isPreview: false, mode: env ?? "production" })
    .worker;
}
