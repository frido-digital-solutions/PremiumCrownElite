import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  XCircle,
} from "lucide-react";

type Tone = "info" | "success" | "warning" | "danger" | "neutral";

const TONES: Record<Tone, { wrap: string; icon: React.ReactNode }> = {
  info: {
    wrap: "border-sky-200 bg-sky-50 text-sky-900",
    icon: <Info className="size-[18px] text-sky-600" aria-hidden />,
  },
  success: {
    wrap: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: <CheckCircle2 className="size-[18px] text-accent-strong" aria-hidden />,
  },
  warning: {
    wrap: "border-amber-200 bg-amber-50 text-amber-900",
    icon: <AlertTriangle className="size-[18px] text-amber-600" aria-hidden />,
  },
  danger: {
    wrap: "border-rose-200 bg-rose-50 text-rose-900",
    icon: <XCircle className="size-[18px] text-danger" aria-hidden />,
  },
  neutral: {
    wrap: "border-line bg-surface-2 text-body",
    icon: <ShieldAlert className="size-[18px] text-muted" aria-hidden />,
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const t = TONES[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-start gap-3 rounded-card border px-4 py-3.5 text-[13px] leading-relaxed",
        t.wrap,
        className,
      )}
    >
      <span className="mt-0.5 shrink-0">{t.icon}</span>
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title && "mt-0.5")}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
