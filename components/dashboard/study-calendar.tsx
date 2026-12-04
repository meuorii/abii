"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { buildStudyCalendarOption } from "@/components/charts/study-calendar-option";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { formatStudyDate } from "@/components/charts/learning-activity-options";
import { StudyCalendarPlotSkeleton } from "@/components/dashboard/study-calendar-skeleton";
import { shiftStudyMonth, studyCalendarGrid, studyHeatColors, type StudyCalendarData } from "@/lib/progress/study-calendar";

const control = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-foreground hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-40";
const field = "min-h-11 min-w-0 rounded-lg border border-border bg-surface px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover";

function CalendarPlot({ data, date, onSelect }: { data: StudyCalendarData; date: string; onSelect: (day: string) => void }) {
  const { days, weeks } = useMemo(() => studyCalendarGrid(data.start, data.end), [data.start, data.end]);
  const option = useMemo(() => buildStudyCalendarOption(data, date), [data, date]);

  return <div className="mx-auto w-full max-w-md">
    <div className="relative ml-5 h-5 text-[10px] font-medium text-muted" aria-hidden="true">
      {days.filter(({ date }) => date.endsWith("-01")).map(({ date, week }) => (
        <span key={date} className="absolute" style={{ left: (week / weeks) * 100 + "%" }}>{formatStudyDate(date, { month: "short" })}</span>
      ))}
    </div>
    <div className="grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)]">
      <div aria-hidden="true" className="grid w-5 shrink-0 grid-rows-7 items-center text-[9px] text-muted">
        <span>M</span><span/><span>W</span><span/><span>F</span><span/><span>S</span>
      </div>
      <LearnerEChart option={option} label="Study calendar heatmap. Use Inspect a date to read daily counts." className="min-h-0" style={{ aspectRatio: weeks + " / 7" }} onDataClick={(index) => {
        const day = days[index]?.date;
        if (day && day <= data.today) onSelect(day);
      }} />
    </div>
  </div>;
}

export function StudyCalendar() {
  const [month, setMonth] = useState<string>();
  const [last, setLast] = useState<{ requested?: string; data: StudyCalendarData }>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [date, setDate] = useState("");
  const [choosingMonth, setChoosingMonth] = useState(false);
  const plot = useRef<HTMLDivElement>(null);
  const inspect = useRef<HTMLSelectElement>(null);
  const picker = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const query = month ? "?month=" + encodeURIComponent(month) : "";
    void fetch("/api/dashboard/study-calendar" + query, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Study calendar request failed");
        const data: StudyCalendarData = await response.json();
        if (!controller.signal.aborted) setLast({ requested: month, data });
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [month, retry]);

  useEffect(() => {
    if (!date && !choosingMonth) return;
    const closeOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!plot.current?.contains(event.target)) setDate("");
      if (!picker.current?.contains(event.target)) setChoosingMonth(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (date && plot.current?.contains(document.activeElement)) inspect.current?.focus();
      if (choosingMonth && picker.current?.contains(document.activeElement)) picker.current.querySelector("button")?.focus();
      setDate("");
      setChoosingMonth(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [date, choosingMonth]);

  const data = last?.requested === month ? last?.data : undefined;
  const latest = last?.data.today.slice(0, 7);
  const earliest = last?.data.earliestMonth;
  const active = month ?? latest;
  const year = Number(active?.slice(0, 4));
  const days = useMemo(() => data ? studyCalendarGrid(data.start, data.end).days.filter(({ date }) => date <= data.today) : [], [data]);
  const navigate = (next: string) => {
    if (!latest || !earliest || next < earliest || next > latest || next === active) return;
    setFailed(false);
    setDate("");
    setChoosingMonth(false);
    setMonth(next);
  };
  const count = date && data ? data.counts[date] ?? 0 : 0;
  const loading = !data && !failed;

  return <section aria-labelledby="study-calendar-heading" className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-6">
    <h2 id="study-calendar-heading" className="text-base font-semibold text-foreground sm:text-lg">Study Calendar</h2>
    <div className="my-2 flex items-center justify-between gap-1">
      <button type="button" className={control} aria-label="Previous month" disabled={!active || !earliest || active <= earliest} onClick={() => active && navigate(shiftStudyMonth(active, -1))}><ChevronLeft className="size-4" aria-hidden="true"/></button>
      <div className="relative min-w-0" ref={picker}>
        <button type="button" className={control + " gap-1 px-2 text-xs font-semibold"} disabled={!active} aria-expanded={choosingMonth} onClick={() => setChoosingMonth(!choosingMonth)}>
          {active ? formatStudyDate(active + "-01", { month: "long", year: "numeric" }) : "Select month"}<ChevronDown className="size-4 shrink-0" aria-hidden="true"/>
        </button>
        {choosingMonth && active && earliest && latest && <div className="absolute top-full left-1/2 z-20 flex -translate-x-1/2 gap-2 rounded-xl border border-border bg-background p-3 shadow-sm">
          <select className={field} aria-label="Calendar month" value={active} onChange={(event) => navigate(event.target.value)}>
            {Array.from({ length: 12 }, (_, index) => year + "-" + String(index + 1).padStart(2, "0")).filter((value) => value >= earliest && value <= latest).map((value) => <option key={value} value={value}>{formatStudyDate(value + "-01", { month: "long" })}</option>)}
          </select>
          <select className={field} aria-label="Calendar year" value={year} onChange={(event) => {
            const candidate = event.target.value + active.slice(4);
            navigate(candidate < earliest ? earliest : candidate > latest ? latest : candidate);
          }}>
            {Array.from({ length: Number(latest.slice(0, 4)) - Number(earliest.slice(0, 4)) + 1 }, (_, index) => Number(latest.slice(0, 4)) - index).map((value) => <option key={value}>{value}</option>)}
          </select>
        </div>}
      </div>
      <button type="button" className={control} aria-label="Next month" disabled={!active || !latest || active >= latest} onClick={() => active && navigate(shiftStudyMonth(active, 1))}><ChevronRight className="size-4" aria-hidden="true"/></button>
    </div>
    <div ref={plot} className="relative my-auto min-h-28 min-w-0" aria-busy={loading}>
      <div className="grid">
        {last && <div aria-hidden={!data || undefined} className={data ? "col-start-1 row-start-1" : "invisible col-start-1 row-start-1"}>
          <CalendarPlot data={last.data} date={date} onSelect={(day) => { if (data) setDate(date === day ? "" : day); }}/>
        </div>}
        {!data && <div className="col-start-1 row-start-1">
          {failed
            ? <div className="flex h-full min-h-28 flex-col items-center justify-center text-center text-xs text-muted"><p role="alert">Study activity couldn’t load.</p><button type="button" className={control + " px-3 font-semibold"} onClick={() => { setFailed(false); setRetry(retry + 1); }}>Try again</button></div>
            : <><p className="sr-only" role="status">Loading study calendar</p><StudyCalendarPlotSkeleton/></>}
        </div>}
      </div>
      <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-x-3">
        <select ref={inspect} aria-label="Inspect a study date" aria-describedby={date ? "study-calendar-date" : undefined} className={field + " max-w-full"} disabled={!data} value={date} onChange={(event) => setDate(event.target.value)}>
          <option value="">Inspect a date</option>
          {days.map(({ date }) => <option key={date} value={date}>{formatStudyDate(date)}</option>)}
        </select>
        <div className="flex items-center gap-1 text-[10px] text-muted" aria-label="Intensity levels: 0, 1, 2, 3 to 4, 5 or more sessions">
          Less {studyHeatColors.map((color) => <span key={color} aria-hidden="true" className="size-2.5 rounded-sm border border-border" style={{ backgroundColor: color }}/>) } More
        </div>
      </div>
      {date && data && <aside id="study-calendar-date" className="absolute bottom-12 left-1/2 z-10 w-56 max-w-full -translate-x-1/2 rounded-xl border border-border bg-background p-4 shadow-sm" aria-label="Study date details">
        <button type="button" aria-label="Close study date" className={control + " absolute top-0 right-0"} onClick={() => { setDate(""); inspect.current?.focus(); }}><X className="size-4" aria-hidden="true"/></button>
        <div role="status">
          <p className="pr-7 text-xs font-semibold text-foreground">{formatStudyDate(date)}</p>
          <div className="mt-3 flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary-surface text-primary"><BookOpen className="size-4" aria-hidden="true"/></span>
            <div><p className="text-lg font-bold tabular-nums text-foreground">{count}</p><p className="text-xs text-muted">Completed study {count === 1 ? "session" : "sessions"}</p></div>
          </div>
        </div>
      </aside>}
    </div>
  </section>;
}
