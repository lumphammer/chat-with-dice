import { getWorkerConfig } from "../configHelpers/getWorkerConfig";
import crypto from "node:crypto";
import path from "node:path";

const HMAC_TRIM_LENGTH = 16;
const D1_ROOT_DIR = ".cloudflare/state/v3/d1/miniflare-D1DatabaseObject";
// see https://github.com/cloudflare/workers-sdk/blob/f671934de19985285453af15f396b228b4a0858b/packages/miniflare/src/plugins/d1/index.ts#L133
const UNIQUE_KEY = "miniflare-D1DatabaseObject";

// copied from https://github.com/cloudflare/workers-sdk/blob/f671934de19985285453af15f396b228b4a0858b/packages/miniflare/src/plugins/shared/index.ts#L266
function durableObjectNamespaceIdFromName(uniqueKey: string, name: string) {
  const key = crypto.createHash("sha256").update(uniqueKey).digest();
  const nameHmac = crypto
    .createHmac("sha256", key)
    .update(name)
    .digest()
    .subarray(0, HMAC_TRIM_LENGTH);
  const hmac = crypto
    .createHmac("sha256", key)
    .update(nameHmac)
    .digest()
    .subarray(0, HMAC_TRIM_LENGTH);
  return Buffer.concat([nameHmac, hmac]).toString("hex");
}

export function getLocalPathForD1Binding(binding: string) {
  const databaseId = getIdForD1Binding(binding);
  const namespaceId = durableObjectNamespaceIdFromName(UNIQUE_KEY, databaseId);
  const sqlitePath = path.join(D1_ROOT_DIR, `${namespaceId}.sqlite`);
  return sqlitePath;
}

export function getIdForD1Binding(binding: string, env?: string) {
  const config = getWorkerConfig(env).env?.[binding];
  if (!config || config.type !== "d1" || config.id === undefined) {
    throw new Error(`No D1 binding with an id called ${binding}`);
  }
  return config.id;
}
