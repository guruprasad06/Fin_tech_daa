import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Play, Pause, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import { buildDPTrace, type Investment } from "@/lib/optimizer";

interface Props {
  investments: Investment[];
  budget: number;
  riskPenalty: number;
}

/**
 * Visualizes the 0/1 Knapsack DP table being filled row-by-row,
 * then highlights the backtracking path that selects the optimal
 * set of investments.
 */
export function KnapsackVisualizer({ investments, budget, riskPenalty }: Props) {
  const trace = useMemo(
    () => buildDPTrace(investments, budget, riskPenalty),
    [investments, budget, riskPenalty],
  );

  const n = trace.items.length;
  const cols = trace.capUnits + 1;
  // Steps: 0..n fill rows, then n+1..n+pathCells.length backtracking
  const totalSteps = n + trace.pathCells.length;
  const [step, setStep] = useState(totalSteps);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setStep(totalSteps);
    setPlaying(false);
  }, [totalSteps, trace]);

  useEffect(() => {
    if (!playing) {
      if (timer.current) clearInterval(timer.current);
      return;
    }
    timer.current = setInterval(() => {
      setStep((s) => {
        if (s >= totalSteps) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 600);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, totalSteps]);

  if (n === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Add investments to see the DP table in action.
      </p>
    );
  }

  // Rows currently filled
  const filledRows = Math.min(step, n);
  // Backtracking step index (0..pathCells.length)
  const backStep = Math.max(0, step - n);
  const visitedPath = trace.pathCells.slice(
    trace.pathCells.length - backStep,
  );
  const visitedSet = new Set(visitedPath.map((p) => `${p.i},${p.c}`));
  const takenSet = new Set(
    visitedPath.filter((p) => p.taken).map((p) => `${p.i},${p.c}`),
  );

  const fmt = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : `${n}`;

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button size="sm" onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause className="h-4 w-4 mr-1" /> : <Play className="h-4 w-4 mr-1" />}
          {playing ? "Pause" : "Play"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
          disabled={step === totalSteps}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => { setStep(0); setPlaying(false); }}>
          <RotateCcw className="h-4 w-4 mr-1" /> Reset
        </Button>
        <div className="text-xs text-muted-foreground ml-2">
          Step {step} / {totalSteps} ·{" "}
          {step <= n
            ? `Filling row ${Math.min(step, n)} of ${n}`
            : `Backtracking ${backStep}/${trace.pathCells.length}`}
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs">
          <LegendDot className="bg-primary/20 border-primary" label="Filled" />
          <LegendDot className="bg-accent border-accent-foreground" label="Path" />
          <LegendDot className="bg-success/30 border-success" label="Taken" />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Rows = items considered · Columns = budget capacity in buckets of ₹
        {trace.bucketSize.toLocaleString()} · Cell value = best expected return ₹
        achievable
      </p>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="text-xs w-full border-collapse">
          <thead>
            <tr className="bg-muted/50">
              <th className="p-2 text-left sticky left-0 bg-muted/50 z-10 border-r">
                Item \ Cap
              </th>
              {trace.buckets.map((b, c) => (
                <th key={c} className="p-2 text-right font-mono w-16">
                  ₹{fmt(b)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trace.table.map((row, i) => {
              const visible = i <= filledRows;
              const itemLabel =
                i === 0 ? "∅ (base)" : trace.items[i - 1]?.name ?? `#${i}`;
              return (
                <tr key={i} className={visible ? "" : "opacity-30"}>
                  <td className="p-2 sticky left-0 bg-card z-10 border-r font-medium whitespace-nowrap">
                    <div>{itemLabel}</div>
                    {i > 0 && (
                      <div className="text-[10px] text-muted-foreground">
                        ₹{trace.items[i - 1].amount.toLocaleString()} ·{" "}
                        {trace.items[i - 1].expectedReturn}%
                      </div>
                    )}
                  </td>
                  {row.map((v, c) => {
                    const key = `${i},${c}`;
                    const onPath = visitedSet.has(key);
                    const isTaken = takenSet.has(key);
                    return (
                      <td
                        key={c}
                        className={[
                          "p-1.5 text-right font-mono border-l border-border/50 transition-colors",
                          visible ? "bg-primary/5" : "",
                          onPath ? "bg-accent ring-2 ring-accent-foreground/40" : "",
                          isTaken ? "bg-success/30 ring-2 ring-success font-bold" : "",
                        ].join(" ")}
                      >
                        {visible ? v.toFixed(0) : "·"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Path summary */}
      {backStep > 0 && (
        <div className="rounded-lg border p-3 bg-muted/30 space-y-2">
          <div className="text-sm font-semibold">Optimal path chosen</div>
          <div className="flex flex-wrap gap-2">
            {trace.items.map((it) => {
              const chosen = trace.chosenIds.includes(it.id);
              const revealed = visitedPath.some((p) => p.i === trace.items.indexOf(it) + 1);
              if (!revealed) return null;
              return (
                <Badge
                  key={it.id}
                  variant={chosen ? "default" : "outline"}
                  className={chosen ? "bg-success text-success-foreground" : ""}
                >
                  {chosen ? "✓ Take" : "✗ Skip"} · {it.name}
                </Badge>
              );
            })}
          </div>
          {step === totalSteps && (
            <div className="text-xs text-muted-foreground">
              Best total expected return: ₹
              {trace.table[n][trace.capUnits].toFixed(2)} using ₹{trace.bucketSize}-sized buckets.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`inline-block h-3 w-3 rounded border ${className}`} />
      {label}
    </span>
  );
}
