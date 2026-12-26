export const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([\da-f]+);/gi, (_, n) =>
      String.fromCodePoint(parseInt(n, 16)),
    );
export async function get(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { "user-agent": "VentureSignal/2.0 RSS Reader" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}
