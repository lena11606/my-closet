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

  return (
    <div className="min-h-screen bg-[#DCE7F0] px-6 py-10 text-[#292D31]">
      <div className="mx-auto max-w-xl">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="text-sm text-[#344552] underline underline-offset-4">
            ← Back home
          </Link>
          <form action="/auth/signout" method="post">
            <button type="submit" className="text-sm text-[#663540] underline underline-offset-4">
              Sign out
            </button>
          </form>
        </div>

        <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-[#344552]">
          Your wardrobe
        </p>
        <h1 className="mb-8 font-serif text-4xl">Inventory</h1>

        <form
          onSubmit={handleSubmit}
          className="mb-10 rounded-sm border border-[#A6B7C5] bg-[#F7F5EE] p-6"
        >
          <div className="flex flex-col gap-3">
            <input
              placeholder="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              required
              className="rounded border border-[#DCD8D2] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#344552]"
            />
            <input
              placeholder="Type (e.g. T-shirt)"
              value={type}
              onChange={(e) => setType(e.target.value)}
              required
              className="rounded border border-[#DCD8D2] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#344552]"
            />
            <input
              placeholder="Size"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              required
              className="rounded border border-[#DCD8D2] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#344552]"
            />
            <input
              placeholder="Color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="rounded border border-[#DCD8D2] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#344552]"
            />
            <input
              placeholder="Link (optional)"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="rounded border border-[#DCD8D2] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#344552]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded bg-[#273044] px-4 py-2 text-white disabled:cursor-wait disabled:opacity-60"
            >
              {submitting ? "Adding item…" : "Add item"}
            </button>

            {message && (
              <p
                role="status"
                className={`rounded border px-3 py-2 text-sm ${
                  message.type === "success"
                    ? "border-[#A6B7C5] bg-[#DCE7F0] text-[#344552]"
                    : "border-[#663540] bg-[#F7F5EE] text-[#663540]"
                }`}
              >
                {message.text}
              </p>
            )}
          </div>
        </form>

        {loading ? (
          <p className="text-sm text-[#344552]/70">Loading your wardrobe…</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between rounded-sm border border-[#A6B7C5] bg-[#F7F5EE] px-4 py-3"
              >
                <div>
                  <div className="font-medium">
                    {item.brand} — {item.type}
                  </div>
                  <div className="text-sm text-[#344552]/80">
                    Size {item.size} · {item.color}
                  </div>
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm underline underline-offset-4"
                    >
                      View item
                    </a>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="text-sm text-[#663540] underline underline-offset-4"
                >
                  Delete
                </button>
              </li>
            ))}
            {items.length === 0 && (
              <li className="border-y border-[#A6B7C5] py-10 text-center text-sm text-[#344552]/70">
                Your wardrobe is ready for its first piece.
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}