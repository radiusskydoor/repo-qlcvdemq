"use client";

import { useMemo, useState } from "react";
import {
  META,
  TRACK_LABEL,
  Track,
  matchSchools,
  scoreToRank,
  exactRow,
  subjectsFor,
} from "@/lib/data";

const SUBJECT_HINT: Record<string, string> = {
  不限: "再选不限",
  化: "再选须含化学",
  政: "再选须含政治",
  地: "再选须含地理",
  生: "再选须含生物",
};

export default function Home() {
  const [track, setTrack] = useState<Track>("wuli");
  const [scoreInput, setScoreInput] = useState("");
  const [window, setWindow] = useState(3000);
  const [activeSubjects, setActiveSubjects] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const score = parseInt(scoreInput, 10);
  const validScore = !Number.isNaN(score) && score >= 0 && score <= 750;

  const rank = useMemo(
    () => (validScore ? scoreToRank(score, track) : null),
    [score, track, validScore]
  );
  const row = useMemo(
    () => (validScore ? exactRow(score, track) : null),
    [score, track, validScore]
  );

  const allSubjects = useMemo(() => subjectsFor(track), [track]);

  const matches = useMemo(() => {
    if (rank == null) return [];
    return matchSchools(rank, track, { window, subjects: activeSubjects });
  }, [rank, track, window, activeSubjects]);

  const total = track === "wuli" ? META.wuli_total : META.lishi_total;

  function toggleSubject(s: string) {
    setActiveSubjects((cur) =>
      cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold sm:text-3xl">
            2026 湖北高考志愿填报助手
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            基于 <strong>2026 年湖北一分一段表</strong> 查全省排名，按位次智能匹配
            <strong>全国院校在湖北的招生专业组</strong>（数据年份：{META.years.join("、")}）。
          </p>
        </header>

        {/* Controls */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                首选科目
              </label>
              <div className="flex overflow-hidden rounded-lg border border-slate-300">
                {(["wuli", "lishi"] as Track[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTrack(t)}
                    className={`flex-1 px-3 py-2 text-sm font-medium transition ${
                      track === t
                        ? "bg-blue-600 text-white"
                        : "bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {TRACK_LABEL[t]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="score"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                高考成绩
              </label>
              <input
                id="score"
                type="number"
                inputMode="numeric"
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && setSubmitted(true)}
                placeholder="例如 597"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                位次浮动范围 ±{window.toLocaleString()}
              </label>
              <input
                type="range"
                min={500}
                max={6000}
                step={500}
                value={window}
                onChange={(e) => setWindow(parseInt(e.target.value, 10))}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <button
            onClick={() => setSubmitted(true)}
            disabled={!validScore}
            className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto sm:px-8"
          >
            查询排名并匹配院校
          </button>
          {scoreInput !== "" && !validScore && (
            <p className="mt-2 text-sm text-red-600">请输入 0–750 之间的有效分数。</p>
          )}
        </section>

        {/* Rank result */}
        {submitted && rank != null && (
          <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-5">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <div>
                <div className="text-sm text-slate-600">{TRACK_LABEL[track]} · {score} 分</div>
                <div className="mt-0.5 text-3xl font-bold text-blue-700">
                  全省约第 {rank.toLocaleString()} 位
                </div>
              </div>
              {row && (
                <div className="text-sm text-slate-600">
                  本段（{score}分）<strong>{row.count.toLocaleString()}</strong> 人，
                  累计 <strong>{row.cum.toLocaleString()}</strong> 人
                </div>
              )}
              <div className="text-sm text-slate-500">
                全省{TRACK_LABEL[track]}考生约 {total.toLocaleString()} 人
              </div>
            </div>
          </section>
        )}

        {/* Subject filter + matches */}
        {submitted && rank != null && (
          <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-700">选科要求筛选：</span>
              {allSubjects.map((s) => (
                <button
                  key={s}
                  onClick={() => toggleSubject(s)}
                  title={SUBJECT_HINT[s] ?? s}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    activeSubjects.includes(s)
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {s}
                </button>
              ))}
              {activeSubjects.length > 0 && (
                <button
                  onClick={() => setActiveSubjects([])}
                  className="text-xs text-blue-600 underline"
                >
                  清除
                </button>
              )}
            </div>

            <div className="mb-2 text-sm text-slate-600">
              位次区间 {Math.max(1, rank - window).toLocaleString()} –{" "}
              {(rank + window).toLocaleString()} 内，共匹配到{" "}
              <strong>{matches.length}</strong> 个院校专业组
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100 text-left text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-medium">院校 / 专业组</th>
                    <th className="px-3 py-2 font-medium">选科要求</th>
                    <th className="px-3 py-2 text-right font-medium">投档分</th>
                    <th className="px-3 py-2 text-right font-medium">投档位次</th>
                    <th className="px-3 py-2 text-right font-medium">与你的差距</th>
                    <th className="px-3 py-2 font-medium">备注</th>
                  </tr>
                </thead>
                <tbody>
                  {matches.map((m, i) => (
                    <tr
                      key={`${m.code}-${i}`}
                      className="border-t border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-900">{m.school}</div>
                        <div className="text-xs text-slate-500">
                          {m.group ? `第${m.group}组` : m.code} · {m.year}年
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-xs ${
                            m.subject === "不限"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-amber-100 text-amber-700"
                          }`}
                          title={SUBJECT_HINT[m.subject] ?? m.subject}
                        >
                          {m.subject}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{m.score}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {m.rank.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        <span
                          className={
                            m.rankDiff <= 0 ? "text-green-600" : "text-orange-600"
                          }
                        >
                          {m.rankDiff <= 0 ? "稳 " : "冲 "}
                          {m.rankDiff > 0 ? "+" : ""}
                          {m.rankDiff.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">{m.note}</td>
                    </tr>
                  ))}
                  {matches.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                        该位次区间内暂无匹配院校，试试调大浮动范围或取消选科筛选。
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              说明：投档位次由各院校专业组 2025 年投档线经 2026 一分一段表换算得到，仅供参考；
              “冲/稳” 以你的位次为基准（投档位次小于你的位次为“冲”，反之为“稳”）。
              实际录取以官方公布为准。
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
