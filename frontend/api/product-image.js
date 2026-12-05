const stores = new Set(["www.amazon.in", "www.amazon.com", "www.flipkart.com", "www.apple.com", "www.ikea.com"]);

function metadataImage(html, page) {
  for (const tag of html.matchAll(/<meta\b[^>]{0,4096}>/gi)) {
    const attributes = Object.fromEntries(
      [...tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
        .map(([, name, double, single]) => [name.toLowerCase(), double ?? single]),
    );
    if (!["og:image", "og:image:secure_url", "twitter:image"].includes(attributes.property ?? attributes.name)) continue;
    if (!attributes.content) continue;
    try {
      const image = new URL(attributes.content.replaceAll("&amp;", "&"), page);
      if (image.protocol === "https:" && !image.username && !image.password && image.href.length <= 2048) return image.href;
    } catch {
      continue;
    }
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ image: null });
  let page;
  try {
    const value = req.query.url;
    if (typeof value !== "string" || value.length > 2048) throw new Error();
    page = new URL(value);
    if (page.protocol !== "https:" || !stores.has(page.hostname) || page.port || page.username || page.password) throw new Error();
  } catch {
    return res.status(400).json({ image: null });
  }
  try {
    const response = await fetch(page, {
      redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { accept: "text/html" },
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html") || !response.body) {
      return res.status(200).json({ image: null });
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let html = "";
    let size = 0;
    try {
      while (size < 400_000) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        html += decoder.decode(value.subarray(0, Math.max(0, value.byteLength - Math.max(0, size - 400_000))), { stream: true });
        if (/<\/head>/i.test(html)) break;
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    const image = metadataImage(html, page);
    if (image) res.setHeader("Cache-Control", "public, s-maxage=3600");
    return res.status(200).json({ image });
  } catch {
    return res.status(200).json({ image: null });
  }
}
