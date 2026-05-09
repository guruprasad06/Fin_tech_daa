import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import type { Investment, RiskLevel } from "@/lib/optimizer";

interface Props {
  onAdd: (inv: Investment) => void;
}

export function InvestmentForm({ onAdd }: Props) {
  const [name, setName] = useState("");
  const [type, setType] = useState("Stock");
  const [amount, setAmount] = useState("");
  const [expectedReturn, setExpectedReturn] = useState("");
  const [risk, setRisk] = useState<RiskLevel>("Medium");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const a = parseFloat(amount);
    const r = parseFloat(expectedReturn);
    if (!name.trim() || !(a > 0) || isNaN(r)) return;
    onAdd({
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 60),
      type,
      amount: a,
      expectedReturn: r,
      risk,
    });
    setName(""); setAmount(""); setExpectedReturn("");
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
      <div className="md:col-span-2">
        <Label htmlFor="name">Investment Name</Label>
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Reliance Stock" maxLength={60} />
      </div>
      <div>
        <Label>Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {["Stock", "Bond", "Mutual Fund", "FD", "ETF", "Crypto", "Other"].map(t => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="amount">Amount (₹)</Label>
        <Input id="amount" type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="ret">Return (%)</Label>
        <Input id="ret" type="number" step="any" value={expectedReturn} onChange={(e) => setExpectedReturn(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <Label>Risk</Label>
          <Select value={risk} onValueChange={(v) => setRisk(v as RiskLevel)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Low">Low</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="High">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" size="icon" className="mb-0.5"><Plus className="h-4 w-4" /></Button>
      </div>
    </form>
  );
}
