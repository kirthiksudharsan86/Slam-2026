export interface AnswerInput {
  promptId: string;
  body: string;
}

export interface SubmissionInput {
  name: string;
  isAnonymous: boolean;
  answers: AnswerInput[];
}

export interface NameValidationResult {
  ok: boolean;
  trimmed: string;
  error: string | null;
}

export function validateName(rawName: unknown): NameValidationResult {
  if (typeof rawName !== "string") {
    return {
      ok: false,
      trimmed: "",
      error: "Please enter your name.",
    };
  }

  const trimmed = rawName.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      trimmed: "",
      error: "Your name cannot be empty.",
    };
  }

  return {
    ok: true,
    trimmed,
    error: null,
  };
}

export interface SubmissionValidationResult {
  ok: boolean;
  error: string | null;
  data: SubmissionInput | null;
}

export function validateSubmissionPayload(
  payload: unknown
): SubmissionValidationResult {
  if (typeof payload !== "object" || payload === null) {
    return {
      ok: false,
      error: "Invalid submission payload.",
      data: null,
    };
  }

  const record = payload as Record<string, unknown>;
  const nameCheck = validateName(record.name);
  if (!nameCheck.ok) {
    return {
      ok: false,
      error: nameCheck.error,
      data: null,
    };
  }

  const isAnonymous = Boolean(record.isAnonymous);
  const rawAnswers = record.answers;
  const answers: AnswerInput[] = [];

  if (Array.isArray(rawAnswers)) {
    for (const item of rawAnswers) {
      if (typeof item !== "object" || item === null) continue;
      const entry = item as Record<string, unknown>;
      const promptId =
        typeof entry.promptId === "string" ? entry.promptId.trim() : "";
      const body = typeof entry.body === "string" ? entry.body : "";
      if (promptId.length === 0) continue;
      // Preserve empty vs non-empty: only persist non-whitespace answers
      if (body.trim().length > 0) {
        answers.push({ promptId, body });
      }
    }
  }

  return {
    ok: true,
    error: null,
    data: {
      name: nameCheck.trimmed,
      isAnonymous,
      answers,
    },
  };
}
