import type { RequestHandler } from "./$types";

interface IconCandidate {
  url: string;
  priority: number;
}

function parseSizeScore(sizesAttr: string | null): number {
  if (!sizesAttr) return 0;
  const match = sizesAttr.match(/(\d+)x(\d+)/i);
  if (!match) return 0;
  return Math.max(Number(match[1]) || 0, Number(match[2]) || 0);
}

function extractAttr(tag: string, name: string): string | null {
  const regex = new RegExp(
    `${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i"
  );
  const match = tag.match(regex);
  return match ? match[1] ?? match[2] ?? match[3] ?? null : null;
}

async function discoverHtmlIcons(
  domain: string,
  fetchFn: typeof fetch
): Promise<string[]> {
  const baseUrl = `https://${domain}`;
  try {
    const res = await fetchFn(baseUrl, {
      signal: AbortSignal.timeout(4000),
      headers: {
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return [];

    const html = await res.text();
    const headEnd = html.search(/<\/head>/i);
    const head = headEnd > 0 ? html.slice(0, headEnd) : html.slice(0, 32768);

    const linkTags = head.match(/<link\b[^>]*>/gi) ?? [];
    const candidates: IconCandidate[] = [];

    for (const tag of linkTags) {
      const rel = extractAttr(tag, "rel")?.toLowerCase() ?? "";
      if (
        !/\b(icon|apple-touch-icon|apple-touch-icon-precomposed)\b/.test(rel)
      ) {
        continue;
      }

      const href = extractAttr(tag, "href");
      if (!href || href.startsWith("data:")) continue;

      let resolved: string;
      try {
        resolved = new URL(href, baseUrl).href;
      } catch {
        continue;
      }

      const type = extractAttr(tag, "type")?.toLowerCase() ?? "";
      const sizes = extractAttr(tag, "sizes");
      const sizeScore = parseSizeScore(sizes);

      let priority = sizeScore;
      if (type.includes("svg") || /\.svg(\?|$)/i.test(resolved)) {
        priority = 10000;
      } else if (rel.includes("apple-touch-icon")) {
        priority = Math.max(priority, 180) + 500;
      }

      candidates.push({ url: resolved, priority });
    }

    candidates.sort((a, b) => b.priority - a.priority);
    return [...new Set(candidates.map((c) => c.url))];
  } catch {
    return [];
  }
}

export const GET: RequestHandler = async ({ url, fetch }) => {
  const domain = url.searchParams.get("domain")?.trim().toLowerCase();
  if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
    return new Response("Invalid domain", { status: 400 });
  }

  const htmlIcons = await discoverHtmlIcons(domain, fetch);
  const candidates = [
    ...htmlIcons,
    `https://${domain}/apple-touch-icon.png`,
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      domain
    )}&sz=256`,
    `https://${domain}/favicon.ico`,
  ];

  for (const target of [...new Set(candidates)]) {
    try {
      const res = await fetch(target, {
        signal: AbortSignal.timeout(4000),
        headers: {
          Accept: "image/*,*/*;q=0.8",
        },
      });

      if (!res.ok) continue;

      const contentType = res.headers.get("content-type") || "image/png";
      if (!contentType.startsWith("image/")) continue;

      const buffer = await res.arrayBuffer();
      if (buffer.byteLength === 0) continue;

      return new Response(buffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch {
      // Try next candidate
    }
  }

  return new Response("Favicon not found", { status: 404 });
};
