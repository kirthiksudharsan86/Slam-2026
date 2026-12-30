"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  Power,
  X,
} from "lucide-react";
import type { PromptRow } from "@/lib/supabase/types";

export function PromptManager({
  initialPrompts,
}: {
  initialPrompts: PromptRow[];
}) {
  const [prompts, setPrompts] = useState<PromptRow[]>(initialPrompts);
  const [newLabel, setNewLabel] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) {
      setError("Please enter a prompt question.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: trimmed }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        prompt?: PromptRow;
        error?: string;
      };
      if (!res.ok || !body.prompt) {
        setError(body.error ?? "Failed to add prompt.");
        return;
      }
      setPrompts((prev) => [...prev, body.prompt!]);
      setNewLabel("");
    } catch {
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(id: string) {
    const trimmed = editingLabel.trim();
    if (!trimmed) {
      setError("Prompt label cannot be empty.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/prompts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, label: trimmed }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        prompt?: PromptRow;
        error?: string;
      };
      if (!res.ok || !body.prompt) {
        setError(body.error ?? "Failed to update prompt.");
        return;
      }
      setPrompts((prev) => prev.map((p) => (p.id === id ? body.prompt! : p)));
      setEditingId(null);
    } catch {
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleActive(prompt: PromptRow) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/prompts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: prompt.id, active: !prompt.active }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        prompt?: PromptRow;
        error?: string;
      };
      if (!res.ok || !body.prompt) {
        setError(body.error ?? "Failed to update prompt status.");
        return;
      }
      setPrompts((prev) =>
        prev.map((p) => (p.id === prompt.id ? body.prompt! : p))
      );
    } catch {
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= prompts.length) return;

    const next = [...prompts];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(target, 0, moved);

    const updated = next.map((p, i) => ({ ...p, position: i + 1 }));
    setPrompts(updated);
    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/prompts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: updated.map((p) => p.id) }),
      });
      if (!res.ok) {
        setPrompts(prompts);
        setError("Failed to save new order.");
      }
    } catch {
      setPrompts(prompts);
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#2b2135]">
          Prompt Manager
        </h1>
        <p className="mt-1 text-sm text-[#6e6179]">
          Add, edit, reorder, or deactivate questions shown on the public form.
        </p>
      </div>

      {/* Add prompt */}
      <form
        onSubmit={handleAdd}
        className="paper-card flex flex-col gap-3 rounded-3xl border-2 border-[#f2e8da] bg-white/95 p-5 sm:flex-row"
      >
        <input
          type="text"
          value={newLabel}
          disabled={busy}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Add a new prompt question..."
          className="flex-1 rounded-2xl border-2 border-[#eadfce] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#9b5de5] focus:ring-4 focus:ring-[#9b5de5]/15"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#ff6b9d] to-[#9b5de5] px-5 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Add prompt
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-[#ffc9c9] bg-[#fff5f5] px-4 py-2.5 text-sm font-semibold text-[#c92a2a]"
        >
          {error}
        </p>
      )}

      {/* List */}
      <div className="space-y-3">
        {prompts.map((prompt, index) => {
          const isEditing = editingId === prompt.id;
          return (
            <div
              key={prompt.id}
              className={`paper-card flex flex-col gap-3 rounded-3xl border-2 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                prompt.active
                  ? "border-[#f2e8da] bg-white/95"
                  : "border-[#e5e0e8] bg-[#f7f4f9] opacity-75"
              }`}
            >
              <div className="flex flex-1 items-center gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ffe3ec] text-xs font-extrabold text-[#c2255c]">
                  {index + 1}
                </span>

                {isEditing ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={editingLabel}
                      onChange={(e) => setEditingLabel(e.target.value)}
                      className="min-w-[200px] flex-1 rounded-xl border-2 border-[#9b5de5] bg-white px-3 py-1.5 text-sm outline-none"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSaveEdit(prompt.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#176b48] text-white"
                      aria-label="Save"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#eadfce] text-[#2b2135]"
                      aria-label="Cancel"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex-1">
                    <p className="font-bold text-[#2b2135]">{prompt.label}</p>
                    <span className="text-xs font-semibold text-[#8e7d99]">
                      {prompt.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy || index === 0}
                  onClick={() => handleMove(index, -1)}
                  aria-label="Move up"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#eadfce] bg-white text-[#52435e] hover:border-[#9b5de5] disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy || index === prompts.length - 1}
                  onClick={() => handleMove(index, 1)}
                  aria-label="Move down"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#eadfce] bg-white text-[#52435e] hover:border-[#9b5de5] disabled:opacity-40"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditingId(prompt.id);
                    setEditingLabel(prompt.label);
                  }}
                  aria-label="Edit prompt"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#eadfce] bg-white text-[#52435e] hover:border-[#9b5de5]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggleActive(prompt)}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    prompt.active
                      ? "bg-[#ffe3ec] text-[#c2255c] hover:bg-[#ffc2d6]"
                      : "bg-[#d0f4de] text-[#176b48] hover:bg-[#b2f2bb]"
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {prompt.active ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
