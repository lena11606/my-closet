import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

function responseError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return responseError("Cutout setup is incomplete.", 500);
  }

  const accessToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!accessToken) return responseError("Please sign in again.", 401);

  let body: { itemId?: string };
  try {
    body = await request.json();
  } catch {
    return responseError("The cutout request could not be read.");
  }

  if (!body.itemId) return responseError("A clothing item is required.");

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(accessToken);

  if (authError || !user) return responseError("Please sign in again.", 401);

  const { data: item, error: itemError } = await supabase
    .from("clothing_items")
    .select("id, brand, type, subcategory, color, image_url")
    .eq("id", body.itemId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (itemError || !item) return responseError("We couldn’t find that clothing item.", 404);
  if (!item.image_url) return responseError("Add a photo to this item before removing the background.");

  const sourceResponse = await fetch(item.image_url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; ClosetNotes/1.0)" },
    signal: AbortSignal.timeout(15000),
  });

  if (!sourceResponse.ok) {
    return responseError("The original photo could not be opened. Try uploading the photo again.", 422);
  }

  const sourceBlob = await sourceResponse.blob();
  if (!sourceBlob.type.startsWith("image/")) {
    return responseError("The original photo is not a supported image.", 422);
  }

  const description = [item.brand, item.subcategory || item.type, item.color]
    .filter(Boolean)
    .join(" · ");

  const removeBgKey = process.env.REMOVEBG_API_KEY || process.env.BACKGROUND_REMOVAL_API_KEY;
  const hfKey = process.env.HUGGINGFACE_API_KEY;

  let cutoutResponse: Response | null = null;
  let provider = "";

  if (removeBgKey) {
    const form = new FormData();
    form.append("image_file", new Blob([await sourceBlob.arrayBuffer()], { type: sourceBlob.type }), "source-image");
    form.append("size", "auto");
    form.append("format", "png");
    form.append("type", "product");

    cutoutResponse = await fetch("https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: {
        "X-Api-Key": removeBgKey,
        "X-Description": description,
        "X-Item-Description": description,
      },
      body: form,
      signal: AbortSignal.timeout(60000),
    });
    provider = "remove.bg";
  } else if (hfKey) {
    cutoutResponse = await fetch("https://router.huggingface.co/hf-inference/models/briaai/RMBG-1.4", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfKey}`,
        "Content-Type": sourceBlob.type || "application/octet-stream",
        "X-Item-Description": description,
      },
      body: await sourceBlob.arrayBuffer(),
      signal: AbortSignal.timeout(60000),
    });
    provider = "huggingface-bria-rmbg";
  } else {
    return responseError("AI background removal is not configured yet.", 503);
  }

  if (!cutoutResponse.ok) {
    const details = await cutoutResponse.text();
    console.error("Background removal failed", cutoutResponse.status, details);
    return responseError("The background could not be removed. Try again in a moment.", 502);
  }

  const pngBlob = await cutoutResponse.blob();
  if (!pngBlob.type.includes("png") && !pngBlob.type.includes("octet-stream")) {
    return responseError("The provider did not return a PNG cutout.", 502);
  }

  const png = new Blob([await pngBlob.arrayBuffer()], { type: "image/png" });
  const headers = new Headers();
  headers.set("Content-Type", "image/png");
  headers.set("Content-Disposition", `inline; filename="${body.itemId}-cutout.png"`);
  headers.set("X-Cutout-Description", description);
  headers.set("X-Cutout-Provider", provider);

  return new Response(png, { status: 200, headers });
}
