import { cn } from '@/lib/utils';

export function NavoraLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#1d4ed8_0%,#0f172a_55%,#020617_100%)] shadow-[0_10px_25px_rgba(15,23,42,0.22)] ring-1 ring-white/15">
        <span className="text-lg font-semibold tracking-tight text-white">
          N
        </span>
        <span className="absolute inset-x-2 top-1 h-px rounded-full bg-white/35" />
      </div>

      {!compact ? (
        <div className="min-w-0">
          <div className="text-base font-semibold tracking-tight text-foreground">
            Navora
          </div>
          <div className="text-[10px] font-medium uppercase tracking-[0.32em] text-muted-foreground">
            People Operations
          </div>
        </div>
      ) : null}
    </div>
  );
}
