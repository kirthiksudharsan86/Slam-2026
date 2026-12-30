import type { PromptRow, ReplyRow } from "@/lib/supabase/types";

export interface ExportRow {
  id: string;
  submission_id: string;
  real_name: string;
  is_anonymous: boolean;
  prompt_label: string;
  body: string;
  created_at: string;
}

function neutralizeCsvFormula(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function escapeCsvCell(raw: string | boolean | null | undefined): string {
  if (raw === null || raw === undefined) return "";
  const str = neutralizeCsvFormula(String(raw));
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildExportRows(
  replies: ReplyRow[],
  prompts: PromptRow[]
): ExportRow[] {
  const promptMap = new Map<string, string>();
  for (const p of prompts) {
    promptMap.set(p.id, p.label);
  }

  return replies.map((r) => ({
    id: r.id,
    submission_id: r.submission_id,
    real_name: r.name,
    is_anonymous: r.is_anonymous,
    prompt_label: r.prompt_id
      ? (promptMap.get(r.prompt_id) ?? "Removed prompt")
      : "(Name only)",
    body: r.body ?? "",
    created_at: r.created_at,
  }));
}

export function serializeToCsv(rows: ExportRow[]): string {
  const headers: (keyof ExportRow)[] = [
    "id",
    "submission_id",
    "real_name",
    "is_anonymous",
    "prompt_label",
    "body",
    "created_at",
  ];

  const lines: string[] = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((key) => escapeCsvCell(row[key])).join(","));
  }
  return lines.join("\r\n");
}
