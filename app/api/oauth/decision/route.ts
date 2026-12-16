import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const formData = await request.formData();
  const decision = formData.get("decision")?.toString();
  const authorizationId = formData.get("authorization_id")?.toString();

  if (!authorizationId) {
    return NextResponse.json({ error: "Missing authorization_id" }, { status: 400 });
  }

  if (decision !== "approve" && decision !== "deny") {
    return NextResponse.json({ error: "Invalid OAuth decision" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims) {
    const returnPath = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
    const loginUrl = new URL(request.url);
    loginUrl.pathname = "/login";
    loginUrl.search = `?redirect=${encodeURIComponent(returnPath)}`;
    return NextResponse.redirect(loginUrl);
  }

  const result =
    decision === "approve"
      ? await supabase.auth.oauth.approveAuthorization(authorizationId)
      : await supabase.auth.oauth.denyAuthorization(authorizationId);

  if (result.error) {
    return NextResponse.json({ error: result.error.message }, { status: 400 });
  }

  return NextResponse.redirect(result.data.redirect_url);
}
