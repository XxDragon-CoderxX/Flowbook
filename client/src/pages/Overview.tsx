import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useMemo } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, TrendingUp, Clock, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

function formatCurrency(val: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);
}

function CashFlowCard({
  label,
  icon: Icon,
  data,
  loading,
}: {
  label: string;
  icon: React.ElementType;
  data?: { income: number; expenses: number; net: number };
  loading: boolean;
}) {
  const net = data?.net ?? 0;
  const isPositive = net >= 0;

  return (
    <div className="bg-card rounded-2xl p-6 shadow-card border border-border">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <Icon className="w-4 h-4 text-primary" />
          </div>
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
        </div>
        <div
          className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
            isPositive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
          }`}
        >
          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          Net
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
      ) : (
        <>
          <p className={`text-3xl font-bold mb-3 ${isPositive ? "text-foreground" : "text-destructive"}`}>
            {formatCurrency(net)}
          </p>
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-muted-foreground">Income</span>
              <span className="font-semibold text-foreground">{formatCurrency(data?.income ?? 0)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-red-400" />
              <span className="text-muted-foreground">Expenses</span>
              <span className="font-semibold text-foreground">{formatCurrency(data?.expenses ?? 0)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-elevated text-sm">
        <p className="font-semibold text-foreground mb-2">{label}</p>
        {payload.map((entry: any) => (
          <div key={entry.name} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            <span className="text-muted-foreground capitalize">{entry.name}:</span>
            <span className="font-medium text-foreground">{formatCurrency(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function Overview() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const { data: summary, isLoading: summaryLoading } = trpc.transactions.cashFlowSummary.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  const [monthsInput] = useMemo(() => [{ months: 6 }], []);
  const { data: monthlyData, isLoading: monthlyLoading } = trpc.transactions.monthlyData.useQuery(
    monthsInput,
    { enabled: isAuthenticated }
  );

  const { data: recentTxns, isLoading: txnsLoading } = trpc.transactions.list.useQuery(
    {},
    { enabled: isAuthenticated }
  );

  const utils = trpc.useUtils();
  const seedMutation = trpc.demo.seed.useMutation({
    onSuccess: () => {
      utils.transactions.cashFlowSummary.invalidate();
      utils.transactions.monthlyData.invalidate();
      utils.transactions.list.invalidate();
      utils.invoices.list.invalidate();
    },
  });

  const chartData = useMemo(() => {
    if (!monthlyData) return [];
    return monthlyData.map((d) => ({
      month: format(new Date(d.month + "-01"), "MMM"),
      income: d.income,
      expenses: d.expenses,
      net: d.income - d.expenses,
    }));
  }, [monthlyData]);

  const recent5 = recentTxns?.slice(0, 5) ?? [];

  if (authLoading) {
    return (
      <div className="p-8">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 p-8">
        <div className="text-center max-w-md">
          <h1 className="text-4xl font-bold mb-3 gradient-text">Welcome to FlowDesk</h1>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Your personal finance command center. Track cash flow, manage invoices, and understand your
            business finances at a glance.
          </p>
        </div>
        <Button
          size="lg"
          className="px-8 py-3 text-base font-semibold rounded-xl"
          onClick={() => (window.location.href = getLoginUrl())}
        >
          Get Started — Sign In
        </Button>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">Overview</h1>
          <p className="text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d, yyyy")} — Your financial snapshot
          </p>
        </div>
        {recentTxns?.length === 0 && !txnsLoading && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2 rounded-xl text-sm"
            onClick={() => seedMutation.mutate()}
            disabled={seedMutation.isPending}
          >
            <Sparkles className="w-4 h-4" />
            {seedMutation.isPending ? "Loading demo..." : "Load demo data"}
          </Button>
        )}
      </div>

      {/* Cash Flow Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <CashFlowCard
          label="Today"
          icon={Clock}
          data={summary?.today}
          loading={summaryLoading}
        />
        <CashFlowCard
          label="This Week"
          icon={TrendingUp}
          data={summary?.thisWeek}
          loading={summaryLoading}
        />
        <CashFlowCard
          label="This Month"
          icon={Calendar}
          data={summary?.thisMonth}
          loading={summaryLoading}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
        {/* Bar Chart */}
        <div className="bg-card rounded-2xl p-6 shadow-card border border-border">
          <h2 className="text-base font-semibold text-foreground mb-1">Income vs Expenses</h2>
          <p className="text-xs text-muted-foreground mb-5">Last 6 months comparison</p>
          {monthlyLoading ? (
            <Skeleton className="h-52 w-full rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barGap={4} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(91% 0.01 264)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: "oklch(55% 0.03 264)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "oklch(55% 0.03 264)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
                />
                <Bar dataKey="income" fill="oklch(62% 0.18 142)" radius={[4, 4, 0, 0]} name="income" />
                <Bar dataKey="expenses" fill="oklch(60% 0.2 25)" radius={[4, 4, 0, 0]} name="expenses" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Area / Line Chart */}
        <div className="bg-card rounded-2xl p-6 shadow-card border border-border">
          <h2 className="text-base font-semibold text-foreground mb-1">Net Balance Trend</h2>
          <p className="text-xs text-muted-foreground mb-5">Monthly net cash flow</p>
          {monthlyLoading ? (
            <Skeleton className="h-52 w-full rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="netGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(47% 0.2 264)" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="oklch(47% 0.2 264)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(91% 0.01 264)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: "oklch(55% 0.03 264)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "oklch(55% 0.03 264)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="net"
                  stroke="oklch(47% 0.2 264)"
                  strokeWidth={2.5}
                  fill="url(#netGradient)"
                  dot={{ fill: "oklch(47% 0.2 264)", r: 4, strokeWidth: 0 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  name="net"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-card rounded-2xl shadow-card border border-border">
        <div className="px-6 py-5 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">Recent Transactions</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Last 5 entries</p>
        </div>
        <div className="divide-y divide-border">
          {txnsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="px-6 py-4 flex items-center gap-4">
                <Skeleton className="w-9 h-9 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))
          ) : recent5.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-muted-foreground text-sm">No transactions yet.</p>
              <p className="text-muted-foreground text-xs mt-1">
                Add your first transaction in the Transactions tab.
              </p>
            </div>
          ) : (
            recent5.map((txn) => (
              <div key={txn.id} className="px-6 py-4 flex items-center gap-4 hover:bg-muted/30 transition-colors">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    txn.type === "income" ? "bg-emerald-50" : "bg-red-50"
                  }`}
                >
                  {txn.type === "income" ? (
                    <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4 text-red-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {txn.categoryName || txn.type}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(txn.date), "MMM d, yyyy")}
                    {txn.notes ? ` · ${txn.notes}` : ""}
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    txn.type === "income" ? "text-emerald-600" : "text-red-500"
                  }`}
                >
                  {txn.type === "income" ? "+" : "-"}
                  {formatCurrency(parseFloat(String(txn.amount)))}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
