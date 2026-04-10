import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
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
import { Plus, Trash2, FileText, CheckCircle2, Send, Clock, AlertCircle } from "lucide-react";

type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";

const STATUS_CONFIG: Record<
  InvoiceStatus,
  { label: string; color: string; bg: string; icon: React.ElementType }
> = {
  draft: {
    label: "Draft",
    color: "text-slate-600",
    bg: "bg-slate-100",
    icon: FileText,
  },
  sent: {
    label: "Sent",
    color: "text-blue-600",
    bg: "bg-blue-50",
    icon: Send,
  },
  paid: {
    label: "Paid",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    icon: CheckCircle2,
  },
  overdue: {
    label: "Overdue",
    color: "text-red-600",
    bg: "bg-red-50",
    icon: AlertCircle,
  },
};

const STATUS_ORDER: InvoiceStatus[] = ["draft", "sent", "paid", "overdue"];

function StatusBadge({ status }: { status: InvoiceStatus }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.color}`}
    >
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

function formatCurrency(val: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(val);
}

const schema = z.object({
  clientName: z.string().min(1, "Client name is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  dueDate: z.string().min(1, "Due date is required"),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

function CreateInvoiceDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const utils = trpc.useUtils();

  const createMutation = trpc.invoices.create.useMutation({
    onSuccess: () => {
      toast.success("Invoice created");
      utils.invoices.list.invalidate();
      setOpen(false);
      onSuccess();
    },
    onError: (e) => toast.error(e.message),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData, unknown, FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      dueDate: format(
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        "yyyy-MM-dd"
      ),
    },
  });

  const onSubmit = handleSubmit((data) => {
    createMutation.mutate({
      clientName: data.clientName,
      amount: data.amount,
      dueDate: new Date(data.dueDate).getTime(),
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
          New Invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Create Invoice</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-2">
          {/* Client Name */}
          <div>
            <Label htmlFor="clientName" className="text-sm font-medium">
              Client Name
            </Label>
            <Input
              id="clientName"
              placeholder="e.g. Acme Corp"
              className="mt-1.5 rounded-xl"
              {...register("clientName")}
            />
            {errors.clientName && (
              <p className="text-xs text-destructive mt-1">{errors.clientName.message}</p>
            )}
          </div>

          {/* Amount */}
          <div>
            <Label htmlFor="inv-amount" className="text-sm font-medium">
              Amount
            </Label>
            <div className="relative mt-1.5">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                $
              </span>
              <Input
                id="inv-amount"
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

          {/* Due Date */}
          <div>
            <Label htmlFor="dueDate" className="text-sm font-medium">
              Due Date
            </Label>
            <Input
              id="dueDate"
              type="date"
              className="mt-1.5 rounded-xl"
              {...register("dueDate")}
            />
            {errors.dueDate && (
              <p className="text-xs text-destructive mt-1">{errors.dueDate.message}</p>
            )}
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="inv-notes" className="text-sm font-medium">
              Notes{" "}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              id="inv-notes"
              placeholder="Invoice details, payment terms..."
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
            {createMutation.isPending ? "Creating..." : "Create Invoice"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function InvoiceCard({ invoice }: { invoice: any }) {
  const utils = trpc.useUtils();
  const updateStatus = trpc.invoices.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status updated");
      utils.invoices.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.invoices.delete.useMutation({
    onSuccess: () => {
      toast.success("Invoice deleted");
      utils.invoices.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const isOverdue =
    invoice.status !== "paid" && new Date(invoice.dueDate) < new Date();
  const effectiveStatus: InvoiceStatus = isOverdue && invoice.status !== "paid" && invoice.status !== "overdue"
    ? "overdue"
    : invoice.status;

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card p-5 hover:shadow-elevated transition-shadow group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">{invoice.clientName}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Created {format(new Date(invoice.createdAt), "MMM d, yyyy")}
          </p>
        </div>
        <StatusBadge status={effectiveStatus} />
      </div>

      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-2xl font-bold text-foreground">
            {formatCurrency(parseFloat(String(invoice.amount)))}
          </p>
          <div className="flex items-center gap-1.5 mt-1">
            <Clock className="w-3 h-3 text-muted-foreground" />
            <span
              className={`text-xs ${
                isOverdue && invoice.status !== "paid"
                  ? "text-red-500 font-medium"
                  : "text-muted-foreground"
              }`}
            >
              Due {format(new Date(invoice.dueDate), "MMM d, yyyy")}
            </span>
          </div>
        </div>
      </div>

      {invoice.notes && (
        <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2 mb-4 line-clamp-2">
          {invoice.notes}
        </p>
      )}

      {/* Status actions */}
      <div className="flex items-center gap-2 pt-3 border-t border-border">
        <Select
          value={invoice.status}
          onValueChange={(v) =>
            updateStatus.mutate({ id: invoice.id, status: v as InvoiceStatus })
          }
        >
          <SelectTrigger className="flex-1 h-8 text-xs rounded-lg">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_ORDER.map((s) => (
              <SelectItem key={s} value={s} className="text-xs">
                <div className="flex items-center gap-2">
                  {(() => {
                    const cfg = STATUS_CONFIG[s];
                    const Icon = cfg.icon;
                    return <Icon className={`w-3 h-3 ${cfg.color}`} />;
                  })()}
                  {STATUS_CONFIG[s].label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <button
          onClick={() => deleteMutation.mutate({ id: invoice.id })}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
          title="Delete invoice"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function Invoices() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [filterStatus, setFilterStatus] = useState<"all" | InvoiceStatus>("all");

  const { data: invoices, isLoading } = trpc.invoices.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const filtered =
    filterStatus === "all"
      ? invoices
      : invoices?.filter((inv) => inv.status === filterStatus);

  // Summary stats
  const stats = {
    total: invoices?.length ?? 0,
    paid: invoices?.filter((i) => i.status === "paid").length ?? 0,
    outstanding: invoices
      ?.filter((i) => i.status !== "paid")
      .reduce((sum, i) => sum + parseFloat(String(i.amount)), 0) ?? 0,
    overdue: invoices?.filter(
      (i) => i.status !== "paid" && new Date(i.dueDate) < new Date()
    ).length ?? 0,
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
        <p className="text-muted-foreground">Please sign in to view your invoices.</p>
        <Button onClick={() => (window.location.href = getLoginUrl())}>Sign In</Button>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">Invoices</h1>
          <p className="text-muted-foreground text-sm">{stats.total} invoices total</p>
        </div>
        <CreateInvoiceDialog onSuccess={() => {}} />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total Invoices", value: stats.total, suffix: "" },
          { label: "Paid", value: stats.paid, suffix: "" },
          {
            label: "Outstanding",
            value: formatCurrency(stats.outstanding),
            suffix: "",
            highlight: stats.outstanding > 0,
          },
          {
            label: "Overdue",
            value: stats.overdue,
            suffix: "",
            danger: stats.overdue > 0,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-card rounded-2xl border border-border p-4 shadow-card"
          >
            <p className="text-xs text-muted-foreground font-medium mb-1">{stat.label}</p>
            <p
              className={`text-xl font-bold ${
                stat.danger
                  ? "text-red-500"
                  : stat.highlight
                  ? "text-amber-600"
                  : "text-foreground"
              }`}
            >
              {stat.value}
              {stat.suffix}
            </p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 mb-6">
        {(["all", ...STATUS_ORDER] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
              filterStatus === s
                ? "bg-primary text-primary-foreground"
                : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            {s === "all" ? "All" : STATUS_CONFIG[s].label}
          </button>
        ))}
      </div>

      {/* Invoice Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : filtered?.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border py-16 text-center shadow-card">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
            <FileText className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-foreground font-medium mb-1">No invoices found</p>
          <p className="text-muted-foreground text-sm">
            {filterStatus !== "all"
              ? `No ${STATUS_CONFIG[filterStatus as InvoiceStatus].label.toLowerCase()} invoices.`
              : "Create your first invoice to get started."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered?.map((invoice) => (
            <InvoiceCard key={invoice.id} invoice={invoice} />
          ))}
        </div>
      )}
    </div>
  );
}
