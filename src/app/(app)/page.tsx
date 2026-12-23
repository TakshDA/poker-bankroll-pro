import Link from "next/link";
import type * as React from "react";
import { AlertTriangle, ArrowRight, CalendarClock, Coins, Plus, Receipt, Trophy, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, KindIcon, Money, PageHeader } from "@/components/ui/misc";
import { BalanceChart, CumulativeChart, SignedBars } from "@/components/charts";
import { RangePicker } from "@/components/range-picker";
import { Stat } from "@/components/stat";
import { InfoTip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { computeDashboard } from "@/lib/finance/metrics";
import { dateLabel, duration, hours, money, pct, SETTING_LABELS, toneOf } from "@/lib/format";
import { getAlerts } from "@/lib/server/alerts";
import { rangeFromParams } from "@/lib/server/range";
import { sp } from "@/lib/server/search-params";
import { getFinance } from "@/lib/server/workspace";
import { buildSessionRows } from "@/lib/views/session-rows";

export const metadata = { title: "Dashboard" };

const shortDate = (d: string) => dateLabel(d, { month: "short", day: "numeric" });

export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  const params = sp(await searchParams);
  const [{ ws, ctx }, alerts] = await Promise.all([getFinance(), getAlerts()]);
  const range = rangeFromParams(params, ws.settings);
  const m = computeDashboard(ctx, range);
  const cur = m.baseCurrency;
  const fmt = (v: number | null | undefined, signed = false) => money(v, cur, { signed });

  if (ws.dataset.accounts.length === 0) {
    return (
      <>
        <PageHeader title={`Welcome${ws.settings.displayName ? `, ${ws.settings.displayName}` : ""}`} description="Set up your bankroll to start tracking." />
        <EmptyState
          icon={<Wallet />}
          title="Create your first bankroll account"
          description="Accounts hold your poker money (e.g. “Live CAD”, “Online USD”). Sessions, deposits and expenses are booked to an account."
          action={
            <Button asChild>
              <Link href="/bankroll?new=account">Create account</Link>
            </Button>
          }
        />
      </>
    );
  }

  const today = m.today;
  const upcoming = ws.planned.filter((p) => p.status === "planned" && p.plannedDate >= today).slice(0, 5);
  const recent = buildSessionRows(ws).slice(0, 8);
  const warnings = alerts.filter((a) => a.severity !== "info");
  const rangeLabel =
    range.preset === "all" ? "All time" : range.from === range.to ? dateLabel(range.from!) : `${range.from ? dateLabel(range.from) : "Start"} – ${range.to ? dateLabel(range.to) : "Today"}`;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-sm text-fg-muted">{greeting(ws.settings.timezone)}</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{ws.settings.displayName ? `Hi, ${ws.settings.displayName}` : "Your poker at a glance"}</h1>
          <p className="mt-1 text-sm text-fg-subtle">
            {rangeLabel} · amounts in {cur}
          </p>
        </div>
        <RangePicker current={range} />
      </div>

      {warnings.length > 0 ? (
        <Card className="mb-5 border-warning/25" role="status">
          <div className="flex items-center gap-2.5 border-b border-border px-5 py-3.5">
            <span className="flex size-7 items-center justify-center rounded-full bg-warning-soft text-warning">
              <AlertTriangle className="size-4" />
            </span>
            <h2 className="flex-1 text-sm font-semibold">{warnings.length === 1 ? "One thing to keep an eye on" : `${warnings.length} things to keep an eye on`}</h2>
            {warnings.length > 3 ? (
              <Link href="/goals" className="text-[13px] font-medium text-fg-muted hover:text-fg">
                See all
              </Link>
            ) : null}
          </div>
          <ul className="divide-y divide-border">
            {warnings.slice(0, 3).map((a) => (
              <li key={a.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className={a.severity === "critical" ? "text-sm font-medium text-negative" : "text-sm font-medium"}>{a.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-fg-muted sm:line-clamp-none">{a.message}</p>
                </div>
                {a.href ? (
                  <Link href={a.href} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-positive hover:underline">
                    Review <ArrowRight className="size-3.5" />
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {m.missingCurrencies.length ? (
        <Alert tone="info" className="mb-5" title="Some records are not included in totals">
          No exchange rate to {cur} for {m.missingCurrencies.join(", ")}. <Link className="underline" href="/settings/currencies">Add a rate</Link> to include them.
        </Alert>
      ) : null}

      <section aria-label="Headline metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="relative col-span-2 overflow-hidden rounded-3xl border border-gold/25 p-5 text-white shadow-card sm:p-7 lg:col-span-4" style={{ background: "var(--felt)" }}>
          <ChipStack />
          <div className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]">
            <HeroFigure
              label="Your bankroll"
              value={<span className="text-[#f3d27c]">{fmt(m.currentBankroll.amountMinor)}</span>}
              sub={`Across ${m.accounts.filter((a) => !a.account.archived).length} account(s)${m.currentBankroll.usedFallbackRate ? " · some rates estimated" : ""}`}
              info="Opening balances + deposits − withdrawals + poker results + bonuses/rakeback − expenses ± adjustments, across all accounts (converted to your base currency). Transfers net to zero. Not affected by the date filter."
              big
            />
            <HeroFigure
              label="Net poker profit"
              value={<HeroMoney amount={m.netPokerProfitMinor} text={fmt(m.netPokerProfitMinor, true)} />}
              sub="After expenses, not counting deposits"
              info="Cash results + tournament results + standalone bonuses/rakeback − expenses, for the selected period."
            />
            <HeroFigure
              label="Hourly rate"
              value={m.hourlyMinor === null ? "—" : <HeroMoney amount={m.hourlyMinor} text={`${fmt(m.hourlyMinor, true)}/h`} />}
              sub={`${hours(m.totalMinutes)} over ${m.completedCount} sessions${m.cashHourlyMinor !== null ? ` · cash ${fmt(m.cashHourlyMinor, true)}/h` : ""}`}
              info="(Cash + tournament results) ÷ hours played. Shown only when hours > 0."
            />
          </div>
        </div>

        <nav aria-label="Quick add" className="col-span-2 grid grid-cols-4 gap-2 sm:gap-3 lg:col-span-4">
          {QUICK_ACTIONS.map((q) => (
            <Link
              key={q.href}
              href={q.href}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface px-2 py-3.5 text-center shadow-card transition-colors hover:border-positive/40 hover:bg-surface-2 sm:flex-row sm:gap-3 sm:px-4 sm:text-left"
            >
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-5", q.tint)}>
                <q.icon />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold sm:text-sm">{q.label}</span>
                <span className="hidden text-xs text-fg-subtle sm:block">{q.hint}</span>
              </span>
            </Link>
          ))}
        </nav>
        <Stat label="Cash-game profit" value={fmt(m.cashProfitMinor, true)} tone={toneOf(m.cashProfitMinor)} sub={`${hours(m.cashMinutes)} played`} />
        <Stat label="Tournament profit" value={fmt(m.tournamentProfitMinor, true)} tone={toneOf(m.tournamentProfitMinor)} sub={`${m.tournaments.count} completed`} info="Payouts + bounties − total investment (buy-ins, fees, re-entries, rebuys, add-ons). Includes money committed to tournaments still in progress." />
        <Stat label="Expenses" value={fmt(m.expensesMinor)} sub={`Rake paid (info): ${fmt(m.rakePaidMinor)}`} info="Travel, food, coaching and other costs recorded in Expenses (net of refunds). Rake, tips and fees on sessions are inside session results and are not counted here again." />
        <Stat label="Avg session" value={fmt(m.avgResultMinor, true)} tone={toneOf(m.avgResultMinor)} sub={`Bonuses & rakeback: ${fmt(m.pokerIncomeMinor + m.sessionBonusMinor)}`} info="Average result of completed cash sessions and completed tournaments." />
        <Stat label="Winning sessions" value={pct(m.winningPct)} sub={`${m.winningCount} of ${m.completedCount}`} info="Winning completed sessions ÷ completed sessions with a valid result × 100%." />
        <Stat label="Tournament ROI" value={pct(m.tournaments.roiPct, 1, true)} tone={toneOf(m.tournaments.roiPct)} sub={`Invested ${fmt(m.tournaments.investmentMinor)}`} info="Net tournament profit ÷ total tournament investment × 100%, completed tournaments only." />
        <Stat label="ITM" value={pct(m.tournaments.itmPct)} sub={`${m.tournaments.cashes} cashes / ${m.tournaments.count}`} info="Tournaments with a prize payout ÷ completed tournaments × 100%. Bounties alone do not count as a cash." />
        <Stat
          label="Streaks"
          value={
            <span>
              <span className="text-positive">W{m.streaks.longestWin}</span> <span className="text-fg-subtle">/</span> <span className="text-negative">L{m.streaks.longestLoss}</span>
            </span>
          }
          sub={m.streaks.current.type === "none" ? "No current streak" : `Current: ${m.streaks.current.length} ${m.streaks.current.type === "win" ? "winning" : "losing"}`}
          info="Longest run of consecutive winning / losing completed sessions. A break-even session ends a streak."
        />
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Cumulative net profit</CardTitle>
              <CardDescription>Poker results + bonuses − expenses</CardDescription>
            </div>
            <Money amount={m.netPokerProfitMinor} currency={cur} signed className="text-sm font-semibold" />
          </CardHeader>
          <CardContent>
            {m.cumulative.length > 1 ? (
              <CumulativeChart data={m.cumulative.map((p) => ({ date: p.date, profit: p.cumulativeMinor }))} currency={cur} valueKey="profit" label="Cumulative profit" />
            ) : (
              <p className="py-16 text-center text-sm text-fg-subtle">Record at least two days of results to see a trend.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Best &amp; worst</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {m.best ? (
              <>
                <ResultLine label="Best session" r={m.best} cur={cur} />
                {m.worst && m.worst.id !== m.best.id ? <ResultLine label="Worst session" r={m.worst} cur={cur} /> : null}
              </>
            ) : (
              <p className="text-fg-subtle">No completed sessions in this period.</p>
            )}
            <div className="border-t border-border pt-4">
              <p className="text-xs text-fg-muted">Max drawdown (poker results)</p>
              <p className="num mt-1 text-lg font-semibold text-negative">{m.profitDrawdown.maxDrawdownMinor ? `−${fmt(m.profitDrawdown.maxDrawdownMinor)}` : fmt(0)}</p>
              <p className="text-xs text-fg-subtle">
                {m.profitDrawdown.maxDrawdownFrom && m.profitDrawdown.maxDrawdownTo ? `${shortDate(m.profitDrawdown.maxDrawdownFrom)} → ${shortDate(m.profitDrawdown.maxDrawdownTo)}` : "Largest peak-to-trough drop in cumulative profit"}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Bankroll growth</CardTitle>
              <CardDescription>Combined balance, including deposits &amp; withdrawals</CardDescription>
            </div>
            <span className="text-xs text-fg-muted">Peak {fmt(m.bankrollDrawdown.peakMinor)}</span>
          </CardHeader>
          <CardContent>
            {m.balanceHistory.length > 1 ? (
              <BalanceChart data={m.balanceHistory.map((p) => ({ date: p.date, balance: p.balanceMinor }))} currency={cur} />
            ) : (
              <p className="py-16 text-center text-sm text-fg-subtle">Not enough history yet.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Monthly performance</CardTitle>
              <CardDescription>Net poker profit per month</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {m.monthly.length ? (
              <SignedBars data={m.monthly.map((r) => ({ month: r.month, net: r.netMinor }))} currency={cur} xKey="month" valueKey="net" label="Net profit" format="month" />
            ) : (
              <p className="py-16 text-center text-sm text-fg-subtle">No results in this period.</p>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent sessions</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/sessions">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-2">
            {recent.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center text-sm text-fg-subtle">
                No sessions yet.
                <Button asChild size="sm">
                  <Link href="/sessions/new">
                    <Plus /> Log your first session
                  </Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-0.5">
                {recent.map((r) => (
                  <li key={r.id}>
                    <Link href={r.href} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2">
                      <KindIcon kind={r.kind} netMinor={r.netMinor} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{r.title}</p>
                        <p className="truncate text-xs text-fg-muted">
                          {shortDate(r.date)} · {r.place ?? SETTING_LABELS[r.setting]} · {duration(r.minutes)}
                        </p>
                      </div>
                      {r.netMinor !== null ? <Money amount={r.netMinor} currency={r.currency} signed className="text-sm font-semibold" /> : <Badge tone="warning">{r.status === "draft" ? "Draft" : r.status}</Badge>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="size-4 text-fg-muted" /> Upcoming
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/calendar">Plan</Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-2">
              {upcoming.length === 0 ? (
                <p className="text-sm text-fg-subtle">No planned sessions.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {upcoming.map((p) => (
                    <li key={p.id} className="flex justify-between gap-3">
                      <span className="truncate">{p.title ?? (p.kind === "cash" ? "Cash game" : "Tournament")}</span>
                      <span className="whitespace-nowrap text-fg-muted">
                        {shortDate(p.plannedDate)}
                        {p.startTime ? ` ${p.startTime}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Accounts</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/bankroll">Manage</Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-2">
              <ul className="space-y-2 text-sm">
                {m.accounts
                  .filter((a) => !a.account.archived)
                  .map((a) => (
                    <li key={a.account.id} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 truncate">
                        {a.belowMinimum ? <AlertTriangle className="size-3.5 text-negative" aria-label="Below minimum" /> : null}
                        {a.account.name}
                      </span>
                      <Money amount={a.balanceMinor} currency={a.account.currency} colored={false} />
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>
    </>
  );
}

function ResultLine({ label, r, cur }: { label: string; r: { id: string; kind: string; date: string; netMinor: number; name: string | null }; cur: string }) {
  return (
    <Link href={r.kind === "cash" ? `/sessions/${r.id}` : `/tournaments/${r.id}`} className="flex items-center justify-between gap-3 hover:opacity-80">
      <div className="min-w-0">
        <p className="text-xs text-fg-muted">{label}</p>
        <p className="truncate">
          {r.name ?? "Cash game"} · {shortDate(r.date)}
        </p>
      </div>
      <Money amount={r.netMinor} currency={cur} signed className="shrink-0 font-semibold" />
    </Link>
  );
}

function greeting(timeZone: string) {
  let hour = new Date().getHours();
  try {
    hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date()));
  } catch {
    /* unknown time zone: fall back to server time */
  }
  if (hour < 5) return "Late night grind";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const QUICK_ACTIONS = [
  { href: "/sessions/new", label: "Cash game", hint: "Log a session", icon: Coins, tint: "bg-positive-soft text-positive" },
  { href: "/tournaments/new", label: "Tournament", hint: "Log an MTT", icon: Trophy, tint: "bg-gold-soft text-gold" },
  { href: "/expenses?new=1", label: "Expense", hint: "Travel, food…", icon: Receipt, tint: "bg-negative-soft text-negative" },
  { href: "/bankroll?new=transaction", label: "Deposit", hint: "Add or withdraw", icon: Wallet, tint: "bg-[rgba(106,168,247,0.12)] text-info" },
];

function HeroMoney({ amount, text }: { amount: number | null; text: string }) {
  const tone = toneOf(amount);
  return <span className={cn("num", tone === "positive" ? "text-[#6ff0bd]" : tone === "negative" ? "text-[#ff9a9d]" : "text-white")}>{text}</span>;
}

/** Decorative poker chips in the corner of the bankroll card. */
function ChipStack() {
  return (
    <svg aria-hidden viewBox="0 0 120 120" className="pointer-events-none absolute -right-6 -top-6 size-40 opacity-25 sm:size-52">
      {[
        { cx: 70, cy: 50, c: "#f3d27c" },
        { cx: 45, cy: 75, c: "#ffffff" },
        { cx: 88, cy: 85, c: "#ff8a8d" },
      ].map((chip) => (
        <g key={chip.cx}>
          <circle cx={chip.cx} cy={chip.cy} r="24" fill="none" stroke={chip.c} strokeWidth="6" strokeDasharray="7 5.6" />
          <circle cx={chip.cx} cy={chip.cy} r="15" fill="none" stroke={chip.c} strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}

function HeroFigure({ label, value, sub, info, big }: { label: string; value: React.ReactNode; sub: string; info: string; big?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[13px] font-medium text-white/70 [&_button]:text-white/60">
        {label}
        <InfoTip content={info} label={`How ${label} is calculated`} />
      </p>
      <p className={cn("num mt-1.5 truncate font-semibold tracking-tight", big ? "text-[2.25rem] leading-tight sm:text-[2.6rem]" : "text-2xl sm:text-[1.75rem]")}>{value}</p>
      <p className="mt-1 text-xs text-white/55">{sub}</p>
    </div>
  );
}
