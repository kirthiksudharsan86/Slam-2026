export interface PromptRow {
  id: string;
  label: string;
  position: number;
  active: boolean;
  created_at: string;
}

export interface ReplyRow {
  id: string;
  submission_id: string;
  name: string;
  is_anonymous: boolean;
  prompt_id: string | null;
  body: string | null;
  created_at: string;
  ip_hash: string | null;
  user_agent: string | null;
}

export interface PublicReplyRow {
  id: string;
  submission_id: string;
  display_name: string;
  is_anonymous: boolean;
  prompt_id: string | null;
  body: string | null;
  created_at: string;
}

export type ActivityEvent =
  | "reply_submitted"
  | "submit_failed"
  | "admin_login"
  | "admin_login_rejected"
  | "export"
  | "prompt_updated";

export interface ActivityLogRow {
  id: number;
  event: string;
  payload: Record<string, unknown> | null;
  ip_hash: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface BookAnswerItem {
  id: string;
  promptId: string | null;
  promptLabel: string;
  body: string;
}

export interface BookEntry {
  submissionId: string;
  displayName: string;
  realName?: string;
  isAnonymous: boolean;
  createdAt: string;
  answers: BookAnswerItem[];
}
