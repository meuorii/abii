"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { buildStudyCalendarOption } from "@/components/charts/study-calendar-option";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { formatStudyDate } from "@/components/charts/learning-activity-options";
import { StudyCalendarPlotSkeleton } from "@/components/dashboard/study-calendar-skeleton";
import { calculateStudyCalendarPopoverPlacement, isInitialCalendarWindowCovered, shiftStudyMonth, studyCalendarGrid, studyHeatColors, type StudyCalendarData, type StudyCalendarInitialResult } from "@/lib/progress/study-calendar";

const control = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-foreground hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-40";
const field = "min-h-11 min-w-0 rounded-lg border border-border bg-surface px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover";
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function CalendarPlot({ data, date, weeks, cellRect, keyboardFocus, onCellChange, onSelect, onInitialReady }: { data: StudyCalendarData; date: string; weeks: number; cellRect: DOMRect | null; keyboardFocus: boolean; onCellChange: (rect: DOMRect | null) => void; onSelect: (day: string) => void; onInitialReady?: () => void }) {
  const option = useMemo(() => buildStudyCalendarOption(data), [data]);
  const chartCell = useMemo(() => ({ date, weeks, onChange: onCellChange }), [date, weeks, onCellChange]);
  const chartHost = useRef<HTMLDivElement>(null);
  const hostRect = chartHost.current?.getBoundingClientRect();

  return <div className="mx-auto w-full max-w-md">
    <div className="relative ml-6 h-5 text-[10px] font-medium text-muted" aria-hidden="true">
      {studyCalendarGrid(data.start, data.end).days.filter(({ date }) => date.endsWith("-01")).map(({ date, week }) => (
        <span key={date} className="absolute" style={{ left: (week / weeks) * 100 + "%" }}>{formatStudyDate(date, { month: "short" })}</span>
      ))}
    </div>
    <div className="grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)] gap-1">
      <div aria-hidden="true" className="grid w-5 shrink-0 grid-rows-7 items-center text-[9px] text-muted">
        <span>M</span><span/><span>W</span><span/><span>F</span><span/><span>S</span>
      </div>
      <div ref={chartHost} className="relative min-w-0" style={{ aspectRatio: weeks + " / 7" }}>
        <LearnerEChart option={option} label="Study calendar heatmap. Use Inspect a date to read daily counts." className="absolute inset-0 min-h-0" calendarCell={chartCell} animateInitial={false} onInitialReady={onInitialReady} onDataClick={(_index, value) => {
          const day = Array.isArray(value) && typeof value[0] === "string" ? value[0] : undefined;
          if (day && day <= data.today) onSelect(day);
        }} />
        {date && cellRect && hostRect && <span aria-hidden="true" className={"pointer-events-none absolute border-2 " + (keyboardFocus ? "border-primary-active" : "border-primary")} style={{ left: cellRect.left - hostRect.left, top: cellRect.top - hostRect.top, width: cellRect.width, height: cellRect.height }} />}
      </div>
    </div>
  </div>;
}

export function StudyCalendar({ initialResult, onInitialReady }: { initialResult: StudyCalendarInitialResult; onInitialReady?: () => void }) {
  const [month, setMonth] = useState<string>();
  const [last, setLast] = useState<{ requested?: string; data: StudyCalendarData } | undefined>(() => initialResult.status === "success" ? { data: initialResult.data } : undefined);
  const [failed, setFailed] = useState(initialResult.status === "error");
  const [retry, setRetry] = useState(0);
  const [date, setDate] = useState("");
  const [choosingMonth, setChoosingMonth] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>();
  const [cellRect, setCellRect] = useState<DOMRect | null>(null);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [popover, setPopover] = useState<{ left: number; top: number; width: number; pointerLeft: number; placement: "above" | "below" }>();
  const plot = useRef<HTMLDivElement>(null);
  const inspect = useRef<HTMLSelectElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const pickerTrigger = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLElement>(null);
  const updateCellRect = useCallback((rect: DOMRect | null) => {
    setCellRect((current) => rect && current && Math.abs(rect.left - current.left) < 0.25 && Math.abs(rect.top - current.top) < 0.25 && Math.abs(rect.width - current.width) < 0.25 && Math.abs(rect.height - current.height) < 0.25 ? current : rect);
  }, []);

  useEffect(() => {
    if (retry === 0 && isInitialCalendarWindowCovered(initialResult, month)) return;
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
  }, [initialResult, month, retry]);

  useEffect(() => {
    if (!date && !choosingMonth) return;
    const closeOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!plot.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) setDate("");
      if (!picker.current?.contains(event.target)) setChoosingMonth(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (date) { setDate(""); inspect.current?.focus(); }
      if (choosingMonth) { setChoosingMonth(false); pickerTrigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [date, choosingMonth]);

  const initialCurrentWindow = initialResult.status === "success" && (!month || initialResult.data.month === month) ? initialResult.data : undefined;
  const data = last && last.requested === month ? last.data : initialCurrentWindow;
  const latest = last?.data.today.slice(0, 7);
  const earliest = last?.data.earliestMonth;
  const active = month ?? latest;
  const year = Number(active?.slice(0, 4));
  const displayData = data ?? last?.data;
  const grid = useMemo(() => displayData ? studyCalendarGrid(displayData.start, displayData.end) : { days: [], weeks: 14 }, [displayData]);
  const days = useMemo(() => data ? grid.days.filter(({ date }) => date <= data.today) : [], [grid.days, data]);
  const navigate = useCallback((next: string) => {
    if (!latest || !earliest || next < earliest || next > latest || next === active) return;
    setFailed(false);
    setDate("");
    setCellRect(null);
    setPopover(undefined);
    setChoosingMonth(false);
    setMonth(next);
  }, [active, earliest, latest]);
  const chooseMonth = useCallback((next: string) => {
    if (next === active) {
      setDate("");
      setCellRect(null);
      setPopover(undefined);
      setChoosingMonth(false);
    } else navigate(next);
    pickerTrigger.current?.focus();
  }, [active, navigate]);
  const selectDate = useCallback((next: string) => {
    setCellRect(null);
    setPopover(undefined);
    setDate((current) => current === next ? "" : next);
  }, []);
  const count = date && data ? data.counts[date] ?? 0 : 0;
  const loading = !data && !failed;

  useEffect(() => {
    if (!date || !cellRect || !popoverRef.current) { setPopover(undefined); return; }
    const rect = popoverRef.current.getBoundingClientRect();
    const availableHeight = window.innerHeight - (window.matchMedia("(min-width: 1024px)").matches ? 0 : 64);
    const viewport = { width: window.innerWidth, height: availableHeight, top: 80 };
    const next = calculateStudyCalendarPopoverPlacement(cellRect, viewport, { width: rect.width || 240, height: rect.height || 112 });
    if (cellRect.bottom < viewport.top || cellRect.bottom > availableHeight || cellRect.right < 0 || cellRect.left > window.innerWidth) {
      setDate("");
      setPopover(undefined);
      return;
    }
    setPopover(next);
  }, [date, cellRect, count]);

  useEffect(() => {
    const node = popoverRef.current;
    if (!node || !date) return;
    const resize = new ResizeObserver(() => {
      if (!cellRect) return;
      const rect = node.getBoundingClientRect();
      const availableHeight = window.innerHeight - (window.matchMedia("(min-width: 1024px)").matches ? 0 : 64);
      if (cellRect.bottom < 80 || cellRect.bottom > availableHeight || cellRect.right < 0 || cellRect.left > window.innerWidth) {
        setDate("");
        return;
      }
      setPopover(calculateStudyCalendarPopoverPlacement(cellRect, { width: window.innerWidth, height: availableHeight, top: 80 }, { width: rect.width, height: rect.height }));
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, [date, cellRect]);

  const pickerOpen = () => { setPickerYear(year); setChoosingMonth(true); };
  const pickerLowYear = Number(earliest?.slice(0, 4));
  const pickerHighYear = Number(latest?.slice(0, 4));

  return <section aria-labelledby="study-calendar-heading" className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-6">
    <h2 id="study-calendar-heading" className="text-base font-semibold text-foreground sm:text-lg">Study Calendar</h2>
    <div className="my-2 flex items-center justify-between gap-1">
      <button type="button" className={control} aria-label="Previous month" disabled={!active || !earliest || active <= earliest} onClick={() => active && navigate(shiftStudyMonth(active, -1))}><ChevronLeft className="size-4" aria-hidden="true"/></button>
      <div className="relative min-w-0" ref={picker}>
        <button ref={pickerTrigger} type="button" className={control + " gap-1 px-2 text-xs font-semibold"} disabled={!active} aria-expanded={choosingMonth} aria-haspopup="dialog" onClick={() => choosingMonth ? setChoosingMonth(false) : pickerOpen()}>
          {active ? formatStudyDate(active + "-01", { month: "long", year: "numeric" }) : "Select month"}<ChevronDown className="size-4 shrink-0" aria-hidden="true"/>
        </button>
        {choosingMonth && active && earliest && latest && pickerYear !== undefined && <div role="dialog" aria-label="Choose calendar month" className="absolute top-full left-1/2 z-20 mt-1 w-64 -translate-x-1/2 rounded-xl border border-border bg-background p-3 shadow-sm sm:w-72">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" className={control} aria-label="Previous picker year" disabled={pickerYear <= pickerLowYear} onClick={() => setPickerYear(pickerYear - 1)}><ChevronLeft className="size-4" aria-hidden="true"/></button>
            <span className="text-sm font-semibold text-foreground" aria-live="polite">{pickerYear}</span>
            <button type="button" className={control} aria-label="Next picker year" disabled={pickerYear >= pickerHighYear} onClick={() => setPickerYear(pickerYear + 1)}><ChevronRight className="size-4" aria-hidden="true"/></button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {monthNames.map((name, index) => {
              const candidate = pickerYear + "-" + String(index + 1).padStart(2, "0");
              const disabled = candidate < earliest || candidate > latest;
              return <button key={candidate} type="button" disabled={disabled} aria-pressed={candidate === active} className="min-h-11 rounded-lg text-sm text-foreground hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover aria-pressed:bg-primary aria-pressed:text-white disabled:cursor-not-allowed disabled:opacity-40" onClick={() => chooseMonth(candidate)}>{name}</button>;
            })}
          </div>
        </div>}
      </div>
      <button type="button" className={control} aria-label="Next month" disabled={!active || !latest || active >= latest} onClick={() => active && navigate(shiftStudyMonth(active, 1))}><ChevronRight className="size-4" aria-hidden="true"/></button>
    </div>
    <div ref={plot} className="relative my-auto min-h-28 min-w-0" aria-busy={loading}>
      <div className="grid">
        {last && <div aria-hidden={!data || undefined} className={data ? "col-start-1 row-start-1" : "invisible col-start-1 row-start-1"}>
          <CalendarPlot data={last.data} date={date} weeks={grid.weeks} cellRect={cellRect} keyboardFocus={keyboardFocus} onCellChange={updateCellRect} onSelect={(day) => { if (data) selectDate(day); }} onInitialReady={onInitialReady}/>
        </div>}
        {!data && <div className="col-start-1 row-start-1">
          {failed
            ? <div className="flex h-full min-h-28 flex-col items-center justify-center text-center text-xs text-muted"><p role="alert">Study activity couldn’t load.</p><button type="button" className={control + " px-3 font-semibold"} onClick={() => { setFailed(false); setRetry(retry + 1); }}>Try again</button></div>
            : <><p className="sr-only" role="status">Loading study calendar</p><StudyCalendarPlotSkeleton weeks={grid.weeks}/></>}
        </div>}
      </div>
      <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-x-3">
        <select ref={inspect} aria-label="Inspect a study date" aria-describedby={date ? "study-calendar-date" : undefined} className={field + " max-w-full"} disabled={!data} value={date} onFocus={() => setKeyboardFocus(true)} onBlur={() => setKeyboardFocus(false)} onChange={(event) => { setCellRect(null); setPopover(undefined); setDate(event.target.value); }}>
          <option value="">Inspect a date</option>
          {days.map(({ date }) => <option key={date} value={date}>{formatStudyDate(date)}</option>)}
        </select>
        <div className="flex items-center gap-1 text-[10px] text-muted" aria-label="Intensity levels: 0, 1, 2, 3 to 4, 5 or more sessions">
          Less {studyHeatColors.map((color) => <span key={color} aria-hidden="true" className="size-2.5 rounded-sm border border-border" style={{ backgroundColor: color }}/>) } More
        </div>
      </div>
    </div>
    {date && data && typeof document !== "undefined" && createPortal(<aside ref={popoverRef} id="study-calendar-date" className="fixed z-[100] w-[min(15rem,calc(100vw-1rem))] rounded-xl border border-border bg-background p-4 shadow-sm" style={{ left: popover?.left ?? -10000, top: popover?.top ?? -10000, width: popover?.width }} aria-label="Study date details">
      <span aria-hidden="true" className={"absolute size-2 rotate-45 bg-background " + (popover?.placement === "below" ? "top-[-5px] border-l border-t border-border" : "bottom-[-5px] border-r border-b border-border")} style={{ left: (popover?.pointerLeft ?? 116) - 4 }}/>
      <button type="button" aria-label="Close study date" className={control + " absolute top-0 right-0"} onClick={() => { setDate(""); inspect.current?.focus(); }}><X className="size-4" aria-hidden="true"/></button>
      <div role="status">
        <p className="pr-11 text-xs font-medium text-muted">{formatStudyDate(date)}</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary-surface text-primary"><BookOpen className="size-4" aria-hidden="true"/></span>
          <div><p className="text-2xl font-bold tabular-nums text-foreground">{count}</p><p className="text-xs text-muted">Completed study {count === 1 ? "session" : "sessions"}</p></div>
        </div>
      </div>
    </aside>, document.body)}
  </section>;
}
