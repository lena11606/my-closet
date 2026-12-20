"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import AccountMenu from "@/app/account-menu";
import {
  wardrobeCategories,
  wardrobeCategoryLabels,
  singularizeGarmentType,
  type WardrobeCategory,
} from "@/lib/wardrobe-taxonomy";

type ClothingItem = {
  id: string;
  brand: string;
  type: string;
  size: string;
  color: string;
  link: string;
  image_url: string | null;
  image_path: string | null;
  image_zoom: number | null;
  image_position_x: number | null;
  image_position_y: number | null;
  category: WardrobeCategory | null;
  subcategory: string | null;
  created_at: string;
};

export default function InventoryPage() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<WardrobeCategory | "">("");
  const [subcategory, setSubcategory] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<WardrobeCategory | "all">("all");
  const [sortBy, setSortBy] = useState<"type" | "newest">("type");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [link, setLink] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [extractingImage, setExtractingImage] = useState(false);
  const [productImageUrls, setProductImageUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageZoom, setImageZoom] = useState(1);
  const [imagePositionX, setImagePositionX] = useState(50);
  const [imagePositionY, setImagePositionY] = useState(50);
  const [previewAspect, setPreviewAspect] = useState<{ src: string; ratio: number } | null>(null);
  const [itemImageRatios, setItemImageRatios] = useState<Record<string, number>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClothingItem | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; positionX: number; positionY: number; maxPanX: number; maxPanY: number } | null>(null);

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

  useEffect(() => {
    if (!drawerOpen) return;

    function onPaste(event: ClipboardEvent) {
      const file = Array.from(event.clipboardData?.files || []).find((item) => item.type.startsWith("image/"));
      if (!file) return;
      event.preventDefault();
      handleImageFile(file);
    }

    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [drawerOpen]);

  function resetDrawer() {
    setEditingId(null);
    setBrand("");
    setCategory("");
    setSubcategory("");
    setColor("");
    setLink("");
    setImageUrl("");
    setImagePath(null);
    setImagePreview("");
    setImage(null);
    setImageZoom(1);
    setImagePositionX(50);
    setImagePositionY(50);
    setProductImageUrls([]);
  }

  function openAddDrawer() {
    resetDrawer();
    setMessage(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(item: ClothingItem) {
    const itemType = singularizeGarmentType(item.subcategory || item.type || "");
    setEditingId(item.id);
    setBrand(item.brand);
    setCategory(item.category || inferCategory(itemType));
    setSubcategory(itemType);
    setSize(item.size || "");
    setColor(item.color || "");
    setLink(item.link || "");
    setImageUrl(item.image_url || "");
    setImagePath(item.image_path || null);
    setImage(null);
    setImagePreview(item.image_url || "");
    setImageZoom(item.image_zoom || 1);
    setImagePositionX(item.image_position_x ?? 50);
    setImagePositionY(item.image_position_y ?? 50);
    setProductImageUrls([]);
    setMessage(null);
    setDrawerOpen(true);
  }

  function handleImageFile(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "Please choose an image file." });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: "error", text: "The image must be smaller than 5 MB." });
      return;
    }

    setImage(file);
    setImageUrl("");
    setProductImageUrls([]);
    setImagePreview(URL.createObjectURL(file));
  }

  async function extractProductImage() {
    if (!link.trim()) {
      setMessage({ type: "error", text: "Paste a product link before finding an image." });
      return;
    }

    setExtractingImage(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/garment-image?url=${encodeURIComponent(link.trim())}`);
      const data = await response.json();

      const candidates = Array.isArray(data.imageUrls)
        ? data.imageUrls.filter((candidate: unknown): candidate is string => typeof candidate === "string")
        : data.imageUrl
          ? [data.imageUrl]
          : [];

      if (!response.ok || candidates.length === 0) {
        throw new Error(data.error || "No product image was found.");
      }

      setProductImageUrls(candidates);
      setImageUrl(candidates[0]);
      setImagePath(null);
      setImage(null);
      setImagePreview(candidates[0]);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "We couldn’t find a photo at that link. Try another product link, upload a photo, or paste a direct image link.",
      });
    } finally {
      setExtractingImage(false);
    }
  }

  function removeImage() {
    if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    setImage(null);
    setImageUrl("");
    setImagePath(null);
    setImagePreview("");
    setProductImageUrls([]);
  }

  function clamp(value: number, minimum: number, maximum: number) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function handleImagePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const aspectRatio = previewAspect?.src === imagePreview ? previewAspect.ratio : bounds.width / bounds.height;
    const maxPan = getMaxPanOffsets(bounds.width, bounds.height, aspectRatio, imageZoom);
    if (maxPan.x === 0 && maxPan.y === 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      positionX: imagePositionX,
      positionY: imagePositionY,
      maxPanX: maxPan.x,
      maxPanY: maxPan.y,
    };
  }

  function handleImagePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start) return;

    const horizontalChange = start.maxPanX === 0 ? 0 : ((event.clientX - start.x) / start.maxPanX) * 50;
    const verticalChange = start.maxPanY === 0 ? 0 : ((event.clientY - start.y) / start.maxPanY) * 50;

    setImagePositionX(clamp(start.positionX - horizontalChange, 0, 100));
    setImagePositionY(clamp(start.positionY - verticalChange, 0, 100));
  }

  function handleImagePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStartRef.current = null;
  }

  async function createCutout(item: ClothingItem) {
    setMessage({ type: "success", text: `Creating a transparent cutout for ${item.brand}…` });
    let uploadedPath: string | null = null;

    try {
      const { data: existingCutout, error: existingCutoutError } = await supabase
        .from("garment_cutouts")
        .select("id")
        .eq("item_id", item.id)
        .eq("source_image_url", item.image_url)
        .limit(1)
        .maybeSingle();
      if (existingCutoutError) throw existingCutoutError;
      if (existingCutout) {
        setMessage({ type: "success", text: `A cutout for ${item.brand} is already in your collection.` });
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      const { data: { session } } = await supabase.auth.getSession();
      if (!user || !session?.access_token) throw new Error("Please sign in again before creating a cutout.");

      const response = await fetch("/api/garment-cutout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ itemId: item.id }),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "The background could not be removed.");
      }

      const png = await response.blob();
      const cutoutPath = `${user.id}/${item.id}/${crypto.randomUUID()}.png`;
      uploadedPath = cutoutPath;
      const { error: uploadError } = await supabase.storage
        .from("garment-cutouts")
        .upload(cutoutPath, png, { contentType: "image/png", upsert: false });
      if (uploadError) throw uploadError;

      const { data: cutoutUrl } = supabase.storage.from("garment-cutouts").getPublicUrl(cutoutPath);
      const { error: insertError } = await supabase.from("garment_cutouts").insert({
        user_id: user.id,
        item_id: item.id,
        source_image_url: item.image_url,
        cutout_url: cutoutUrl.publicUrl,
        cutout_path: cutoutPath,
        description: response.headers.get("X-Cutout-Description"),
        provider: response.headers.get("X-Cutout-Provider"),
      });
      if (insertError) throw insertError;

      setMessage({ type: "success", text: `Transparent cutout created for ${item.brand} ${item.type}.` });
    } catch (error) {
      if (uploadedPath) await supabase.storage.from("garment-cutouts").remove([uploadedPath]);
      console.error(error);
      setMessage({
        type: "error",
        text: error instanceof Error
          ? `The item was saved, but its transparent cutout could not be created: ${error.message}`
          : "The item was saved, but its transparent cutout could not be created.",
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!brand.trim() || !category || !subcategory.trim() || !size.trim()) {
      setMessage({ type: "error", text: "Brand, category, subcategory, and size are required." });
      return;
    }
    const normalizedSubcategory = singularizeGarmentType(subcategory);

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

    let nextImageUrl = imageUrl.trim() || null;
    let nextImagePath = imagePath;

    try {
      if (image) {
        const itemId = editingId || crypto.randomUUID();
        const extension = image.name.split(".").pop()?.toLowerCase() || "jpg";
        const uploadPath = `${user.id}/${itemId}.${extension}`;

        if (nextImagePath && nextImagePath !== uploadPath) {
          await supabase.storage.from("wardrobe-images").remove([nextImagePath]);
        }

        const { error: uploadError } = await supabase.storage
          .from("wardrobe-images")
          .upload(uploadPath, image, { upsert: true, cacheControl: "3600" });

        if (uploadError) throw uploadError;

        const { data: publicUrl } = supabase.storage
          .from("wardrobe-images")
          .getPublicUrl(uploadPath);

        nextImageUrl = publicUrl.publicUrl;
        nextImagePath = uploadPath;
      }

      const values = {
        brand: brand.trim(),
        type: normalizedSubcategory,
        size: size.trim(),
        color: color.trim(),
        link: link.trim(),
        image_url: nextImageUrl,
        image_path: nextImagePath,
        category,
        subcategory: normalizedSubcategory || null,
        image_zoom: imageZoom,
        image_position_x: imagePositionX,
        image_position_y: imagePositionY,
      };

      const result = editingId
        ? await supabase
            .from("clothing_items")
            .update(values)
            .eq("id", editingId)
            .eq("user_id", user.id)
            .select("id")
            .maybeSingle()
        : await supabase
            .from("clothing_items")
            .insert({ id: crypto.randomUUID(), ...values, user_id: user.id })
            .select("id")
            .maybeSingle();

      if (result.error) throw result.error;
      if (!result.data) {
        throw new Error("This item was not found in your closet. Close the editor and try again.");
      }

      resetDrawer();
      setDrawerOpen(false);
      setDeleteTarget(null);
      await loadItems();
      if (nextImageUrl) {
        void createCutout({
          id: result.data.id,
          brand: values.brand,
          type: values.type,
          size: values.size,
          color: values.color,
          link: values.link,
          image_url: nextImageUrl,
          image_path: nextImagePath,
          image_zoom: values.image_zoom,
          image_position_x: values.image_position_x,
          image_position_y: values.image_position_y,
          category: values.category,
          subcategory: values.subcategory,
          created_at: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error(error);
      const details = error as { code?: string; message?: string };
      const messageText = details.message || "";

      let friendlyMessage = "We couldn’t save this piece. Check the details and try again.";

      if (
        details.code === "42703" ||
        details.code === "PGRST204" ||
        messageText.includes("image_url") ||
        messageText.includes("image_path") ||
        messageText.includes("subcategory") ||
        messageText.includes("column")
      ) {
        friendlyMessage = "Your closet needs a quick setup update before this piece can be saved. Please refresh after the latest setup is applied.";
      } else if (details.code === "42501" || messageText.includes("row-level security")) {
        friendlyMessage = "We couldn’t confirm permission to save this piece. Sign out and back in, then try again.";
      } else if (messageText.includes("wardrobe-images") || messageText.includes("storage")) {
        friendlyMessage = "The photo couldn’t be uploaded. Try a smaller JPG, PNG, or WebP image.";
      } else if (messageText.includes("not found") || messageText.includes("not found in your closet")) {
        friendlyMessage = "This piece could not be found anymore. Close the editor and refresh your wardrobe.";
      }

      setMessage({ type: "error", text: friendlyMessage });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item: ClothingItem) {
    if (item.image_path) {
      await supabase.storage.from("wardrobe-images").remove([item.image_path]);
    }

    const { error } = await supabase
      .from("clothing_items")
      .delete()
      .eq("id", item.id)
      .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "");

    if (error) {
      console.error(error);
      setMessage({ type: "error", text: "We couldn’t remove this piece. Check your connection and try again." });
      return;
    }
    setDeleteTarget(null);
    await loadItems();
  }

  const filteredItems = items
    .filter((item) => categoryFilter === "all" || item.category === categoryFilter)
    .sort((first, second) => sortBy === "type"
      ? singularizeGarmentType(first.subcategory || first.type).localeCompare(
          singularizeGarmentType(second.subcategory || second.type),
        ) || first.brand.localeCompare(second.brand)
      : second.created_at.localeCompare(first.created_at));

  return (
    <main className="min-h-screen bg-[#DCE7F0] text-[#292D31]">
      <header className="border-b border-[#A6B7C5]/60 bg-[#F7F5EE]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="font-serif text-xl font-semibold italic">my closet</Link>
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/" className="hidden text-[#344552] sm:inline">Today</Link>
            <Link href="/inventory" className="font-medium underline underline-offset-4">Wardrobe</Link>
            <Link href="/cutouts" className="text-[#344552]">Cutouts</Link>
            <AccountMenu />
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
        {message?.type === "error" && !drawerOpen && (
          <p role="alert" className="mb-5 rounded-sm border border-[#663540]/30 bg-[#663540]/5 px-4 py-3 text-sm text-[#663540]">
            {message.text}
          </p>
        )}
        {message?.type === "success" && !drawerOpen && (
          <p role="status" className="mb-5 rounded-sm border border-[#344552]/20 bg-[#F7F5EE] px-4 py-3 text-sm text-[#344552]">
            {message.text} <Link href="/cutouts" className="underline underline-offset-4">View cutouts</Link>
          </p>
        )}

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
            onClick={openAddDrawer}
            className="rounded bg-[#344552] px-5 py-3 text-sm font-medium text-[#F7F5EE]"
          >
            + Add item
          </button>
        </div>

        <div className="mb-5 grid max-w-2xl gap-4 sm:grid-cols-2">
          <label htmlFor="category-filter" className="flex flex-col gap-2 text-sm font-medium">
            Category
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as WardrobeCategory | "all")}
              className="w-full rounded border border-[#A6B7C5] bg-[#F7F5EE] px-4 py-3 text-sm font-normal outline-none focus:border-[#344552]"
            >
              <option value="all">All categories</option>
              {(Object.keys(wardrobeCategoryLabels) as WardrobeCategory[]).map((categoryKey) => (
                <option key={categoryKey} value={categoryKey}>{wardrobeCategoryLabels[categoryKey]}</option>
              ))}
            </select>
          </label>
          <label htmlFor="inventory-sort" className="flex flex-col gap-2 text-sm font-medium">
            Sort by
            <select
              id="inventory-sort"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as "type" | "newest")}
              className="w-full rounded border border-[#A6B7C5] bg-[#F7F5EE] px-4 py-3 text-sm font-normal outline-none focus:border-[#344552]"
            >
              <option value="type">Clothing type (A–Z)</option>
              <option value="newest">Recently added</option>
            </select>
          </label>
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-[#344552]/70">Loading your wardrobe…</p>
        ) : filteredItems.length === 0 ? (
          <div className="border-y border-[#A6B7C5] py-16 text-center">
            <p className="font-serif text-2xl">
              {items.length === 0 ? "Your wardrobe is ready for its first piece." : "No matching pieces."}
            </p>
            {items.length === 0 && (
              <button type="button" onClick={openAddDrawer} className="mt-4 text-sm underline underline-offset-4">
                Add your first item
              </button>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-2 min-[560px]:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {filteredItems.map((item) => (
              <li key={item.id} className="group relative overflow-hidden rounded-sm border border-[#A6B7C5] bg-[#F7F5EE]">
                <div className="aspect-[3/4] overflow-hidden bg-[linear-gradient(145deg,#F7F5EE_0%,#DCD8D2_100%)]">
                  {item.image_url ? (
                    <a
                      href={item.link || undefined}
                      target={item.link ? "_blank" : undefined}
                      rel={item.link ? "noreferrer" : undefined}
                      aria-label={item.link ? `Open ${item.brand} product link` : undefined}
                      className="block h-full w-full"
                    >
                      <img
                        src={item.image_url}
                        alt={`${item.brand} ${item.type}`}
                        className="h-full w-full object-cover"
                        onLoad={(event) => {
                          const ratio = event.currentTarget.naturalWidth / event.currentTarget.naturalHeight;
                          setItemImageRatios((current) => ({ ...current, [item.id]: ratio }));
                        }}
                        style={{
                          transform: getImageTransform(
                            item.image_zoom || 1,
                            itemImageRatios[item.id] ? item.image_position_x ?? 50 : 50,
                            itemImageRatios[item.id] ? item.image_position_y ?? 50 : 50,
                            itemImageRatios[item.id] || 0.75,
                          ),
                        }}
                      />
                    </a>
                  ) : (
                    <div className="flex h-full items-end p-4">
                      <span className="text-xs tracking-[0.16em] text-[#344552]/70">{singularizeGarmentType(item.type)}</span>
                    </div>
                  )}
                </div>
                <div className="p-2.5 sm:p-3">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words font-medium leading-snug">
                        {item.link ? (
                          <a href={item.link} target="_blank" rel="noreferrer" className="hover:underline">
                            {item.brand}
                          </a>
                        ) : item.brand}
                      </h2>
                      <p className="mt-1 text-sm text-[#344552]/80">
                        {item.category ? wardrobeCategoryLabels[item.category].toLowerCase() : "uncategorized"}
                        {item.subcategory || item.type ? ` · ${singularizeGarmentType(item.subcategory || item.type)}` : ""}
                        {` · size ${item.size.toLowerCase()}`}
                      </p>
                      {item.color && <p className="mt-1 text-sm text-[#344552]/70">{item.color.toLowerCase()}</p>}
                    </div>
                    <div className="flex flex-none gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(item)}
                        aria-label={`Edit ${item.brand}`}
                        title="Edit item"
                        className="flex h-7 w-7 items-center justify-center rounded text-[#344552]/60 hover:bg-[#DCE7F0] hover:text-[#344552] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#344552]"
                      >
                        <Pencil size={15} strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.brand} ${item.type}`}
                        title="Delete item"
                        className="flex h-7 w-7 items-center justify-center rounded text-[#663540]/60 hover:bg-[#663540]/10 hover:text-[#663540] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663540]"
                      >
                        <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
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
                <h2 className="mt-2 font-serif text-3xl">{editingId ? "Edit piece" : "Add a piece"}</h2>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#A6B7C5] text-xl">×</button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <label className="flex flex-col gap-2 text-sm font-medium">
                Brand
                <input value={brand} onChange={(event) => setBrand(event.target.value)} required placeholder="e.g. COS" className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]" />
              </label>
              <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm font-medium">
                  Category
                  <select
                    value={category}
                    onChange={(event) => {
                      setCategory(event.target.value as WardrobeCategory | "");
                      setSubcategory("");
                    }}
                    required
                    className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]"
                  >
                    <option value="">Choose one</option>
                    {(Object.keys(wardrobeCategoryLabels) as WardrobeCategory[]).map((categoryKey) => (
                      <option key={categoryKey} value={categoryKey}>{wardrobeCategoryLabels[categoryKey]}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-sm font-medium">
                  Subcategory
                  <select
                    value={subcategory}
                    onChange={(event) => setSubcategory(event.target.value)}
                    required
                    className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]"
                  >
                    <option value="">Choose one</option>
                    {category && !((wardrobeCategories[category] as readonly string[]).includes(subcategory)) && subcategory && (
                      <option value={subcategory}>{subcategory}</option>
                    )}
                    {category && wardrobeCategories[category].map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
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
                type="button"
                onClick={extractProductImage}
                disabled={extractingImage || !link.trim()}
                className="-mt-2 text-left text-sm text-[#344552] underline underline-offset-4 disabled:opacity-40"
              >
                {extractingImage ? "Finding product image…" : "Find image from product link"}
              </button>
              <div className="flex flex-col gap-2 text-sm font-medium">
                <div className="flex items-center justify-between gap-3">
                  <span>Garment image <span className="font-normal text-[#344552]/70">(optional, one image)</span></span>
                  <span className="text-xs font-normal text-[#344552]/60">Paste an image with ⌘V / Ctrl-V</span>
                </div>
                {imagePreview ? (
                  <div className="overflow-hidden rounded-sm border border-[#A6B7C5]">
                    <div
                      className="aspect-[3/4] cursor-grab touch-none overflow-hidden bg-[#DCD8D2] active:cursor-grabbing"
                      onPointerDown={handleImagePointerDown}
                      onPointerMove={handleImagePointerMove}
                      onPointerUp={handleImagePointerUp}
                      onPointerCancel={handleImagePointerUp}
                    >
                      <img
                        src={imagePreview}
                        alt="Garment preview"
                        draggable={false}
                        className="h-full w-full select-none object-cover"
                        onLoad={(event) => setPreviewAspect({
                          src: imagePreview,
                          ratio: event.currentTarget.naturalWidth / event.currentTarget.naturalHeight,
                        })}
                        style={{
                          transform: getImageTransform(
                            imageZoom,
                            imagePositionX,
                            imagePositionY,
                            previewAspect?.src === imagePreview ? previewAspect.ratio : 0.75,
                          ),
                          transformOrigin: "center",
                        }}
                      />
                    </div>
                    <div className="grid gap-2 px-3 py-3 text-xs font-normal text-[#344552]/70">
                      <label className="flex items-center gap-3">
                        <span className="w-12">Zoom</span>
                        <input
                          type="range"
                          min="1"
                          max="3"
                          step="0.05"
                          value={imageZoom}
                          onChange={(event) => setImageZoom(Number(event.target.value))}
                          className="min-w-0 flex-1 accent-[#344552]"
                          aria-label="Photo zoom"
                        />
                        <span className="w-10 text-right">{Math.round(imageZoom * 100)}%</span>
                      </label>
                      <div className="flex items-center justify-between">
                        <span>Drag to reposition</span>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setImageZoom(1);
                              setImagePositionX(50);
                              setImagePositionY(50);
                            }}
                            className="underline underline-offset-4"
                          >
                            Reset
                          </button>
                          <button type="button" onClick={removeImage} className="text-[#663540] underline underline-offset-4">
                            Remove image
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className="flex aspect-[3/4] cursor-pointer items-center justify-center rounded-sm border border-dashed border-[#A6B7C5] bg-white text-sm text-[#344552]/70">
                    Choose image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic"
                      onChange={(event) => handleImageFile(event.target.files?.[0])}
                      className="sr-only"
                    />
                  </label>
                )}

                {!imagePreview && (
                  <label className="flex flex-col gap-2 text-sm font-medium">
                    Or paste an image URL
                    <input
                      value={imageUrl}
                      onChange={(event) => {
                        setImageUrl(event.target.value);
                        setImagePath(null);
                        setProductImageUrls([]);
                        setImagePreview(event.target.value);
                      }}
                      type="url"
                      placeholder="https://..."
                      className="rounded border border-[#DCD8D2] bg-white px-3 py-3 text-sm outline-none focus:border-[#344552]"
                    />
                  </label>
                )}
              </div>

              {productImageUrls.length > 1 && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">Choose a product photo <span className="font-normal text-[#344552]/70">({productImageUrls.length} found)</span></p>
                  <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1 min-[400px]:grid-cols-4" aria-label="Choose a product photo">
                    {productImageUrls.map((candidate, index) => (
                      <button
                        key={candidate}
                        type="button"
                        onClick={() => {
                          setImageUrl(candidate);
                          setImagePath(null);
                          setImage(null);
                          setImagePreview(candidate);
                          setImageZoom(1);
                          setImagePositionX(50);
                          setImagePositionY(50);
                        }}
                        className={`aspect-[3/4] overflow-hidden rounded-sm border-2 bg-[#DCD8D2] ${imagePreview === candidate ? "border-[#344552]" : "border-transparent"}`}
                        aria-label={`Use product photo ${index + 1}`}
                        aria-pressed={imagePreview === candidate}
                      >
                        <img src={candidate} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 rounded bg-[#344552] px-4 py-3 text-sm font-medium text-[#F7F5EE] disabled:cursor-wait disabled:opacity-60"
              >
                {submitting ? (editingId ? "Updating item…" : "Adding item…") : (editingId ? "Save changes" : "Add to inventory")}
              </button>
              {message?.type === "error" && (
                <p role="alert" className="rounded-sm border border-[#663540]/30 bg-[#663540]/5 px-3 py-3 text-sm text-[#663540]">
                  {message.text}
                </p>
              )}
            </form>
          </aside>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-4 text-lg font-semibold text-[#292D31]">Confirm deletion</h3>
            <p className="mb-6 text-sm text-[#292D31]/80">
              Are you sure you want to remove{" "}
              <span className="font-medium">{`${deleteTarget.brand} ${deleteTarget.type}`}</span>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="w-full rounded bg-[#DCD8D2] px-4 py-2 text-sm font-medium text-[#292D31] transition-colors hover:bg-[#C6B2A6]"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteTarget)}
                className="w-full rounded bg-[#663540] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#A6393D]"
              >
                Delete item
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function getImageTransform(zoom: number, positionX: number, positionY: number, imageAspectRatio = 0.75) {
  const frameAspectRatio = 0.75;
  const maxHorizontalOffset = (Math.max(1, imageAspectRatio / frameAspectRatio) * zoom - 1) / 2;
  const maxVerticalOffset = (Math.max(1, frameAspectRatio / imageAspectRatio) * zoom - 1) / 2;
  const horizontalOffset = ((50 - positionX) / 50) * maxHorizontalOffset * 100;
  const verticalOffset = ((50 - positionY) / 50) * maxVerticalOffset * 100;
  return `translate(${horizontalOffset}%, ${verticalOffset}%) scale(${zoom})`;
}

function getMaxPanOffsets(frameWidth: number, frameHeight: number, imageAspectRatio: number, zoom: number) {
  const coverWidth = Math.max(frameWidth, frameHeight * imageAspectRatio);
  const coverHeight = Math.max(frameHeight, frameWidth / imageAspectRatio);
  return {
    x: Math.max(0, (coverWidth * zoom - frameWidth) / 2),
    y: Math.max(0, (coverHeight * zoom - frameHeight) / 2),
  };
}

function inferCategory(value: string): WardrobeCategory {
  const normalized = value.toLowerCase();

  for (const categoryKey of Object.keys(wardrobeCategories) as WardrobeCategory[]) {
    if (wardrobeCategories[categoryKey].some((option) => normalized.includes(option))) {
      return categoryKey;
    }
  }

  return "other";
}