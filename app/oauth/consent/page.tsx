import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const instant = false;

export default async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string }>;
}) {
  const { authorization_id: authorizationId } = await searchParams;

  if (!authorizationId) {
    return (
      <main className="min-h-screen bg-[#DCE7F0] px-6 py-16 text-[#292D31]">
        <div className="mx-auto max-w-lg rounded-sm border border-[#A6B7C5] bg-[#F7F5EE] p-8">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">
            OAuth authorization
          </p>
          <h1 className="mt-3 font-serif text-3xl">Invalid authorization request</h1>
          <p className="mt-3 text-sm text-[#344552]">
            No authorization ID was provided. Start the sign-in process from the third-party application.
          </p>
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims) {
    const currentPath = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
    redirect(`/login?redirect=${encodeURIComponent(currentPath)}`);
  }

  const { data: authorization, error } =
    await supabase.auth.oauth.getAuthorizationDetails(authorizationId);

  if (error || !authorization) {
    return (
      <main className="min-h-screen bg-[#DCE7F0] px-6 py-16 text-[#292D31]">
        <div className="mx-auto max-w-lg rounded-sm border border-[#A6B7C5] bg-[#F7F5EE] p-8">
          <h1 className="font-serif text-3xl">Authorization unavailable</h1>
          <p className="mt-3 text-sm text-[#344552]">
            {error?.message || "The authorization request is invalid or has expired."}
          </p>
        </div>
      </main>
    );
  }

  if (!("authorization_id" in authorization)) {
    redirect(authorization.redirect_url);
  }

  const scopes = authorization.scope
    ?.trim()
    .split(/\s+/)
    .filter(Boolean) ?? [];

  return (
    <main className="min-h-screen bg-[#DCE7F0] px-6 py-16 text-[#292D31]">
      <section className="mx-auto max-w-lg rounded-sm border border-[#A6B7C5] bg-[#F7F5EE] p-8 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">
          my closet authorization
        </p>
        <h1 className="mt-3 font-serif text-4xl">
          Allow {authorization.client.name} to access your account?
        </h1>

        <div className="mt-6 border-y border-[#DCD8D2] py-5">
          <p className="text-sm">
            <strong>Application:</strong> {authorization.client.name}
          </p>
          <p className="mt-2 break-all text-sm text-[#344552]">
            <strong>Redirect URI:</strong> {authorization.redirect_uri}
          </p>

          {scopes.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-semibold">Requested permissions</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#344552]">
                {scopes.map((scope) => (
                  <li key={scope}>{scope}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <form action="/api/oauth/decision" method="post" className="mt-6 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="authorization_id" value={authorizationId} />
          <button
            type="submit"
            name="decision"
            value="deny"
            className="rounded border border-[#A6B7C5] px-4 py-3 text-sm font-medium"
          >
            Deny
          </button>
          <button
            type="submit"
            name="decision"
            value="approve"
            className="rounded bg-[#344552] px-4 py-3 text-sm font-medium text-[#F7F5EE]"
          >
            Approve
          </button>
        </form>
      </section>
    </main>
  );
}
