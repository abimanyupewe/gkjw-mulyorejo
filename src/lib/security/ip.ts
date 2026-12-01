import { hashValue } from "./hash";

export { maskIp } from "./ip-format";

export function hashIp(ip: string | null): string | null {
  return ip ? hashValue(ip) : null;
}
