export function getApiBaseUrl(): string {
  return import.meta.env.VITE_API_URL?.trim() || "/api/v1";
}

export function getWebSocketUrl(): string {
  const override = import.meta.env.VITE_WS_URL?.trim();
  const url = new URL(override || getApiBaseUrl(), window.location.origin);

  if (!override) {
    url.pathname = `${url.pathname.replace(/\/+$/, "")}/ws`;
    url.search = "";
    url.hash = "";
  }

  if (url.protocol === "https:") url.protocol = "wss:";
  if (url.protocol === "http:") url.protocol = "ws:";
  return url.href;
}
