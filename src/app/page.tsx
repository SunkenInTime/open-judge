"use client";

import {
  ArrowRight,
  BarChart3,
  Check,
  Database,
  FileDown,
  KeyRound,
  ListChecks,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trophy,
  Upload,
  UserRound,
} from "lucide-react";
import { useMutation } from "convex/react";
import { useMemo, useState } from "react";

import { api } from "../../convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  HackathonResultRow,
  parseHackathonResultsCsv,
} from "@/lib/csv";

type Criterion = {
  id: string;
  name: string;
  maxPoints: number;
};

type Submission = {
  id: string;
  team: string;
  project: string;
  track: string;
  url: string;
  scores: Record<string, number[]>;
};

const initialCriteria: Criterion[] = [
  { id: "creativity", name: "Creativity", maxPoints: 10 },
  { id: "execution", name: "Execution", maxPoints: 10 },
  { id: "impact", name: "Impact", maxPoints: 5 },
];

const initialSubmissions: Submission[] = [
  {
    id: "1",
    team: "Circuit House",
    project: "QueuePilot",
    track: "Operations",
    url: "https://devpost.com/software/queuepilot",
    scores: { creativity: [8, 9], execution: [7, 8], impact: [4, 5] },
  },
  {
    id: "2",
    team: "Null Pointers",
    project: "CareSync",
    track: "Health",
    url: "https://devpost.com/software/caresync",
    scores: { creativity: [9], execution: [8], impact: [5] },
  },
  {
    id: "3",
    team: "Stack Snacks",
    project: "PantryMap",
    track: "Civic",
    url: "https://devpost.com/software/pantrymap",
    scores: { creativity: [7], execution: [9], impact: [4] },
  },
  {
    id: "4",
    team: "Late Merge",
    project: "Briefly",
    track: "AI",
    url: "https://devpost.com/software/briefly",
    scores: { creativity: [], execution: [], impact: [] },
  },
];

function average(values: number[]) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function totalForSubmission(submission: Submission, criteria: Criterion[]) {
  return criteria.reduce(
    (sum, criterion) => sum + average(submission.scores[criterion.id] ?? []),
    0,
  );
}

export default function Home() {
  const upsertResultsCsv = useMutation(api.imports.upsertResultsCsv);
  const [mode, setMode] = useState<"judge" | "admin">("judge");
  const [hackathonCode, setHackathonCode] = useState("OPEN-2026");
  const [judgeName, setJudgeName] = useState("");
  const [judgeReady, setJudgeReady] = useState(false);
  const [judgeStep, setJudgeStep] = useState<"access" | "find" | "rate">(
    "access",
  );
  const [returnedToFind, setReturnedToFind] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [criteria, setCriteria] = useState(initialCriteria);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [devpostUrl, setDevpostUrl] = useState(
    "https://open-judge.devpost.com",
  );
  const [newCriterion, setNewCriterion] = useState({ name: "", maxPoints: 10 });
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [importStatus, setImportStatus] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  const selectedSubmission = submissions.find(
    (submission) => submission.id === selectedId,
  );

  const filteredSubmissions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return submissions;
    return submissions.filter((submission) =>
      [submission.team, submission.project, submission.track]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
  }, [query, submissions]);

  const rankedSubmissions = useMemo(
    () =>
      [...submissions].sort(
        (a, b) => totalForSubmission(b, criteria) - totalForSubmission(a, criteria),
      ),
    [criteria, submissions],
  );

  function addCriterion() {
    if (!newCriterion.name.trim() || newCriterion.maxPoints <= 0) return;
    const id = newCriterion.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    setCriteria((current) => [
      ...current,
      { id: `${id}-${current.length + 1}`, ...newCriterion },
    ]);
    setNewCriterion({ name: "", maxPoints: 10 });
  }

  function submitScores() {
    if (!selectedSubmission) return;
    setSubmissions((current) =>
      current.map((submission) => {
        if (submission.id !== selectedSubmission.id) return submission;
        const nextScores = { ...submission.scores };
        for (const criterion of criteria) {
          const raw = draftScores[criterion.id];
          if (!raw) continue;
          const score = Math.min(Number(raw), criterion.maxPoints);
          if (!Number.isFinite(score)) continue;
          nextScores[criterion.id] = [...(nextScores[criterion.id] ?? []), score];
        }
        return { ...submission, scores: nextScores };
      }),
    );
    setDraftScores({});
    setSelectedId("");
    setReturnedToFind(true);
    setJudgeStep("find");
  }

  async function importRows(rows: HackathonResultRow[], source: string) {
    if (!rows.length) {
      setImportStatus(`${source} did not contain any submissions.`);
      return;
    }

    setIsImporting(true);
    setImportStatus(`Importing ${rows.length} submissions from ${source}...`);
    try {
      const result = await upsertResultsCsv({
        hackathonName: hackathonCode,
        hackathonCode,
        rows,
      });
      setSubmissions(
        rows.map((row, index) => ({
          id: row.devpostUrl || `${source}-${index}`,
          team: row.title,
          project: row.title,
          track: row.desiredPrizes[0] ?? "General",
          url: row.devpostUrl,
          scores: {},
        })),
      );
      setSelectedId("");
      setReturnedToFind(false);
      setJudgeStep(judgeReady ? "find" : "access");
      setImportStatus(
        `${source}: ${result.inserted} new, ${result.updated} updated, ${result.total} total.`,
      );
    } catch (error) {
      setImportStatus(
        error instanceof Error ? error.message : `Could not import ${source}.`,
      );
    } finally {
      setIsImporting(false);
    }
  }

  async function uploadCsv(file: File | null) {
    if (!file) return;
    const text = await file.text();
    await importRows(parseHackathonResultsCsv(text), file.name);
  }

  async function loadDemoData() {
    setIsImporting(true);
    try {
      const response = await fetch("/api/demo-results");
      if (!response.ok) throw new Error("Could not load demo-export.csv.");
      const text = await response.text();
      await importRows(parseHackathonResultsCsv(text), "demo-export.csv");
    } catch (error) {
      setImportStatus(
        error instanceof Error ? error.message : "Could not load demo data.",
      );
      setIsImporting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f7f4] text-stone-950">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-5 sm:px-7 lg:px-10">
        <header className="flex flex-col gap-4 border-b border-stone-250 pb-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-600">
            <ShieldCheck className="size-4" />
            Open Judge
          </div>
          <div className="inline-grid h-10 grid-cols-2 rounded-md border border-stone-250 bg-white p-1">
            <button
              className={`rounded px-4 text-sm font-medium transition-colors ${
                mode === "judge" ? "bg-stone-950 text-white" : "text-stone-600"
              }`}
              onClick={() => setMode("judge")}
            >
              Judge
            </button>
            <button
              className={`rounded px-4 text-sm font-medium transition-colors ${
                mode === "admin" ? "bg-stone-950 text-white" : "text-stone-600"
              }`}
              onClick={() => setMode("admin")}
            >
              Admin
            </button>
          </div>
        </header>

        {mode === "judge" ? (
          <section className="flex flex-1 flex-col gap-6 py-6">
            <div className="grid gap-3 border-b border-stone-250 pb-5 md:grid-cols-4">
              {[
                ["access", "Access"],
                ["find", "Find team"],
                ["rate", "Rate"],
                ["return", "Back to teams"],
              ].map(([step, label], index) => {
                const isActive =
                  step === judgeStep ||
                  (step === "return" && judgeStep === "find" && returnedToFind);
                const isComplete =
                  (step === "access" && judgeReady) ||
                  (step === "find" && judgeStep === "rate") ||
                  (step === "rate" && returnedToFind);
                return (
                  <div
                    key={step}
                    className={`flex min-h-16 items-center gap-3 rounded-md border px-3 ${
                      isActive
                        ? "border-stone-950 bg-white"
                        : "border-stone-250 bg-transparent"
                    }`}
                  >
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        isComplete
                          ? "bg-stone-950 text-white"
                          : isActive
                            ? "border border-stone-950 text-stone-950"
                            : "border border-stone-250 text-stone-500"
                      }`}
                    >
                      {isComplete ? <Check className="size-3.5" /> : index + 1}
                    </span>
                    <span className="text-sm font-medium text-stone-800">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>

            {judgeStep === "access" ? (
              <section className="mx-auto w-full max-w-xl space-y-5 py-8">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    Judge access
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-stone-600">
                    Enter the event code and your name to begin.
                  </p>
                </div>
                <div className="space-y-4 border-y border-stone-250 py-5">
                  <div className="space-y-2">
                    <Label htmlFor="code">Hackathon code</Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-3 size-4 text-stone-400" />
                      <Input
                        id="code"
                        className="pl-9 uppercase"
                        value={hackathonCode}
                        onChange={(event) => setHackathonCode(event.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="judge">Judge name</Label>
                    <div className="relative">
                      <UserRound className="absolute left-3 top-3 size-4 text-stone-400" />
                      <Input
                        id="judge"
                        className="pl-9"
                        placeholder="Dara"
                        value={judgeName}
                        onChange={(event) => setJudgeName(event.target.value)}
                      />
                    </div>
                  </div>
                  <Button
                    className="w-full"
                    disabled={!hackathonCode.trim() || !judgeName.trim()}
                    onClick={() => {
                      setJudgeReady(true);
                      setSelectedId("");
                      setReturnedToFind(false);
                      setJudgeStep("find");
                    }}
                  >
                    Continue to teams
                    <ArrowRight />
                  </Button>
                </div>
              </section>
            ) : null}

            {judgeStep === "find" ? (
              <section className="mx-auto w-full max-w-3xl space-y-5 py-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight">
                      Find a team
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-stone-600">
                      Search the project in front of you, then open its scorecard.
                    </p>
                  </div>
                  <Badge>{judgeName || "Judge"}</Badge>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-3 size-4 text-stone-400" />
                  <Input
                    id="search"
                    className="pl-9"
                    placeholder="Search team, project, or track"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
                <div className="divide-y divide-stone-200 border-y border-stone-250">
                  {filteredSubmissions.map((submission) => (
                    <button
                      key={submission.id}
                      className="grid w-full gap-3 px-1 py-4 text-left transition-colors hover:bg-white sm:grid-cols-[1fr_auto] sm:items-center"
                      onClick={() => {
                        setSelectedId(submission.id);
                        setReturnedToFind(false);
                        setJudgeStep("rate");
                      }}
                    >
                      <span>
                        <span className="block text-base font-semibold text-stone-950">
                          {submission.team}
                        </span>
                        <span className="block text-sm text-stone-500">
                          {submission.project}
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <Badge>{submission.track}</Badge>
                        <ArrowRight className="size-4 text-stone-500" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {judgeStep === "rate" && selectedSubmission ? (
              <section className="mx-auto w-full max-w-3xl py-5">
                <div className="flex flex-col gap-4 border-b border-stone-250 pb-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <Badge>{selectedSubmission.track}</Badge>
                    <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                      {selectedSubmission.team}
                    </h2>
                    <p className="mt-1 text-sm text-stone-600">
                      {selectedSubmission.project} · {selectedSubmission.url}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedId("");
                      setDraftScores({});
                      setReturnedToFind(true);
                      setJudgeStep("find");
                    }}
                  >
                    <RotateCcw />
                    Back to teams
                  </Button>
                </div>
                <div className="mt-6 space-y-4">
                  {criteria.map((criterion) => (
                    <div
                      key={criterion.id}
                      className="grid gap-3 border-b border-stone-200 pb-4 sm:grid-cols-[1fr_160px]"
                    >
                      <div>
                        <Label htmlFor={criterion.id}>{criterion.name}</Label>
                        <p className="mt-1 text-sm text-stone-500">
                          Score out of {criterion.maxPoints}. Current average:{" "}
                          {average(
                            selectedSubmission.scores[criterion.id] ?? [],
                          ).toFixed(1)}
                        </p>
                      </div>
                      <Input
                        id={criterion.id}
                        type="number"
                        min={0}
                        max={criterion.maxPoints}
                        placeholder={`0-${criterion.maxPoints}`}
                        value={draftScores[criterion.id] ?? ""}
                        onChange={(event) =>
                          setDraftScores((current) => ({
                            ...current,
                            [criterion.id]: event.target.value,
                          }))
                        }
                      />
                    </div>
                  ))}
                  <Button
                    disabled={!Object.keys(draftScores).length}
                    onClick={submitScores}
                  >
                    <ListChecks />
                    Submit and find next team
                  </Button>
                </div>
              </section>
            ) : null}
          </section>
        ) : (
          <section className="grid flex-1 gap-8 py-6 lg:grid-cols-[minmax(0,1fr)_420px]">
            <div className="space-y-8">
              <section className="border-b border-stone-250 pb-7">
                <div className="flex items-center gap-2 text-sm font-medium text-stone-600">
                  <FileDown className="size-4" />
                  Devpost import
                </div>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                  Bring in the hackathon, tracks, and submitted projects.
                </h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                  <Input
                    value={devpostUrl}
                    onChange={(event) => setDevpostUrl(event.target.value)}
                    placeholder="https://your-hackathon.devpost.com"
                  />
                  <Button>
                    Import from Devpost
                    <ArrowRight />
                  </Button>
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <Button asChild variant="outline" disabled={isImporting}>
                    <label>
                      <Upload />
                      Upload results CSV
                      <input
                        className="sr-only"
                        type="file"
                        accept=".csv,text/csv"
                        onChange={(event) => {
                          void uploadCsv(event.target.files?.[0] ?? null);
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={isImporting}
                    onClick={() => void loadDemoData()}
                  >
                    <Database />
                    Load demo data
                  </Button>
                </div>
                {importStatus ? (
                  <p className="mt-3 text-sm text-stone-600">{importStatus}</p>
                ) : null}
              </section>

              <section>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight">
                      Scoring criteria
                    </h2>
                    <p className="mt-1 text-sm text-stone-600">
                      Judges see these fields exactly when they score a team.
                    </p>
                  </div>
                  <Badge>{criteria.length} criteria</Badge>
                </div>
                <div className="mt-5 divide-y divide-stone-200 border-y border-stone-250">
                  {criteria.map((criterion) => (
                    <div
                      key={criterion.id}
                      className="grid gap-3 py-4 sm:grid-cols-[1fr_120px]"
                    >
                      <div className="font-medium">{criterion.name}</div>
                      <div className="text-sm text-stone-600">
                        {criterion.maxPoints} pts
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_120px_auto]">
                  <Input
                    placeholder="Criterion name"
                    value={newCriterion.name}
                    onChange={(event) =>
                      setNewCriterion((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                  />
                  <Input
                    type="number"
                    min={1}
                    value={newCriterion.maxPoints}
                    onChange={(event) =>
                      setNewCriterion((current) => ({
                        ...current,
                        maxPoints: Number(event.target.value),
                      }))
                    }
                  />
                  <Button onClick={addCriterion}>
                    <Plus />
                    Add
                  </Button>
                </div>
              </section>
            </div>

            <aside className="space-y-6 border-t border-stone-250 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <section>
                <div className="flex items-center gap-2 text-sm font-medium text-stone-600">
                  <BarChart3 className="size-4" />
                  Rankings
                </div>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                  Current leaderboard
                </h2>
                <div className="mt-5 divide-y divide-stone-200 border-y border-stone-250">
                  {rankedSubmissions.map((submission, index) => (
                    <div
                      key={submission.id}
                      className="grid grid-cols-[32px_1fr_auto] items-center gap-3 py-4"
                    >
                      <div className="flex size-8 items-center justify-center rounded-full bg-white text-sm font-semibold">
                        {index + 1}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{submission.team}</div>
                        <div className="text-xs text-stone-500">
                          {submission.project}
                        </div>
                      </div>
                      <div className="text-sm font-semibold">
                        {totalForSubmission(submission, criteria).toFixed(1)}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              <section className="border-t border-stone-250 pt-6">
                <div className="flex items-center gap-2 text-sm font-medium text-stone-600">
                  <Trophy className="size-4" />
                  Admin notes
                </div>
                <Textarea
                  className="mt-3"
                  placeholder="Private notes for organizers."
                />
              </section>
            </aside>
          </section>
        )}
      </div>
    </main>
  );
}
