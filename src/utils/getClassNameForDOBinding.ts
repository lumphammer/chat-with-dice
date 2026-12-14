import { getWorkerConfig } from "../../configHelpers/getWorkerConfig";

export function getClassNameForDOBinding(binding: string, env?: string) {
  const config = getWorkerConfig(env).env?.[binding];
  if (!config || config.type !== "durable-object") {
    throw new Error(`No Durable Object binding called ${binding}`);
  }
  return config.exportName;
}
