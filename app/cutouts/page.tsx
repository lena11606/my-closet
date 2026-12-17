"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AccountMenu from "@/app/account-menu";
import { supabase } from "@/lib/supabase";

type GarmentCutout = {
  id: string;
  created_at: string;
  cutout_url: string;
  description: string | null;
  item: {
    id: string;
    brand: string;
    type: string;
    subcategory: string | null;
    color: string | null;
  } | {
    id: string;
    brand: string;
    type: string;
    subcategory: string | null;
    color: string | null;
  }[] | null;
};

export default function CutoutsPage() {
  const [cutouts, setCutouts] = useState<GarmentCutout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCutouts() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (active) {
          setError("Sign in to view your garment cutouts.");
          setLoading(false);
        }
        return;
      }

      const { data, error: queryError } = await supabase
        .from("garment_cutouts")
        .select("id, created_at, cutout_url, description, item:clothing_items(id, brand, type, subcategory, color)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!active) return;
      if (queryError) {
        setError("Cutouts could not be loaded. Check that the latest Supabase setup has been applied.");
      } else {
        setCutouts((data ?? []) as GarmentCutout[]);
      }
      setLoading(false);
    }

    loadCutouts();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#DCE7F0] text-[#292D31]">
      <header className="border-b border-[#A6B7C5]/60 bg-[#F7F5EE]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="font-serif text-xl font-semibold italic">my closet</Link>
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/" className="hidden text-[#344552] sm:inline">Today</Link>
            <Link href="/inventory" className="text-[#344552]">Wardrobe</Link>
            <Link href="/cutouts" className="font-medium underline underline-offset-4">Cutouts</Link>
            <AccountMenu />
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">Reusable item artwork</p>
            <h1 className="font-serif text-4xl">Garment cutouts</h1>
            <p className="mt-2 text-sm text-[#344552]">{cutouts.length} {cutouts.length === 1 ? "cutout" : "cutouts"}</p>
          </div>
          <Link href="/inventory" className="text-sm underline underline-offset-4">Back to wardrobe</Link>
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-[#344552]/70">Loading cutouts…</p>
        ) : error ? (
          <p role="alert" className="border-y border-[#663540]/30 py-8 text-sm text-[#663540]">{error}</p>
        ) : cutouts.length === 0 ? (
          <div className="border-y border-[#A6B7C5] py-16 text-center">
            <p className="font-serif text-2xl">No cutouts yet.</p>
            <p className="mt-2 text-sm text-[#344552]">Create one from a photographed item in your wardrobe.</p>
            <Link href="/inventory" className="mt-4 inline-block text-sm underline underline-offset-4">Open wardrobe</Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 min-[560px]:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {cutouts.map((cutout) => {
              const item = Array.isArray(cutout.item) ? cutout.item[0] : cutout.item;
              return (
              <li key={cutout.id} className="overflow-hidden rounded-sm border border-[#A6B7C5] bg-[#F7F5EE]">
                <div
                  className="aspect-[3/4] overflow-hidden p-3"
                  style={{
                    backgroundColor: "#f7f5ee",
                    backgroundImage: "linear-gradient(45deg, #dcd8d2 25%, transparent 25%), linear-gradient(-45deg, #dcd8d2 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #dcd8d2 75%), linear-gradient(-45deg, transparent 75%, #dcd8d2 75%)",
                    backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
                    backgroundSize: "16px 16px",
                  }}
                >
                  <img src={cutout.cutout_url} alt={`${item?.brand || "Garment"} transparent cutout`} className="h-full w-full object-contain" />
                </div>
                <div className="border-t border-[#A6B7C5]/60 p-3">
                  <p className="font-medium">{item ? `${item.brand} ${item.subcategory || item.type}` : "Item no longer available"}</p>
                  {item?.color && <p className="mt-1 text-sm text-[#344552]/80">{item.color}</p>}
                  {cutout.description && <p className="mt-2 text-xs text-[#344552]/70">{cutout.description}</p>}
                  <p className="mt-2 text-xs text-[#344552]/60">Created {new Date(cutout.created_at).toLocaleDateString()}</p>
                </div>
              </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
