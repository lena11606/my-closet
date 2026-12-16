import { NextResponse } from "next/server";

function absoluteImageUrl(value: string, pageUrl: URL) {
  try {
    return new URL(value, pageUrl).toString();
  } catch {
    return null;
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

  try {
    const response = await fetch(pageUrl.toString(), {
      redirect: "follow",
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; ClosetNotes/1.0)",
        accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "This product page didn’t allow us to find its photo." },
        { status: 422 },
      );
    }

    const html = await response.text();

    const metaPatterns = [
      /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)['"]/gi,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/gi,
    ];

    let imageUrl: string | null = null;

    for (const pattern of metaPatterns) {
      const match = pattern.exec(html);
      if (match?.[1]) {
        imageUrl = absoluteImageUrl(match[1].replaceAll("&amp;", "&"), pageUrl);
        if (imageUrl) break;
      }
    }

    if (!imageUrl) {
      return NextResponse.json(
        { error: "No product photo was found. Try uploading or pasting a photo link." },
        { status: 404 },
      );
    }

    return NextResponse.json({ imageUrl });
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
