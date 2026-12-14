"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ExternalLink, Minus, Plus, ShoppingBag, Trash2, Undo2 } from "lucide-react";
import { api } from "@/lib/api";
import type { LinkPreview } from "@/lib/library";
import { categories, currencies, money, sortItems, type ShoppingItem } from "@/lib/shopping";
import { cn } from "@/lib/utils";
import { FormActions, Modal, fieldClass } from "@/components/office/modal";
import { ImagePicker, noImage, type PickedImage } from "@/components/office/image-picker";
import { useOpenParam } from "@/lib/use-open-param";

type Filter = "todo" | "bought" | "all";

export default function ShoppingPage() {
  const [items, setItems] = React.useState<ShoppingItem[] | null>(null);
  const [error, setError] = React.useState("");
  const [filter, setFilter] = React.useState<Filter>("todo");
  const [category, setCategory] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<ShoppingItem | "new" | null>(null);

  useOpenParam(items, (id) => {
    const found = items?.find((x) => x.id === id);
    if (found) setEditing(found);
    return !!found;
  });

  React.useEffect(() => {
    api<{ items: ShoppingItem[] }>("/shopping")
      .then((r) => setItems(r.items))
      .catch((e: Error) => setError(e.message));
  }, []);

  const put = (item: ShoppingItem) => setItems((xs) => (xs?.some((x) => x.id === item.id) ? xs.map((x) => (x.id === item.id ? item : x)) : [item, ...(xs ?? [])]));

  const buy = async (item: ShoppingItem, count: 1 | -1) => {
    // Show it at once; the server confirms.
    const bought = Math.max(0, Math.min(item.quantity, item.bought + count));
    put({ ...item, bought, boughtAt: bought >= item.quantity ? new Date().toISOString() : null });
    try {
      put((await api<{ item: ShoppingItem }>(`/shopping/${item.id}/buy`, { method: "POST", json: { count } })).item);
    } catch (e) {
      put(item);
      setError((e as Error).message);
    }
  };

  if (error && !items) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  const all = items ?? [];
  const done = (i: ShoppingItem) => i.bought >= i.quantity;
  const usedCategories = [...new Set(all.map((i) => i.category))].sort();
  const shown = sortItems(all).filter(
    (i) => (filter === "all" || (filter === "bought" ? done(i) : !done(i))) && (!category || i.category === category)
  );
  // Cost still to spend, per currency.
  const remaining = new Map<string, number>();
  for (const i of all) if (i.price && !done(i)) remaining.set(i.currency, (remaining.get(i.currency) ?? 0) + i.price * (i.quantity - i.bought));
  const left = all.reduce((n, i) => n + (i.quantity - i.bought), 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Personal</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Shopping list</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Things you want to buy. Tick them off one at a time.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="size-4" /> Add item
        </button>
      </div>

      {all.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Still to buy" value={String(left)} />
          <Stat label="Bought" value={String(all.reduce((n, i) => n + i.bought, 0))} />
          <Stat
            className="col-span-2 sm:col-span-1"
            label="Still to spend"
            value={remaining.size ? [...remaining].map(([c, n]) => money(n, c)).join(" + ") : "—"}
          />
        </div>
      )}

      {all.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {(["todo", "bought", "all"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {f === "todo" ? "To buy" : f === "bought" ? "Bought" : "All"}
            </button>
          ))}
          {usedCategories.length > 1 && <span className="mx-1 hidden h-5 w-px bg-border sm:block" />}
          {usedCategories.length > 1 &&
            usedCategories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(category === c ? null : c)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  category === c ? "border-accent text-accent" : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {c}
              </button>
            ))}
        </div>
      )}

      {items === null ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted/60" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="bg-spotlight mt-6 rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-xl border border-border bg-background text-accent">
            <ShoppingBag className="size-6" />
          </span>
          <p className="mt-5 text-lg font-semibold">{all.length ? (filter === "bought" ? "Nothing bought yet" : "All bought") : "Your list is empty"}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {all.length ? "Nice work." : "Add clothes, a wrist watch, anything you want to buy. Paste a picture straight in."}
          </p>
        </div>
      ) : (
        <motion.ul layout className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {shown.map((item) => (
              <ItemCard key={item.id} item={item} onBuy={buy} onOpen={() => setEditing(item)} />
            ))}
          </AnimatePresence>
        </motion.ul>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Add to your shopping list" : "Edit item"}>
        {editing && (
          <ItemForm
            key={editing === "new" ? "new" : editing.id}
            item={editing === "new" ? undefined : editing}
            onClose={() => setEditing(null)}
            onSaved={put}
            onDeleted={(id) => setItems((xs) => xs?.filter((x) => x.id !== id) ?? xs)}
          />
        )}
      </Modal>
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-xl border border-border bg-card px-4 py-3", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="nums mt-1 truncate text-lg font-semibold">{value}</p>
    </div>
  );
}

function ItemCard({ item, onBuy, onOpen }: { item: ShoppingItem; onBuy: (i: ShoppingItem, c: 1 | -1) => void; onOpen: () => void }) {
  const done = item.bought >= item.quantity;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.25 }}
      className={cn("group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors", done && "opacity-75")}
    >
      <button type="button" onClick={onOpen} className="relative block aspect-[4/3] w-full overflow-hidden bg-muted/50 text-left">
        {item.imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageSrc} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <span className="flex size-full items-center justify-center text-muted-foreground">
            <ShoppingBag className="size-8" />
          </span>
        )}
        {item.priority === "high" && !done && (
          <span className="absolute left-3 top-3 rounded-full bg-[color-mix(in_oklab,var(--destructive)_85%,black)] px-2.5 py-1 text-[0.7rem] font-semibold text-white">
            Priority
          </span>
        )}
        <AnimatePresence>
          {done && (
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
            >
              <Check className="size-3.5" /> Bought
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <button type="button" onClick={onOpen} className="min-w-0 text-left">
            <span className={cn("block truncate font-semibold", done && "line-through decoration-muted-foreground/60")}>{item.name}</span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              {item.category}
              {item.size && ` · Size ${item.size}`}
            </span>
          </button>
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              title="Where to buy"
              className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ExternalLink className="size-4" />
            </a>
          )}
        </div>
        {item.price != null && (
          <p className="nums mt-2 text-sm">
            {money(item.price, item.currency)}
            {item.quantity > 1 && <span className="text-muted-foreground"> each · {money(item.price * item.quantity, item.currency)} total</span>}
          </p>
        )}

        <div className="mt-auto pt-4">
          {/* One segment per item wanted (a bar when there are many). */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="nums">
              {item.bought} of {item.quantity} bought
            </span>
          </div>
          <div className="mt-1.5 flex gap-1">
            {item.quantity <= 12 ? (
              Array.from({ length: item.quantity }, (_, i) => (
                <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", i < item.bought ? "bg-emerald-500" : "bg-muted")} />
              ))
            ) : (
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-emerald-500 transition-[width] duration-300" style={{ width: `${(item.bought / item.quantity) * 100}%` }} />
              </span>
            )}
          </div>
          <div className="mt-3 flex gap-2">
            {!done && (
              <button
                type="button"
                onClick={() => onBuy(item, 1)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Check className="size-4" /> {item.quantity - item.bought > 1 ? "Bought one" : "Bought it"}
              </button>
            )}
            {item.bought > 0 && (
              <button
                type="button"
                onClick={() => onBuy(item, -1)}
                title="Undo one"
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                  done && "flex-1"
                )}
              >
                <Undo2 className="size-4" /> {done && "Undo"}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.li>
  );
}

function ItemForm({
  item,
  onClose,
  onSaved,
  onDeleted,
}: {
  item?: ShoppingItem;
  onClose: () => void;
  onSaved: (i: ShoppingItem) => void;
  onDeleted: (id: string) => void;
}) {
  const [name, setName] = React.useState(item?.name ?? "");
  const [category, setCategory] = React.useState(item?.category ?? "Clothing");
  const [quantity, setQuantity] = React.useState(item?.quantity ?? 1);
  const [price, setPrice] = React.useState(item?.price != null ? String(item.price) : "");
  const [currency, setCurrency] = React.useState(item?.currency ?? "NGN");
  const [size, setSize] = React.useState(item?.size ?? "");
  const [url, setUrl] = React.useState(item?.url ?? "");
  const [notes, setNotes] = React.useState(item?.notes ?? "");
  const [priority, setPriority] = React.useState(item?.priority ?? "medium");
  const [image, setImage] = React.useState<PickedImage>(
    item ? { path: item.imagePath, url: item.imageUrl, preview: item.imageSrc } : noImage
  );
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  /** A shop link fills in the picture (and the name) when they're empty. */
  const fromLink = async () => {
    if (!/^https?:\/\//.test(url) || (image.preview && name)) return;
    try {
      const { preview } = await api<{ preview: LinkPreview }>(`/resources/preview?url=${encodeURIComponent(url)}`);
      if (!image.preview && preview.image?.startsWith("https://")) setImage({ path: null, url: preview.image, preview: preview.image });
      if (!name && preview.title) setName(preview.title.slice(0, 160));
    } catch {
      /* the link stays; no preview */
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const json = {
      name,
      category: category.trim() || "Other",
      quantity,
      price: price.trim() ? Number(price.replace(/,/g, "")) : null,
      currency,
      size: size || null,
      url: url.trim() || null,
      notes: notes || null,
      priority,
      imagePath: image.path,
      imageUrl: image.path ? null : image.url,
    };
    try {
      const r = item
        ? await api<{ item: ShoppingItem }>(`/shopping/${item.id}`, { method: "PATCH", json })
        : await api<{ item: ShoppingItem }>("/shopping", { method: "POST", json });
      onSaved(r.item);
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!item || !window.confirm(`Delete "${item.name}" from your list?`)) return;
    await api(`/shopping/${item.id}`, { method: "DELETE" });
    onDeleted(item.id);
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <ImagePicker value={image} onChange={setImage} />
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted-foreground">What is it?</span>
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} placeholder="e.g. Wrist watch, white singlets" className={fieldClass} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Category</span>
          <input value={category} onChange={(e) => setCategory(e.target.value)} list="shopping-categories" maxLength={60} className={fieldClass} />
          <datalist id="shopping-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">How many</span>
          <div className="flex items-center rounded-lg border border-border bg-background">
            <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Fewer" className="p-2.5 text-muted-foreground hover:text-foreground">
              <Minus className="size-4" />
            </button>
            <input
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Math.min(999, Number(e.target.value.replace(/\D/g, "")) || 1)))}
              inputMode="numeric"
              aria-label="Quantity"
              className="nums w-full min-w-0 bg-transparent text-center text-sm outline-none"
            />
            <button type="button" onClick={() => setQuantity((q) => Math.min(999, q + 1))} aria-label="More" className="p-2.5 text-muted-foreground hover:text-foreground">
              <Plus className="size-4" />
            </button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto_6rem] gap-3">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Price (each)</span>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" pattern="[0-9,]*\.?[0-9]{0,2}" placeholder="Optional" className={fieldClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Currency</span>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={fieldClass}>
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Size</span>
          <input value={size} onChange={(e) => setSize(e.target.value)} maxLength={40} placeholder="L, 42…" className={fieldClass} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Where to buy it (link)</span>
        <input value={url} onChange={(e) => setUrl(e.target.value)} onBlur={fromLink} type="url" placeholder="https://… (fills in the picture for you)" className={fieldClass} />
      </label>
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Priority</legend>
        <div className="grid grid-cols-3 gap-2">
          {(["low", "medium", "high"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriority(p)}
              aria-pressed={priority === p}
              className="rounded-lg border border-border py-2 text-sm capitalize text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-accent aria-pressed:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] aria-pressed:font-medium aria-pressed:text-foreground"
            >
              {p}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Notes</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={5000} placeholder="Colour, brand, shop…" className={cn(fieldClass, "resize-none")} />
      </label>
      {item && (
        <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-destructive">
          <Trash2 className="size-4" /> Delete item
        </button>
      )}
      <FormActions busy={busy} label={item ? "Save" : "Add to list"} onCancel={onClose} error={error} />
    </form>
  );
}
