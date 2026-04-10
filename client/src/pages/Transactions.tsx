import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ArrowDownRight, ArrowUpRight, Plus, Trash2, SlidersHorizontal, X } from "lucide-react";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive("Amount must be positive"),
  categoryId: z.string().optional(),
  date: z.string().min(1, "Date is required"),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

function formatCurrency(val: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(val);
}

function AddTransactionDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const { data: categories } = trpc.categories.list.useQuery();
  const utils = trpc.useUtils();

  const createMutation = trpc.transactions.create.useMutation({
    onSuccess: () => {
      toast.success("Transaction added");
      utils.transactions.list.invalidate();
      utils.transactions.cashFlowSummary.invalidate();
      utils.transactions.monthlyData.invalidate();
      setOpen(false);
      onSuccess();
    },
    onError: (e) => toast.error(e.message),
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormData, unknown, FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      type: "income",
      date: format(new Date(), "yyyy-MM-dd"),
    },
  });

  const selectedType = watch("type");
  const filteredCategories = categories?.filter(
    (c) => c.type === selectedType || c.type === "both"
  );

  const onSubmit = handleSubmit((data) => {
    const cat = categories?.find((c) => c.id === parseInt(data.categoryId ?? "0"));
    createMutation.mutate({
      type: data.type,
      amount: data.amount,
      categoryId: cat?.id,
      categoryName: cat?.name,
      date: new Date(data.date).getTime(),
      notes: data.notes || undefined,
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button className="gap-2 rounded-xl font-semibold">
          <Plus className="w-4 h-4" />
          Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">New Transaction</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-2">
          {/* Type toggle */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Type</Label>
            <div className="flex rounded-xl overflow-hidden border border-border">
              {(["income", "expense"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setValue("type", t)}
                  className={`flex-1 py-2.5 text-sm font-semibold capitalize transition-all cursor-pointer ${
                    selectedType === t
                      ? t === "income"
                        ? "bg-emerald-500 text-white"
                        : "bg-red-500 text-white"
                      : "bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div>
            <Label htmlFor="amount" className="text-sm font-medium">
              Amount
            </Label>
            <div className="relative mt-1.5">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                $
              </span>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                className="pl-7 rounded-xl"
                {...register("amount")}
              />
            </div>
            {errors.amount && (
              <p className="text-xs text-destructive mt-1">{errors.amount.message}</p>
            )}
          </div>

          {/* Category */}
          <div>
            <Label className="text-sm font-medium">Category</Label>
            <Select
              onValueChange={(v) => setValue("categoryId", v)}
            >
              <SelectTrigger className="mt-1.5 rounded-xl">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {filteredCategories?.map((cat) => (
                  <SelectItem key={cat.id} value={String(cat.id)}>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ background: cat.color }}
                      />
                      {cat.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date */}
          <div>
            <Label htmlFor="date" className="text-sm font-medium">
              Date
            </Label>
            <Input
              id="date"
              type="date"
              className="mt-1.5 rounded-xl"
              {...register("date")}
            />
            {errors.date && (
              <p className="text-xs text-destructive mt-1">{errors.date.message}</p>
            )}
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes" className="text-sm font-medium">
              Notes{" "}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              id="notes"
              placeholder="Add a note..."
              className="mt-1.5 rounded-xl resize-none"
              rows={2}
              {...register("notes")}
            />
          </div>

          <Button
            type="submit"
            className="w-full rounded-xl font-semibold"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? "Saving..." : "Save Transaction"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Transactions() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const utils = trpc.useUtils();
  const { data: categories } = trpc.categories.list.useQuery(undefined, { enabled: isAuthenticated });

  const queryInput = useMemo(
    () => ({
      type: filterType !== "all" ? (filterType as "income" | "expense") : undefined,
      categoryId: filterCategory !== "all" ? parseInt(filterCategory) : undefined,
      dateFrom: filterDateFrom ? new Date(filterDateFrom).getTime() : undefined,
      dateTo: filterDateTo ? new Date(filterDateTo + "T23:59:59").getTime() : undefined,
    }),
    [filterType, filterCategory, filterDateFrom, filterDateTo]
  );

  const { data: transactions, isLoading } = trpc.transactions.list.useQuery(queryInput, {
    enabled: isAuthenticated,
  });

  const deleteMutation = trpc.transactions.delete.useMutation({
    onSuccess: () => {
      toast.success("Transaction deleted");
      utils.transactions.list.invalidate();
      utils.transactions.cashFlowSummary.invalidate();
      utils.transactions.monthlyData.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const hasActiveFilters =
    filterType !== "all" || filterCategory !== "all" || filterDateFrom || filterDateTo;

  const clearFilters = () => {
    setFilterType("all");
    setFilterCategory("all");
    setFilterDateFrom("");
    setFilterDateTo("");
  };

  if (authLoading) {
    return (
      <div className="p-8">
        <Skeleton className="h-10 w-48 mb-8" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8">
        <p className="text-muted-foreground">Please sign in to view your transactions.</p>
        <Button onClick={() => (window.location.href = getLoginUrl())}>Sign In</Button>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">Transactions</h1>
          <p className="text-muted-foreground text-sm">
            {transactions?.length ?? 0} entries
            {hasActiveFilters && " (filtered)"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 rounded-xl"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-primary" />
            )}
          </Button>
          <AddTransactionDialog onSuccess={() => {}} />
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-card border border-border rounded-2xl p-5 mb-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Filter Transactions</h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
                Clear all
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Type filter */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Type</Label>
              <Select value={filterType} onValueChange={(v) => setFilterType(v as any)}>
                <SelectTrigger className="rounded-xl text-sm h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Category filter */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</Label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="rounded-xl text-sm h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories?.map((cat) => (
                    <SelectItem key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date from */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">From</Label>
              <Input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                className="rounded-xl text-sm h-9"
              />
            </div>

            {/* Date to */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">To</Label>
              <Input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                className="rounded-xl text-sm h-9"
              />
            </div>
          </div>
        </div>
      )}

      {/* Transaction List */}
      <div className="bg-card rounded-2xl shadow-card border border-border overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="px-6 py-4 flex items-center gap-4">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        ) : transactions?.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <ArrowUpRight className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-foreground font-medium mb-1">No transactions found</p>
            <p className="text-muted-foreground text-sm">
              {hasActiveFilters
                ? "Try adjusting your filters."
                : "Add your first transaction to get started."}
            </p>
          </div>
        ) : (
          <>
            {/* Table header */}
            <div className="px-6 py-3 bg-muted/40 border-b border-border grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 items-center">
              <div className="w-10" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Description
              </span>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right w-24">
                Date
              </span>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right w-28">
                Amount
              </span>
              <div className="w-8" />
            </div>

            <div className="divide-y divide-border">
              {transactions?.map((txn) => (
                <div
                  key={txn.id}
                  className="px-6 py-4 grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 items-center hover:bg-muted/20 transition-colors group"
                >
                  {/* Icon */}
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      txn.type === "income" ? "bg-emerald-50" : "bg-red-50"
                    }`}
                  >
                    {txn.type === "income" ? (
                      <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 text-red-500" />
                    )}
                  </div>

                  {/* Description */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">
                        {txn.categoryName || txn.type}
                      </p>
                      <Badge
                        variant="secondary"
                        className={`text-xs px-2 py-0 capitalize shrink-0 ${
                          txn.type === "income"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                            : "bg-red-50 text-red-600 border-red-100"
                        }`}
                      >
                        {txn.type}
                      </Badge>
                    </div>
                    {txn.notes && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{txn.notes}</p>
                    )}
                  </div>

                  {/* Date */}
                  <span className="text-sm text-muted-foreground w-24 text-right">
                    {format(new Date(txn.date), "MMM d, yyyy")}
                  </span>

                  {/* Amount */}
                  <span
                    className={`text-sm font-semibold w-28 text-right ${
                      txn.type === "income" ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {txn.type === "income" ? "+" : "-"}
                    {formatCurrency(parseFloat(String(txn.amount)))}
                  </span>

                  {/* Delete */}
                  <button
                    onClick={() => deleteMutation.mutate({ id: txn.id })}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
