import { isIP } from "node:net";

export function maskIp(ip: string | null): string | null {
  if (!ip) {
    return null;
  }

  const version = isIP(ip);

  if (version === 4) {
    const parts = ip.split(".");

    return `${parts[0]}.${parts[1]}.xxx.xxx`;
  }

  if (version === 6) {
    const parts = ip.split(":").filter(Boolean);

    return `${parts.slice(0, 4).join(":")}::`;
  }

  return null;
}
