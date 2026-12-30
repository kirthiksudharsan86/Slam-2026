export interface RevealStatus {
  isRevealed: boolean;
  revealAtIso: string;
  revealAtMs: number;
  remainingMs: number;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isComplete: boolean;
}

export const DEFAULT_REVEAL_AT = "2027-01-01T00:00:00+05:30";

export function parseRevealAt(raw: string | undefined): {
  iso: string;
  ms: number;
} {
  const candidate = raw && raw.trim().length > 0 ? raw.trim() : DEFAULT_REVEAL_AT;
  const parsed = Date.parse(candidate);

  if (Number.isNaN(parsed)) {
    const fallbackMs = Date.parse(DEFAULT_REVEAL_AT);
    return {
      iso: new Date(fallbackMs).toISOString(),
      ms: fallbackMs,
    };
  }

  return {
    iso: new Date(parsed).toISOString(),
    ms: parsed,
  };
}

export function getRevealStatus(
  rawRevealAt: string | undefined,
  nowMs: number = Date.now()
): RevealStatus {
  const { iso, ms } = parseRevealAt(rawRevealAt);
  const remainingMs = Math.max(0, ms - nowMs);
  return {
    isRevealed: nowMs >= ms,
    revealAtIso: iso,
    revealAtMs: ms,
    remainingMs,
  };
}

export function computeCountdown(remainingMs: number): CountdownParts {
  if (remainingMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isComplete: true,
    };
  }

  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    isComplete: false,
  };
}
