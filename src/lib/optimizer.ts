// Dynamic Programming based 0/1 Knapsack Portfolio Optimizer
// Each investment is a "binary" choice: include or exclude.
// Capacity = budget, Weight = amount, Profit = expected return value (amount * rate).

export type RiskLevel = "Low" | "Medium" | "High";

export interface Investment {
  id: string;
  name: string;
  type: string;
  amount: number;          // required investment amount
  expectedReturn: number;  // percentage (e.g. 12 for 12%)
  risk: RiskLevel;
  duration?: number;       // optional, in years
}

export interface OptimizationResult {
  selected: Investment[];
  totalInvested: number;
  remainingBalance: number;
  totalReturnValue: number;     // currency value
  weightedReturnPct: number;    // weighted % return on invested capital
  riskScore: number;            // 1..3 weighted by amount
  riskLabel: RiskLevel;
}

const RISK_SCORE: Record<RiskLevel, number> = { Low: 1, Medium: 2, High: 3 };

/**
 * 0/1 Knapsack DP. Scales budget/amount by `scale` to handle decimals.
 * Risk penalty (0..1) shifts profit toward safer picks when > 0.
 */
export function optimizePortfolio(
  investments: Investment[],
  budget: number,
  riskPenalty = 0,
  scale = 1,
): OptimizationResult {
  const items = investments
    .filter((i) => i.amount > 0 && i.amount <= budget)
    .map((i) => ({
      ...i,
      w: Math.round(i.amount * scale),
      // profit = expected return value, optionally penalized by risk
      p: (i.amount * i.expectedReturn) / 100 *
         (1 - riskPenalty * ((RISK_SCORE[i.risk] - 1) / 2)),
    }));

  const cap = Math.round(budget * scale);
  const n = items.length;

  if (n === 0 || cap === 0) {
    return {
      selected: [],
      totalInvested: 0,
      remainingBalance: budget,
      totalReturnValue: 0,
      weightedReturnPct: 0,
      riskScore: 0,
      riskLabel: "Low",
    };
  }

  // dp[i][w] = max profit using first i items with capacity w
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array(cap + 1).fill(0),
  );

  for (let i = 1; i <= n; i++) {
    const { w, p } = items[i - 1];
    for (let c = 0; c <= cap; c++) {
      dp[i][c] = dp[i - 1][c];
      if (w <= c) {
        const take = dp[i - 1][c - w] + p;
        if (take > dp[i][c]) dp[i][c] = take;
      }
    }
  }

  // Backtrack to find selected items
  const selected: Investment[] = [];
  let c = cap;
  for (let i = n; i >= 1; i--) {
    if (dp[i][c] !== dp[i - 1][c]) {
      const it = items[i - 1];
      selected.push(it);
      c -= it.w;
    }
  }
  selected.reverse();

  const totalInvested = selected.reduce((s, i) => s + i.amount, 0);
  const totalReturnValue = selected.reduce(
    (s, i) => s + (i.amount * i.expectedReturn) / 100,
    0,
  );
  const weightedReturnPct =
    totalInvested > 0 ? (totalReturnValue / totalInvested) * 100 : 0;

  const riskScore =
    totalInvested > 0
      ? selected.reduce((s, i) => s + RISK_SCORE[i.risk] * i.amount, 0) /
        totalInvested
      : 0;

  const riskLabel: RiskLevel =
    riskScore < 1.67 ? "Low" : riskScore < 2.34 ? "Medium" : "High";

  return {
    selected,
    totalInvested,
    remainingBalance: budget - totalInvested,
    totalReturnValue,
    weightedReturnPct,
    riskScore,
    riskLabel,
  };
}

/**
 * Build a visualization-friendly DP table for the 0/1 knapsack.
 * Uses a coarse `bucket` size so the table is small enough to render.
 * Returns the table, the path of cells visited during backtracking,
 * and which items were chosen.
 */
export interface DPTrace {
  items: Investment[];
  buckets: number[];          // capacity column labels (in currency)
  table: number[][];          // [n+1][cap+1] of profit values
  pathCells: { i: number; c: number; taken: boolean }[]; // backtracking path
  chosenIds: string[];
  bucketSize: number;
  capUnits: number;
}

export function buildDPTrace(
  investments: Investment[],
  budget: number,
  riskPenalty = 0,
  maxCols = 14,
): DPTrace {
  const items = investments.filter((i) => i.amount > 0 && i.amount <= budget);
  // Choose a bucket size so we have at most `maxCols` columns
  const rawBucket = Math.max(1, Math.ceil(budget / maxCols));
  // Round bucket to a "nice" number
  const niceSteps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
  let bucketSize = niceSteps.find((s) => s >= rawBucket) ?? rawBucket;
  const capUnits = Math.floor(budget / bucketSize);

  const scaled = items.map((it) => {
    const w = Math.max(1, Math.round(it.amount / bucketSize));
    const p =
      ((it.amount * it.expectedReturn) / 100) *
      (1 - riskPenalty * ((RISK_SCORE[it.risk] - 1) / 2));
    return { it, w, p };
  });

  const n = scaled.length;
  const table: number[][] = Array.from({ length: n + 1 }, () =>
    new Array(capUnits + 1).fill(0),
  );
  for (let i = 1; i <= n; i++) {
    const { w, p } = scaled[i - 1];
    for (let c = 0; c <= capUnits; c++) {
      table[i][c] = table[i - 1][c];
      if (w <= c) {
        const take = table[i - 1][c - w] + p;
        if (take > table[i][c]) table[i][c] = take;
      }
    }
  }

  // Backtrack
  const pathCells: { i: number; c: number; taken: boolean }[] = [];
  const chosenIds: string[] = [];
  let c = capUnits;
  for (let i = n; i >= 1; i--) {
    const taken = table[i][c] !== table[i - 1][c];
    pathCells.push({ i, c, taken });
    if (taken) {
      chosenIds.push(scaled[i - 1].it.id);
      c -= scaled[i - 1].w;
    }
  }
  pathCells.reverse();

  const buckets = Array.from({ length: capUnits + 1 }, (_, k) => k * bucketSize);

  return {
    items,
    buckets,
    table,
    pathCells,
    chosenIds,
    bucketSize,
    capUnits,
  };
}

export const SAMPLE_INVESTMENTS: Investment[] = [
  { id: "1", name: "Reliance Stock", type: "Stock", amount: 5000, expectedReturn: 14, risk: "High" },
  { id: "2", name: "SBI Bond", type: "Bond", amount: 3000, expectedReturn: 7, risk: "Low" },
  { id: "3", name: "HDFC Mutual Fund", type: "Mutual Fund", amount: 4000, expectedReturn: 11, risk: "Medium" },
  { id: "4", name: "Fixed Deposit", type: "FD", amount: 2000, expectedReturn: 6.5, risk: "Low" },
  { id: "5", name: "TCS Stock", type: "Stock", amount: 6000, expectedReturn: 13, risk: "High" },
  { id: "6", name: "Gold ETF", type: "ETF", amount: 2500, expectedReturn: 9, risk: "Medium" },
];
