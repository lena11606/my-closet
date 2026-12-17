import { NextResponse } from "next/server";

function absoluteImageUrl(value: string, pageUrl: URL) {
  try {
    return new URL(value, pageUrl).toString();
  } catch {
    return null;
  }
}

function uniqueImageUrls(values: Array<string | null>, pageUrl: URL) {
  const seen = new Set<string>();
  const images: string[] = [];

  for (const value of values) {
    if (!value) continue;
    const absoluteUrl = absoluteImageUrl(value.trim().replaceAll("&amp;", "&"), pageUrl);
    if (!absoluteUrl) continue;

    const url = new URL(absoluteUrl);
    if (!["http:", "https:"].includes(url.protocol)) continue;
    if (!isLikelyProductImage(url.toString())) continue;

    // Shopify and other CDNs often expose the same photo at multiple widths.
    url.searchParams.delete("width");
    url.searchParams.delete("w");
    url.searchParams.delete("height");
    url.searchParams.delete("h");

    const normalized = url.toString();
    if (seen.has(normalized)) continue;

    seen.add(normalized);
    images.push(normalized);
    if (images.length >= 30) break;
  }

  return images;
}

function isLikelyProductImage(value: string) {
  const candidate = value.toLowerCase().split("?")[0];

  const rejected = [
    "logo", "icon", "favicon", "sprite", "avatar", "placeholder", "blank", "spinner",
    "loading", "banner", "header", "footer", "payment", "paypal", "applepay", "googlepay",
    "trustpilot", "badge", "seal", "social", "instagram", "facebook", "twitter", "pinterest",
    "swatch", "color-chip", "colorchip", "colour-chip", "colourchip", "gradient", "checker",
    "circle", "roundel", "wishlist", "heart", "cart", "bag", "account", "search", "menu",
  ];

  if (rejected.some((term) => candidate.includes(term))) return false;
  if (/\.(gif|svg|ico)(?:$|\?)/i.test(candidate)) return false;
  if (!/\.(jpg|jpeg|png|webp|avif)(?:$|\?|\/)/i.test(candidate)) {
    // Many storefront CDNs use extensionless image routes.
    if (!/cdn|image|media|product|shop|upload/i.test(candidate)) return false;
  }

  return true;
}

async function fetchShopifyGallery(pageUrl: URL) {
  const productMatch = pageUrl.pathname.match(/\/products\/([^/]+)/i);
  if (!productMatch) return [];

  const handle = decodeURIComponent(productMatch[1]);
  const endpoint = new URL(`/products/${encodeURIComponent(handle)}.js`, pageUrl.origin);

  try {
    const response = await fetch(endpoint, {
      redirect: "follow",
      headers: { "user-agent": "Mozilla/5.0 (compatible; ClosetNotes/1.0)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];

    const product = await response.json() as { images?: unknown[] };
    return Array.isArray(product.images)
      ? product.images.filter((image): image is string => typeof image === "string")
      : [];
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  const requestedUrl = new URL(request.url).searchParams.get("url")?.trim();

  if (!requestedUrl) {
    return NextResponse.json({ error: "A product URL is required." }, { status: 400 });
  }

  let pageUrl: URL;
  try {
    pageUrl = new URL(requestedUrl);
  } catch {
    return NextResponse.json({ error: "Enter a valid product URL." }, { status: 400 });
  }

  if (!["http:", "https:"].includes(pageUrl.protocol)) {
    return NextResponse.json({ error: "Only HTTP or HTTPS product URLs are supported." }, { status: 400 });
  }

  if (["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(pageUrl.hostname)) {
    return NextResponse.json({ error: "Local URLs cannot be checked for product images." }, { status: 400 });
  }

  if (/\.(jpg|jpeg|png|webp|avif)(?:$|\?)/i.test(pageUrl.pathname + pageUrl.search) && isLikelyProductImage(pageUrl.toString())) {
    return NextResponse.json({ imageUrls: [pageUrl.toString()], imageUrl: pageUrl.toString() });
  }

  try {
    const response = await fetch(pageUrl.toString(), {
      redirect: "follow",
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; ClosetNotes/1.0)",
        accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(10000),
    });

    const shopifyCandidates = await fetchShopifyGallery(pageUrl);

    if (!response.ok && shopifyCandidates.length === 0) {
      return NextResponse.json(
        { error: "This store blocks automatic photo lookup. Upload a photo or paste a direct product image link." },
        { status: 422 },
      );
    }

    const html = response.ok ? await response.text() : "";
    const found: Array<string | null> = [...shopifyCandidates];

    const metaPattern = /<meta[^>]+(?:property|name)=["']([^"']+)["'][^>]+content=["']([^"']+)["'][^>]*>/gi;
    for (const match of html.matchAll(metaPattern)) {
      if (/^(og:image|twitter:image|og:image:url)$/i.test(match[1])) found.push(match[2]);
    }

    const reverseMetaPattern = /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']([^"']+)["'][^>]*>/gi;
    for (const match of html.matchAll(reverseMetaPattern)) {
      if (/^(og:image|twitter:image|og:image:url)$/i.test(match[2])) found.push(match[1]);
    }

    for (const script of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const parsed = JSON.parse(script[1]);
        const records = Array.isArray(parsed) ? parsed : [parsed];
        for (const record of records) {
          const candidates = [record?.image, record?.thumbnailUrl, record?.image?.url, ...(Array.isArray(record?.image) ? record.image : [])];
          found.push(...candidates.map((candidate) => typeof candidate === "string" ? candidate : null));
        }
      } catch {
        // Some retailers embed JSON-LD with trailing or unusual formatting.
      }
    }

    const imagePattern = /<img\b[^>]*>/gi;
    for (const match of html.matchAll(imagePattern)) {
      const tag = match[0];
      const altMatch = tag.match(/\balt=["']([^"']*)["']/i);
      const alt = altMatch?.[1]?.toLowerCase().trim() || "";
      const contextMatch = tag.match(/\b(?:class|id|data-testid)=["']([^"']*)["']/i);
      const context = contextMatch?.[1]?.toLowerCase() || "";

      const rejectedAlt = /logo|icon|payment|social|banner|header|footer|badge|placeholder|swatch|color/i.test(alt);
      const likelyProduct = /product|gallery|media|model|item|image|zoom|main/.test(`${alt} ${context}`);
      if (rejectedAlt || !likelyProduct) continue;

      const sourcePattern = /(?:src|data-src|data-original|data-lazy|data-image)=["']([^"']+)["']/gi;
      for (const source of tag.matchAll(sourcePattern)) found.push(source[1]);

      const srcsetMatch = tag.match(/\bsrcset=["']([^"']+)["']/i);
      if (srcsetMatch) {
        for (const entry of srcsetMatch[1].split(",")) {
          found.push(entry.trim().split(/\s+/)[0]);
        }
      }
    }

    let imageUrls = uniqueImageUrls(found, pageUrl);

    if (imageUrls.length === 0) {
      const shopifyCandidates = await fetchShopifyGallery(pageUrl);
      imageUrls = uniqueImageUrls(shopifyCandidates, pageUrl);
    }

    if (imageUrls.length === 0) {
      return NextResponse.json(
        { error: "No product photo was found. Try uploading or pasting a photo link." },
        { status: 404 },
      );
    }

    return NextResponse.json({ imageUrls, imageUrl: imageUrls[0] });
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      {
        error: timeout
          ? "That product page took too long to respond. Try again or use a photo from your device."
          : "We couldn’t reach that product page. Try again or use a photo from your device.",
      },
      { status: 502 },
    );
  }
}
