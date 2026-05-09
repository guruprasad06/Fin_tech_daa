import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import type { Investment } from "@/lib/optimizer";

const COLORS = [
  "var(--chart-1)", "var(--chart-2)", "var(--chart-3)",
  "var(--chart-4)", "var(--chart-5)",
];

export function AllocationPie({ data }: { data: Investment[] }) {
  const chartData = data.map((d) => ({ name: d.name, value: d.amount }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={chartData} dataKey="value" nameKey="name" outerRadius={90} label>
          {chartData.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ReturnsBar({ data }: { data: Investment[] }) {
  const chartData = data.map((d) => ({
    name: d.name,
    Return: +((d.amount * d.expectedReturn) / 100).toFixed(2),
    Invested: d.amount,
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
        <Legend />
        <Bar dataKey="Invested" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
        <Bar dataKey="Return" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RiskBar({ data }: { data: Investment[] }) {
  const map = { Low: 1, Medium: 2, High: 3 } as const;
  const chartData = data.map((d) => ({ name: d.name, Risk: map[d.risk] }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
        <YAxis domain={[0, 3]} ticks={[1, 2, 3]} tick={{ fontSize: 11 }} />
        <Tooltip />
        <Bar dataKey="Risk" fill="var(--chart-4)" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
