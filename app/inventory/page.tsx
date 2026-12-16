"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

type ClothingItem = {
  id: string;
  brand: string;
  type: string;
  size: string;
  color: string;
  link: string;
};

export default function InventoryPage() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [brand, setBrand] = useState("");
  const [type, setType] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function loadItems() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { data, error } = await supabase
      .from("clothing_items")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      setMessage({
        type: "error",
        text:
          error.code === "42703" || error.message.includes("user_id")
            ? "Inventory setup is incomplete. Run the SQL in supabase-auth.sql in Supabase, then refresh."
            : `Could not load inventory: ${error.message}`,
      });
      setLoading(false);
      return;
    }

    setItems(data as ClothingItem[]);
    setLoading(false);
  }

  useEffect(() => {
    // Loading from Supabase is an external synchronization.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadItems();
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [drawerOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!brand.trim() || !type.trim() || !size.trim()) {
      alert("Brand, Type, and Size are required.");
      return;
    }

    setSubmitting(true);
    setMessage(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSubmitting(false);
      setMessage({ type: "error", text: "Please sign in again before adding items." });
      return;
    }

    const { error } = await supabase
      .from("clothing_items")
      .insert({ brand, type, size, color, link, user_id: user.id });

    setSubmitting(false);

    if (error) {
      console.error(error);
      const setupIssue =
        error.code === "42703" ||
        error.code === "PGRST204" ||
        error.message.includes("user_id");
      setMessage({
        type: "error",
        text: setupIssue
          ? "Inventory setup is incomplete. Run supabase-auth.sql in the Supabase SQL Editor, then refresh."
          : `Could not add item: ${error.message}`,
      });
      return;
    }

    setBrand("");
    setType("");
    setSize("");
    setColor("");
    setLink("");
    setDrawerOpen(false);
    setMessage({ type: "success", text: "Item added to inventory!" });
    loadItems();
  }

  async function handleDelete(id: string) {
    const { error } = await supabase
      .from("clothing_items")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(error);
      setMessage({ type: "error", text: "Error deleting item. Please try again." });
      return;
    }
    setMessage({ type: "success", text: "Item removed from inventory." });
    loadItems();
  }

  const filteredItems = items.filter((item) => {
    const searchable = `${item.brand} ${item.type} ${item.size} ${item.color}`.toLowerCase();
    return searchable.includes(search.toLowerCase().trim());
  });

  return (
    <main className="min-h-screen bg-[#DCE7F0] text-[#292D31]">
      <header className="border-b border-[#A6B7C5]/60 bg-[#F7F5EE]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="font-serif text-xl font-semibold italic">Closet Notes.</Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/" className="text-[#344552]">Today</Link>
            <Link href="/inventory" className="font-medium underline underline-offset-4">Wardrobe</Link>
            <form action="/auth/signout" method="post">
              <button type="submit" className="text-[#663540]">Sign out</button>
            </form>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">Your wardrobe</p>
            <h1 className="font-serif text-4xl">Inventory</h1>
            <p className="mt-2 text-sm text-[#344552]">
              {items.length} {items.length === 1 ? "piece" : "pieces"} in your closet
            </p>
          </div>
          <button
            type="button"
            onClick={() => { setMessage(null); setDrawerOpen(true); }}
            className="rounded bg-[#344552] px-5 py-3 text-sm font-medium text-[#F7F5EE]"
          >
            + Add item
          </button>
        </div>

        {message && (
          <p
            role="status"
            className={`mb-5 rounded border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-[#A6B7C5] bg-[#F7F5EE] text-[#344552]"
                : "border-[#663540] bg-[#F7F5EE] text-[#663540]"
            }`}
          >
            {message.text}
          </p>
        )}

        <div className="mb-5 max-w-md">
          <label htmlFor="inventory-search" className="sr-only">Search inventory</label>
          <input
            id="inventory-search"
            type="search"
            placeholder="Search brand, type, size, or color"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded border border-[#A6B7C5] bg-[#F7F5EE] px-4 py-3 text-sm outline-none focus:border-[#344552]"
          />
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-[#344552]/70">Loading your wardrobe…</p>
        ) : filteredItems.length === 0 ? (
          <div className="border-y border-[#A6B7C5] py-16 text-center">
            <p className="font-serif text-2xl">
              {items.length === 0 ? "Your wardrobe is ready for its first piece." : "No matching pieces."}
            </p>
            {items.length === 0 && (
              <button type="button" onClick={() => setDrawerOpen(true)} className="mt-4 text-sm underline underline-offset-4">
                Add your first item
              </button>
            )}
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <li key={item.id} className="overflow-hidden rounded-sm border border-[#A6B7C5] bg-[#F7F5EE]">
                <div className="aspect-[4/3] bg-[linear-gradient(145deg,#F7F5EE_0%,#DCD8D2_100%)] p-4">
                  <span className="text-xs uppercase tracking-[0.16em] text-[#344552]/70">{item.type}</span>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-medium">{item.brand}</h2>
                      <p className="mt-1 text-sm text-[#344552]/80">{item.type} · Size {item.size}</p>
                      {item.color && <p className="mt-1 text-sm text-[#344552]/70">{item.color}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete ${item.brand} ${item.type}`}
                      className="text-xs text-[#663540] underline underline-offset-4"
                    >
                      Delete
                    </button>
                  </div>
                  {item.link && (
                    <a href={item.link} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm underline underline-offset-4">
                      View original
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40">
          <button
            type="button"
            aria-label="Close add item drawer"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-[#292D31]/25"
          />
          <aside className="absolute bottom-0 right-0 top-0 w-full max-w-md overflow-y-auto border-l border-[#A6B7C5] bg-[#F7F5EE] p-6 shadow-xl sm:p-8">
            <div className="mb-8 flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">Inventory</p>
                <h2 className="mt-2 font-serif text-3xl">Add a piece</h2>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#A6B7C5] text-xl">×</button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <label className="flex flex-col gap-2 text-sm font-medium">
                Brand
                <input value={brand} onChange={(event) => setBrand(event.target.value)} required placeholder="e.g. COS" className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]" />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Type
                <input value={type} onChange={(event) => setType(event.target.value)} required placeholder="e.g. Jacket" className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]" />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-2 text-sm font-medium">
                  Size
                  <input value={size} onChange={(event) => setSize(event.target.value)} required placeholder="M" className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]" />
                </label>
                <label className="flex flex-col gap-2 text-sm font-medium">
                  Color
                  <input value={color} onChange={(event) => setColor(event.target.value)} placeholder="Dark grey" className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]" />
                </label>
              </div>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Product link <span className="font-normal text-[#344552]/70">(optional)</span>
                <input value={link} onChange={(event) => setLink(event.target.value)} type="url" placeholder="https://" className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]" />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 rounded bg-[#344552] px-4 py-3 text-sm font-medium text-[#F7F5EE] disabled:cursor-wait disabled:opacity-60"
              >
                {submitting ? "Adding item…" : "Add to inventory"}
              </button>
            </form>
          </aside>
        </div>
      )}
    </main>
  );
}