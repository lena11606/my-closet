"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

function getInitials(user: {
  email?: string;
  user_metadata?: Record<string, unknown>;
}) {
  const metadata = user.user_metadata ?? {};
  const firstName = typeof metadata.first_name === "string" ? metadata.first_name : "";
  const lastName = typeof metadata.last_name === "string" ? metadata.last_name : "";
  const fullName = typeof metadata.full_name === "string" ? metadata.full_name : "";
  const name = typeof metadata.name === "string" ? metadata.name : "";

  if (firstName || lastName) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.trim().toUpperCase();
  }

  const fromFullName = (fullName || name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (fromFullName.length > 0) {
    return fromFullName.map((part) => part.charAt(0)).join("").toUpperCase();
  }

  return (user.email?.trim().charAt(0) || "M").toUpperCase();
}

export default function AccountMenu() {
  const [initials, setInitials] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) setInitials(getInitials(data.user));
    });

    function handleOutsideClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      active = false;
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  if (!initials) {
    return (
      <Link
        href="/login"
        aria-label="Sign in"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#344552] bg-[#F7F5EE] text-sm"
      >
        <span aria-hidden="true">•</span>
      </Link>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Open account menu"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#344552] bg-[#344552] text-xs font-semibold text-[#F7F5EE]"
      >
        {initials}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-20 w-44 rounded-sm border border-[#A6B7C5] bg-[#F7F5EE] p-2 shadow-lg">
          <Link
            href="/inventory"
            onClick={() => setOpen(false)}
            className="block rounded px-3 py-2 text-sm hover:bg-[#DCE7F0]"
          >
            My wardrobe
          </Link>
          <Link
            href="/cutouts"
            onClick={() => setOpen(false)}
            className="block rounded px-3 py-2 text-sm hover:bg-[#DCE7F0]"
          >
            Garment cutouts
          </Link>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full rounded px-3 py-2 text-left text-sm text-[#663540] hover:bg-[#DCE7F0]"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
