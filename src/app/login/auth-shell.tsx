import { Club, Diamond, Heart, Spade } from "lucide-react";

/** Centered card layout shared by the sign-in, reset and new-password pages. */
export function AuthShell({ subtitle, children }: { subtitle: string; children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12 pt-[max(3rem,env(safe-area-inset-top))]">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[18%] size-[36rem] -translate-x-1/2 rounded-full bg-positive-soft blur-3xl" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-gold/30 bg-gold-soft text-gold shadow-card">
            <Spade className="size-7" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Poker Bankroll Pro</h1>
            <p className="mt-1.5 text-sm text-fg-muted">{subtitle}</p>
          </div>
        </div>
        <div className="[&>div]:rounded-3xl">{children}</div>
        <div aria-hidden className="mt-8 flex justify-center gap-4 text-fg-subtle/60 [&_svg]:size-4">
          <Spade />
          <Heart className="text-negative/50" />
          <Club />
          <Diamond className="text-negative/50" />
        </div>
      </div>
    </main>
  );
}
