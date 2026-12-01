import { createHmac } from "node:crypto";
import { env } from "@/lib/env";

export function hashValue(value: string): string {
  return createHmac("sha256", env.IP_HASH_SECRET).update(value).digest("hex");
}
