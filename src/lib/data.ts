import yfyd from "@/data/yifenyiduan.json";
import toudang from "@/data/toudang.json";
import meta from "@/data/meta.json";

export type Track = "wuli" | "lishi";

export interface YfydRow {
  score: number;
  count: number;
  cum: number;
}

export interface ToudangRow {
  year: number;
  first: string;
  code: string;
  school: string;
  group: string;
  subject: string;
  score: number;
  rank: number;
  note: string;
}

export const YFYD: Record<Track, YfydRow[]> = yfyd as Record<Track, YfydRow[]>;
export const TOUDANG: Record<Track, ToudangRow[]> = toudang as Record<Track, ToudangRow[]>;
export const META = meta as {
  yfyd_wuli: number;
  yfyd_lishi: number;
  toudang_wuli: number;
  toudang_lishi: number;
  years: number[];
  wuli_total: number;
  lishi_total: number;
};

export const TRACK_LABEL: Record<Track, string> = {
  wuli: "首选物理",
  lishi: "首选历史",
};

/**
 * Convert a score to a province rank (位次) using the 一分一段表.
 * Rank = number of students scoring >= the given score.
 * Rows are sorted high-score-first.
 */
export function scoreToRank(score: number, track: Track): number | null {
  const rows = YFYD[track];
  if (rows.length === 0) return null;
  const maxScore = rows[0].score;
  const minScore = rows[rows.length - 1].score;
  if (score > maxScore) return rows[0].cum; // above top band
  if (score < minScore) return rows[rows.length - 1].cum; // below table
  // smallest listed score that is >= query; its cum = students scoring >= query
  let ans = rows[0].cum;
  for (const r of rows) {
    if (r.score >= score) {
      ans = r.cum; // keep updating; lower score (still >= query) => larger cum
    } else {
      break;
    }
  }
  return ans;
}

/** The exact 一分一段 row for a score (if the score is listed). */
export function exactRow(score: number, track: Track): YfydRow | null {
  return YFYD[track].find((r) => r.score === score) ?? null;
}

export interface MatchOptions {
  window: number; // +/- rank window
  subjects?: string[]; // filter by 选科要求 (empty/undefined = all)
  years?: number[];
}

export interface MatchResult extends ToudangRow {
  rankDiff: number; // school投档位次 - studentRank (negative => school easier/lower line)
}

/**
 * Find schools (院校专业组) whose 投档位次 falls within +/- window of the
 * student's rank. Returns rows sorted by ascending 投档位次 (best schools first).
 */
export function matchSchools(
  studentRank: number,
  track: Track,
  opts: MatchOptions
): MatchResult[] {
  const lo = studentRank - opts.window;
  const hi = studentRank + opts.window;
  const subjSet = opts.subjects && opts.subjects.length > 0 ? new Set(opts.subjects) : null;
  const yearSet = opts.years && opts.years.length > 0 ? new Set(opts.years) : null;
  return TOUDANG[track]
    .filter((r) => r.rank >= lo && r.rank <= hi)
    .filter((r) => (subjSet ? subjSet.has(r.subject) : true))
    .filter((r) => (yearSet ? yearSet.has(r.year) : true))
    .map((r) => ({ ...r, rankDiff: r.rank - studentRank }))
    .sort((a, b) => a.rank - b.rank);
}

/** Distinct 选科要求 values present for a track. */
export function subjectsFor(track: Track): string[] {
  return Array.from(new Set(TOUDANG[track].map((r) => r.subject))).sort();
}
