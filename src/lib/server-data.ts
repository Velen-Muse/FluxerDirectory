import categories from "../../data/categories.json";
import type { ServerRecord } from "../types";

const serverModules = import.meta.glob<ServerRecord>(
  "../../data/servers/*.json",
  { eager: true, import: "default" },
);

export const servers = Object.values(serverModules);
export const serverCategories = categories;

export function newestFirst(records: ServerRecord[]): ServerRecord[] {
  return [...records].sort(
    (first, second) =>
      second.submittedAt.localeCompare(first.submittedAt) ||
      first.name.localeCompare(second.name),
  );
}
