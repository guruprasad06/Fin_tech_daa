import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Trash2, TrendingUp, Wallet, Sparkles, ShieldAlert, RefreshCw } from "lucide-react";
import {
  optimizePortfolio, SAMPLE_INVESTMENTS, type Investment, type RiskLevel,
} from "@/lib/optimizer";
import { InvestmentForm } from "@/components/InvestmentForm";
import { AllocationPie, ReturnsBar, RiskBar } from "@/components/ResultCharts";
import { KnapsackVisualizer } from "@/components/KnapsackVisualizer";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Optimal Portfolio Planner — Dynamic Programming Optimizer" },
      { name: "description", content: "Allocate your investment budget optimally across stocks, bonds, mutual funds and FDs using a 0/1 Knapsack dynamic programming optimizer." },
    ],
  }),
});

const riskColor = (r: RiskLevel) =>
  r === "Low" ? "bg-success text-success-foreground"
  : r === "Medium" ? "bg-warning text-warning-foreground"
  : "bg-danger text-danger-foreground";

function Index() {
  const [budget, setBudget] = useState(10000);
  const [investments, setInvestments] = useState<Investment[]>(SAMPLE_INVESTMENTS);
  const [riskTolerance, setRiskTolerance] = useState(50); // 0 = safe, 100 = aggressive

  const result = useMemo(() => {
    // Higher tolerance => lower penalty
    const penalty = (100 - riskTolerance) / 100 * 0.6;
    return optimizePortfolio(investments, budget, penalty);
  }, [investments, budget, riskTolerance]);

  const fmt = (n: number) =>
    "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

  const exportJSON = () => {
    const blob = new Blob(
      [JSON.stringify({ budget, riskTolerance, investments, result }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "portfolio-report.json"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary text-primary-foreground grid place-items-center">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Portfolio Planner</h1>
              <p className="text-xs text-muted-foreground">DP-powered investment optimizer</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => { setInvestments(SAMPLE_INVESTMENTS); setBudget(10000); }}>
              <RefreshCw className="h-4 w-4 mr-1" /> Reset
            </Button>
            <Button size="sm" onClick={exportJSON}>Export Report</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-6">
        {/* Controls */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" /> Budget & Risk</CardTitle>
              <CardDescription>Set your investable capital and risk appetite.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label htmlFor="budget">Total Budget (₹)</Label>
                <Input id="budget" type="number" min="0" value={budget}
                  onChange={(e) => setBudget(Math.max(0, parseFloat(e.target.value) || 0))} />
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <Label>Risk Tolerance</Label>
                  <span className="text-sm text-muted-foreground">
                    {riskTolerance < 34 ? "Conservative" : riskTolerance < 67 ? "Balanced" : "Aggressive"} ({riskTolerance})
                  </span>
                </div>
                <Slider value={[riskTolerance]} onValueChange={(v) => setRiskTolerance(v[0])} min={0} max={100} step={1} />
              </div>
            </CardContent>
          </Card>

          {/* Summary cards */}
          <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-4">
            <SummaryCard icon={<Wallet className="h-4 w-4" />} label="Invested" value={fmt(result.totalInvested)} />
            <SummaryCard icon={<Sparkles className="h-4 w-4" />} label="Remaining" value={fmt(result.remainingBalance)} />
            <SummaryCard icon={<TrendingUp className="h-4 w-4" />} label="Expected Return" value={fmt(result.totalReturnValue)} sub={`${result.weightedReturnPct.toFixed(2)}%`} accent />
            <SummaryCard icon={<ShieldAlert className="h-4 w-4" />} label="Risk Level" value={result.riskLabel} sub={`Score ${result.riskScore.toFixed(2)}`} />
          </div>
        </div>

        {/* Add investment */}
        <Card>
          <CardHeader>
            <CardTitle>Add Investment Option</CardTitle>
            <CardDescription>Enter the available financial instruments to consider.</CardDescription>
          </CardHeader>
          <CardContent>
            <InvestmentForm onAdd={(inv) => setInvestments((prev) => [...prev, inv])} />
          </CardContent>
        </Card>

        {/* List of investments */}
        <Card>
          <CardHeader>
            <CardTitle>Investment Pool ({investments.length})</CardTitle>
            <CardDescription>Selected items are highlighted in the optimal portfolio.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Return %</TableHead>
                    <TableHead className="text-right">Return ₹</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {investments.map((inv) => {
                    const picked = result.selected.some((s) => s.id === inv.id);
                    return (
                      <TableRow key={inv.id} className={picked ? "bg-accent/40" : ""}>
                        <TableCell className="font-medium">{inv.name}</TableCell>
                        <TableCell><Badge variant="secondary">{inv.type}</Badge></TableCell>
                        <TableCell className="text-right">{fmt(inv.amount)}</TableCell>
                        <TableCell className="text-right">{inv.expectedReturn}%</TableCell>
                        <TableCell className="text-right">{fmt((inv.amount * inv.expectedReturn) / 100)}</TableCell>
                        <TableCell><Badge className={riskColor(inv.risk)}>{inv.risk}</Badge></TableCell>
                        <TableCell>
                          {picked ? <Badge className="bg-success text-success-foreground">Selected</Badge>
                                  : <Badge variant="outline">Skipped</Badge>}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon"
                            onClick={() => setInvestments((p) => p.filter((i) => i.id !== inv.id))}>
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {investments.length === 0 && (
                    <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      No investments yet. Add one above.
                    </TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Charts */}
        {result.selected.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Portfolio Visualization</CardTitle>
              <CardDescription>Optimal allocation found via 0/1 Knapsack dynamic programming.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="alloc">
                <TabsList>
                  <TabsTrigger value="alloc">Allocation</TabsTrigger>
                  <TabsTrigger value="returns">Returns</TabsTrigger>
                  <TabsTrigger value="risk">Risk</TabsTrigger>
                </TabsList>
                <TabsContent value="alloc"><AllocationPie data={result.selected} /></TabsContent>
                <TabsContent value="returns"><ReturnsBar data={result.selected} /></TabsContent>
                <TabsContent value="risk"><RiskBar data={result.selected} /></TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* Knapsack DP visualization */}
        <Card>
          <CardHeader>
            <CardTitle>How the DP picks the optimal portfolio</CardTitle>
            <CardDescription>
              Watch the 0/1 Knapsack table fill row-by-row, then backtrack to reveal which investments are taken vs skipped.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <KnapsackVisualizer
              investments={investments}
              budget={budget}
              riskPenalty={(100 - riskTolerance) / 100 * 0.6}
            />
          </CardContent>
        </Card>

        <footer className="text-center text-xs text-muted-foreground py-6">
          Built with a 0/1 Knapsack DP solver · O(n × budget) time complexity
        </footer>
      </main>
    </div>
  );
}

function SummaryCard({
  icon, label, value, sub, accent,
}: { icon: React.ReactNode; label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <Card className={accent ? "border-primary/40" : ""}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          {icon}<span>{label}</span>
        </div>
        <div className={`mt-2 text-2xl font-bold ${accent ? "text-primary" : ""}`}>{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
      </CardContent>
    </Card>
  );
}
