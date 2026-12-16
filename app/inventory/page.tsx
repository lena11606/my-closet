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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
      .from("clothing_items")
      .insert({ brand, type, size, color, link, user_id: user.id });

    if (error) {
      console.error(error);
      return;
    }

    setBrand("");
    setType("");
    setSize("");
    setColor("");
    setLink("");
    loadItems();
  }

  async function handleDelete(id: string) {
    const { error } = await supabase
      .from("clothing_items")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(error);
      return;
    }
    loadItems();
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] px-6 py-8 text-[#292929]">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="text-sm text-[#A5A9B0] underline">
            ← Back home
          </Link>
          <form action="/auth/signout" method="post">
            <button type="submit" className="text-sm text-[#663540] underline">
              Sign out
            </button>
          </form>
        </div>

        <h1 className="mb-6 font-serif text-3xl">Inventory</h1>

        <form onSubmit={handleSubmit} className="mb-10 flex flex-col gap-3">
          <input
            placeholder="Brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            required
            className="rounded border border-[#DEDCD5] bg-white px-3 py-2"
          />
          <input
            placeholder="Type (e.g. T-shirt)"
            value={type}
            onChange={(e) => setType(e.target.value)}
            required
            className="rounded border border-[#DEDCD5] bg-white px-3 py-2"
          />
          <input
            placeholder="Size"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            required
            className="rounded border border-[#DEDCD5] bg-white px-3 py-2"
          />
          <input
            placeholder="Color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="rounded border border-[#DEDCD5] bg-white px-3 py-2"
          />
          <input
            placeholder="Link (optional)"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className="rounded border border-[#DEDCD5] bg-white px-3 py-2"
          />
          <button
            type="submit"
            className="rounded bg-[#273044] px-4 py-2 text-white"
          >
            Add item
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-[#A5A9B0]">Loading your wardrobe…</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between rounded border border-[#DEDCD5] bg-white px-4 py-3"
              >
                <div>
                  <div className="font-medium">
                    {item.brand} — {item.type}
                  </div>
                  <div className="text-sm text-[#A5A9B0]">
                    Size {item.size} · {item.color}
                  </div>
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm underline"
                    >
                      View item
                    </a>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="text-sm text-[#663540] underline"
                >
                  Delete
                </button>
              </li>
            ))}
            {items.length === 0 && (
              <li className="border-y border-[#DEDCD5] py-8 text-center text-sm text-[#A5A9B0]">
                Your wardrobe is ready for its first piece.
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
