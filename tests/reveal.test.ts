import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeCountdown,
  DEFAULT_REVEAL_AT,
  getRevealStatus,
  parseRevealAt,
} from "../lib/reveal.ts";

describe("reveal-time logic", () => {
  it("locks /book before REVEAL_AT", () => {
    const target = "2027-01-01T00:00:00+05:30";
    const oneHourBefore = Date.parse(target) - 3600_000;
    const status = getRevealStatus(target, oneHourBefore);

    assert.equal(status.isRevealed, false);
    assert.equal(status.remainingMs, 3600_000);
  });

  it("opens /book exactly at and after REVEAL_AT", () => {
    const target = "2027-01-01T00:00:00+05:30";
    const exact = Date.parse(target);
    const after = exact + 5000;

    assert.equal(getRevealStatus(target, exact).isRevealed, true);
    assert.equal(getRevealStatus(target, exact).remainingMs, 0);
    assert.equal(getRevealStatus(target, after).isRevealed, true);
  });

  it("falls back to DEFAULT_REVEAL_AT when env var is missing or invalid", () => {
    const defaultMs = Date.parse(DEFAULT_REVEAL_AT);
    assert.equal(parseRevealAt(undefined).ms, defaultMs);
    assert.equal(parseRevealAt("not-a-date").ms, defaultMs);
  });

  it("computes days, hours, minutes, seconds accurately", () => {
    const ms =
      2 * 86400_000 + 3 * 3600_000 + 4 * 60_000 + 5 * 1000;
    const parts = computeCountdown(ms);
    assert.deepEqual(parts, {
      days: 2,
      hours: 3,
      minutes: 4,
      seconds: 5,
      isComplete: false,
    });
    assert.equal(computeCountdown(0).isComplete, true);
  });
});
