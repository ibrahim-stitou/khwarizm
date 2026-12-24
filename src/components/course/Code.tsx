"use client";

import confetti from "canvas-confetti";
import { CircleCheck, Eye, EyeOff, Lightbulb, Pencil, Play, RotateCcw, Square } from "lucide-react";
import { useState } from "react";
import { CodeEditor } from "@/components/code/CodeEditor";
import { Highlighted } from "@/components/code/Highlighted";
import { RunOutput } from "@/components/code/RunOutput";
import { sameOutput, useRunner } from "@/components/code/useRunner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { solveId } from "@/lib/course";
import type { CodeBlockData, Difficulty, Solved } from "@/lib/courseContent";
import { cn } from "@/lib/utils";
import { SOLVE_XP } from "@/lib/xp";
import { useDrafts } from "@/store/drafts";
import { useProgress } from "@/store/progress";
import { Figure, Rich } from "./Text";

const Printed = ({ label, text }: { label: string; text: string }) => (
  <div className="overflow-hidden rounded-lg border bg-bg">
    <p className="border-b bg-panel-2/60 px-3 py-1.5 text-xs text-muted">{label}</p>
    <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[13px] leading-5">{text}</pre>
  </div>
);

/** An example of the course: guess what it prints, run it, change it. */
export function Example({ block, prelude }: { block: CodeBlockData; prelude?: string }) {
  const { t } = useI18n();
  const runner = useRunner();
  const [code, setCode] = useState(block.code);
  const [editing, setEditing] = useState(false);
  const [shown, setShown] = useState(false);
  const running = runner.stage !== null;
  const ran = running || runner.result !== null;
  const run = () => void runner.run("python", { code, prelude });

  return (
    <div className="my-5 space-y-2" data-testid="example">
      {editing ? (
        <CodeEditor value={code} onChange={setCode} onRun={run} label={t.course.codeLabel} lang="python" />
      ) : (
        <pre className="overflow-x-auto rounded-lg border bg-panel-2 px-4 py-3 font-mono text-[13px] leading-5">
          <Highlighted code={code} lang="python" />
        </pre>
      )}
      {block.out && !ran && !shown && !editing && <p className="text-xs text-muted">{t.course.guess}</p>}
      <div className="flex flex-wrap gap-2">
        {running ? (
          <Button variant="outline" onClick={runner.stop} className="max-sm:h-11">
            <Square /> {t.run.stop}
          </Button>
        ) : (
          <Button variant="primary" onClick={run} className="max-sm:h-11">
            <Play /> {t.course.run}
          </Button>
        )}
        {!editing && (
          <Button variant="outline" onClick={() => setEditing(true)} className="max-sm:h-11">
            <Pencil /> {t.course.edit}
          </Button>
        )}
        {editing && (
          <Button
            variant="ghost"
            onClick={() => {
              setCode(block.code);
              setEditing(false);
              runner.clear();
            }}
            disabled={running}
            className="max-sm:h-11"
          >
            <RotateCcw /> {t.course.reset}
          </Button>
        )}
        {block.out && !ran && !shown && !editing && (
          <Button variant="ghost" onClick={() => setShown(true)} className="max-sm:h-11">
            <Eye /> {t.course.showOutput}
          </Button>
        )}
      </div>
      {ran ? <RunOutput state={runner} /> : shown && block.out && <Printed label={t.course.prints} text={block.out} />}
    </div>
  );
}

const LEVEL_INK: Record<Difficulty, string> = { E: "text-success border-success/40", M: "text-compare border-compare/50", H: "text-danger border-danger/40" };

export const Level = ({ level }: { level: Difficulty }) => {
  const { t } = useI18n();
  return <span className={cn("shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-medium", LEVEL_INK[level])}>{t.course.levels[level]}</span>;
};

/** A solved problem of the course, turned around: you try first, the book answers when asked. */
export function SolveIt({ id, problem }: { id: string; problem: Solved }) {
  const { t } = useI18n();
  const runner = useRunner();
  const key = solveId(problem.n);
  const start = problem.code.start ?? "";
  const expected = problem.code.out ?? "";
  const draft = useDrafts((s) => s.code[key]);
  const code = draft ?? start;
  const solved = useProgress((s) => key in s.completed);
  const [verdict, setVerdict] = useState<"first" | "again" | "wrong" | null>(null);
  const [idea, setIdea] = useState(false);
  const [solution, setSolution] = useState(false);
  const running = runner.stage !== null;

  const run = async () => {
    setVerdict(null);
    const printed = await runner.run("python", { code, prelude: problem.prelude });
    if (printed === null) return;
    if (!sameOutput(printed, expected)) return setVerdict("wrong");
    const first = useProgress.getState().complete(key);
    setVerdict(first ? "first" : "again");
    if (first) void confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 }, colors: ["#3B82F6", "#10B981", "#F59E0B"] });
  };

  return (
    <section id={id} data-testid="problem" className={cn("my-8 scroll-mt-20 rounded-2xl border bg-panel p-4 sm:p-5", solved && "border-success/40")}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <p className="w-full text-xs font-medium text-muted">
          {t.course.problem} {problem.n}
        </p>
        <h3 className="min-w-0 flex-1 text-base font-bold tracking-tight text-balance sm:text-lg">{problem.title}</h3>
        {solved && (
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-success">
            <CircleCheck className="size-4" /> {t.course.done}
          </span>
        )}
        <Level level={problem.level} />
      </header>
      <p className="mt-2 mb-3 leading-relaxed text-pretty"><Rich>{problem.statement}</Rich></p>
      <Printed label={t.course.expected} text={expected} />

      <Button variant="ghost" size="sm" onClick={() => setIdea(!idea)} aria-expanded={idea} className="my-2 -ms-3 max-sm:h-11">
        <Lightbulb className="text-compare" /> {idea ? t.course.hideIdea : t.course.idea}
      </Button>
      {idea && (
        <div className="mb-3 rounded-lg border border-compare/40 bg-compare/5 px-3 py-2.5 text-sm leading-relaxed">
          <Rich>{problem.idea}</Rich>
          {problem.figure && <Figure figure={problem.figure} />}
        </div>
      )}

      <p className="mb-1.5 text-xs font-semibold text-muted">{t.course.yourTurn}</p>
      <CodeEditor
        value={code}
        onChange={(v) => {
          useDrafts.getState().save(key, v);
          setVerdict(null);
        }}
        onRun={() => void run()}
        label={`${t.course.yourTurn}: ${problem.title}`}
        lang="python"
        className="max-h-96"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        {running ? (
          <Button variant="outline" onClick={runner.stop} className="max-sm:h-11">
            <Square /> {t.run.stop}
          </Button>
        ) : (
          <Button variant="primary" onClick={() => void run()} className="max-sm:h-11">
            <Play /> {t.course.check}
          </Button>
        )}
        <Button variant="outline" onClick={() => setSolution(!solution)} aria-expanded={solution} className="max-sm:h-11">
          {solution ? <EyeOff /> : <Eye />} {solution ? t.course.hideSolution : t.course.solution}
        </Button>
        {draft !== undefined && draft !== start && (
          <Button
            variant="ghost"
            onClick={() => {
              useDrafts.getState().discard(key);
              setVerdict(null);
              runner.clear();
            }}
            disabled={running}
            className="max-sm:h-11"
          >
            <RotateCcw /> {t.course.reset}
          </Button>
        )}
      </div>
      {verdict && (
        <p role="status" className={cn("mt-3 rounded-lg px-3 py-2 text-sm font-medium", verdict === "wrong" ? "bg-compare/10 text-compare" : "bg-success/10 text-success")}>
          {verdict === "wrong" ? t.course.wrong : verdict === "first" ? t.course.right(SOLVE_XP) : t.course.rightAgain}
        </p>
      )}
      <RunOutput state={runner} className="mt-3" />

      {solution && (
        <div className="mt-4 border-t pt-1">
          <Example block={{ k: "code", code: problem.code.code }} prelude={problem.prelude} />
          <p className="text-sm leading-relaxed">
            <strong className="font-semibold">{t.course.complexity}.</strong> <Rich>{problem.complexity}</Rich>
          </p>
        </div>
      )}
    </section>
  );
}
