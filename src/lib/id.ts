import { v4 as uuidv4 } from "uuid";

export function newId(prefix?: string): string {
  const id = uuidv4();
  return prefix ? `${prefix}_${id.slice(0, 8)}` : id;
}

export function nowIso(): string {
  return new Date().toISOString();
}
