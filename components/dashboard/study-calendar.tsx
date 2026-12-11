"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { buildStudyCalendarOption } from "@/components/charts/study-calendar-option";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { formatStudyDate } from "@/components/charts/learning-activity-options";
import { Button } from "@/components/ui/button";
import { StudyCalendarPlotSkeleton } from "./study-calendar-skeleton";
import {
  dashboardActionSizeClass, dashboardCalendarContextClass, dashboardCalendarFooterClass, dashboardCalendarFullMonthClass,
  dashboardCalendarHeaderClass, dashboardCalendarHeadingClass, dashboardCalendarInspectSizeClass, dashboardCalendarInspectVisualClass,
  dashboardCalendarLabelClass, dashboardCalendarLegendClass, dashboardCalendarLegendSquareClass, dashboardCalendarMetricLabelClass,
  dashboardCalendarMetrics, dashboardCalendarMetricsClass, dashboardCalendarMetricValueClass, dashboardCalendarMonthClass, dashboardCalendarMonthOffset,
  dashboardCalendarNavButtonClass, dashboardCalendarNavClass, dashboardCalendarNavIconClass, dashboardCalendarPickerClass,
  dashboardCalendarPickerIconClass, dashboardCalendarPlotClass, dashboardCalendarSectionClass, dashboardCalendarShortMonthClass,
  dashboardCardClass, dashboardMetricClass, dashboardMetricUnitClass,
} from "./dashboard-layout";
import { useDashboardWidth } from "./use-dashboard-width";
import {
  calculateStudyCalendarPopoverPlacement, fitStudyCalendar, getCoveredStudyCalendarWindow, isVisibleStudyDate, shiftStudyMonth,
  STUDY_CALENDAR_WEEKDAYS, STUDY_CELL_GAP, studyCalendarCellRect, studyCalendarGrid, studyCalendarRange,
  type StudyCalendarData, type StudyCalendarInitialResult,
} from "@/lib/progress/study-calendar";

const calendarButton = "inline-flex items-center justify-center rounded-lg text-foreground enabled:hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-40";
const control = calendarButton + " min-h-11 min-w-11 shrink-0";
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const intensityClasses = ["bg-background", "bg-secondary-surface", "bg-(--study-calendar-level-two)", "bg-(--study-calendar-level-three)", "bg-primary"];

type Geometry = ReturnType<typeof fitStudyCalendar>;
type CalendarDay = ReturnType<typeof studyCalendarGrid>["days"][number];
type CalendarRequest = { month?: string; status: "ready" | "loading" | "error" };

function CalendarPlot({ data, geometry, days, selected, keyboardFocus, onCellChange, onSelect, onInitialReady, onError }: {
  data: StudyCalendarData;
  geometry: Geometry;
  days: CalendarDay[];
  selected?: CalendarDay;
  keyboardFocus: boolean;
  onCellChange: (rect: DOMRect | null) => void;
  onSelect: (day: string) => void;
  onInitialReady?: () => void;
  onError: () => void;
}) {
  const option = useMemo(() => buildStudyCalendarOption(geometry, data.counts), [geometry, data.counts]);
  // ECharts sizes its canvas in whole pixels. Round the canvas out, keeping the cells fractional.
  const plotWidth = Math.ceil(geometry.width);
  const plotHeight = Math.ceil(geometry.height);
  const chartCell = useMemo(() => ({
    rect: selected && studyCalendarCellRect(selected, geometry),
    plotWidth,
    plotHeight,
    onChange: onCellChange,
  }), [selected, geometry, onCellChange, plotWidth, plotHeight]);
  return (
    <>
      <div className={dashboardCalendarLabelClass + " col-start-1 row-start-1 grid items-center"} aria-hidden="true" style={{ gridAutoRows: geometry.cellSize, rowGap: STUDY_CELL_GAP }}>
        {STUDY_CALENDAR_WEEKDAYS.map((weekday) => <span key={weekday}>{weekday}</span>)}
      </div>
      <div className="col-start-2 row-start-1 min-w-0">
        <div className="relative max-w-full" style={{ width: geometry.width, height: geometry.height }}>
          <LearnerEChart option={option} label="Study calendar heatmap. Use Inspect a date to read daily counts."
            className="absolute inset-0 min-h-0" style={{ width: plotWidth, height: plotHeight }} calendarCell={chartCell} animateInitial={false} animateUpdates={false}
            onInitialReady={onInitialReady} onError={onError} onDataClick={(index) => {
              const day = days[index];
              if (day) onSelect(day.date);
            }} />
          {chartCell.rect && <span aria-hidden="true" className={"pointer-events-none absolute rounded-[3px] border-2 " + (keyboardFocus ? "border-primary-active" : "border-primary")} style={chartCell.rect} />}
        </div>
        <div className={dashboardCalendarMonthClass + " " + dashboardCalendarLabelClass} aria-hidden="true">
          {days.filter(({ date }) => date.endsWith("-01")).map(({ date, week }) => (
            <span key={date} className="absolute" style={{ left: dashboardCalendarMonthOffset(week * geometry.pitch, geometry.width) }}>{formatStudyDate(date, { month: "short" })}</span>
          ))}
        </div>
      </div>
    </>
  );
}

export function StudyCalendar({ initialResult, onInitialReady }: { initialResult: StudyCalendarInitialResult; onInitialReady?: () => void }) {
  const seed = initialResult.status === "success" ? initialResult.data : undefined;
  const [snapshot, setSnapshot] = useState(seed);
  const [windowData, setWindowData] = useState(seed);
  const [request, setRequest] = useState<CalendarRequest>({ status: seed ? "ready" : "error" });
  const controller = useRef<AbortController | null>(null);
  const [chartFailed, setChartFailed] = useState(false);
  const [chartAttempt, setChartAttempt] = useState(0);
  const [date, setDate] = useState("");
  const [pickerYear, setPickerYear] = useState<number>();
  const [cellRect, setCellRect] = useState<DOMRect | null>(null);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [popover, setPopover] = useState<ReturnType<typeof calculateStudyCalendarPopoverPlacement>>();
  const plotRegion = useRef<HTMLDivElement>(null);
  const plotMeasure = useRef<HTMLDivElement>(null);
  const inspect = useRef<HTMLSelectElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const pickerDialog = useRef<HTMLDivElement>(null);
  const pickerTrigger = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLElement>(null);

  useEffect(() => () => controller.current?.abort(), []);
  const availableWidth = useDashboardWidth(plotMeasure);
  const latest = snapshot?.today.slice(0, 7);
  const earliest = snapshot?.earliestMonth;
  const active = request.month ?? latest;
  const loading = request.status === "loading";
  const windowReady = request.status === "ready" && Boolean(windowData) && !chartFailed;
  const geometry = useMemo(() => windowData && availableWidth > 0 ? fitStudyCalendar(windowData, availableWidth) : undefined, [availableWidth, windowData]);
  const days = useMemo(() => geometry ? studyCalendarGrid(geometry.start, geometry.end).days : [], [geometry]);
  const selected = windowReady ? days.find((day) => day.date === date) : undefined;
  const count = selected ? windowData?.counts[selected.date] ?? 0 : 0;
  const requestedRange = active && earliest && snapshot ? { month: active, ...studyCalendarRange(active, earliest, snapshot.today) } : undefined;
  const choosingMonth = pickerYear !== undefined;

  useLayoutEffect(() => {
    if (!choosingMonth) return;
    const dialog = pickerDialog.current;
    (dialog?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? dialog?.querySelector<HTMLButtonElement>("button[aria-pressed]:enabled"))?.focus();
  }, [choosingMonth]);

  function loadMonth(month?: string) {
    controller.current?.abort();
    const cached = month ? getCoveredStudyCalendarWindow(snapshot, month) : undefined;
    if (cached) {
      setWindowData(cached);
      setRequest({ month, status: "ready" });
      return;
    }
    const next = new AbortController();
    controller.current = next;
    setRequest({ month, status: "loading" });
    const query = month ? "?month=" + encodeURIComponent(month) : "";
    void fetch("/api/dashboard/study-calendar" + query, { signal: next.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Study calendar request failed");
        const data: StudyCalendarData = await response.json();
        if (month && data.month !== month) throw new Error("Study calendar response month did not match");
        if (next.signal.aborted) return;
        setSnapshot(data);
        setWindowData(data);
        setRequest({ month, status: "ready" });
      })
      .catch(() => {
        if (!next.signal.aborted) setRequest({ month, status: "error" });
      });
  }

  function navigate(month: string) {
    if (!latest || !earliest || month < earliest || month > latest || month === active) return;
    loadMonth(month);
  }

  const closeDate = useCallback((restoreFocus = false) => {
    setDate("");
    setCellRect(null);
    setPopover(undefined);
    if (restoreFocus) inspect.current?.focus({ preventScroll: true });
  }, []);
  const updateCell = useCallback((rect: DOMRect | null) => {
    setCellRect((current) => rect && current && Math.abs(rect.left - current.left) < 0.25 && Math.abs(rect.top - current.top) < 0.25 && Math.abs(rect.width - current.width) < 0.25 && Math.abs(rect.height - current.height) < 0.25 ? current : rect);
  }, []);
  const handleChartError = useCallback(() => {
    setChartFailed(true);
    onInitialReady?.();
  }, [onInitialReady]);

  useEffect(() => {
    if (windowReady && date && geometry && !isVisibleStudyDate(date, geometry)) closeDate();
  }, [closeDate, date, geometry, windowReady]);

  useEffect(() => {
    if (!date && !choosingMonth) return;
    const closeOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!plotRegion.current?.contains(event.target) && !popoverRef.current?.contains(event.target) && !header.current?.contains(event.target)) closeDate();
      if (!header.current?.contains(event.target)) setPickerYear(undefined);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (choosingMonth) {
        setPickerYear(undefined);
        pickerTrigger.current?.focus({ preventScroll: true });
      } else if (date) closeDate(true);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [date, choosingMonth, closeDate]);

  useLayoutEffect(() => {
    const node = popoverRef.current;
    if (!selected || !cellRect || !node) {
      setPopover(undefined);
      return;
    }
    const position = () => {
      const availableHeight = window.innerHeight - (window.matchMedia("(min-width: 1024px)").matches ? 0 : 64);
      if (cellRect.bottom < 80 || cellRect.top > availableHeight || cellRect.right < 0 || cellRect.left > window.innerWidth) {
        closeDate(node.contains(document.activeElement));
        return;
      }
      const { width, height } = node.getBoundingClientRect();
      setPopover(calculateStudyCalendarPopoverPlacement(cellRect, { width: window.innerWidth, height: availableHeight, top: 80 }, { width, height }));
    };
    position();
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(position);
    resize?.observe(node);
    return () => resize?.disconnect();
  }, [cellRect, closeDate, count, selected]);

  const metrics = snapshot?.metrics;
  const fullMonth = active ? formatStudyDate(active + "-01", { month: "long", year: "numeric" }) : "Select month";
  const shortMonth = active ? formatStudyDate(active + "-01", { month: "short", year: "numeric" }) : fullMonth;
  return (
    <section aria-labelledby="study-calendar-heading" className={dashboardCardClass}>
      <div ref={header} className={dashboardCalendarHeaderClass + " relative"}>
        <h2 id="study-calendar-heading" className={dashboardCalendarHeadingClass}>Study Calendar</h2>
        <div className={dashboardCalendarNavClass}>
          <button type="button" className={dashboardCalendarNavButtonClass + " " + calendarButton} aria-label="Previous month" disabled={!active || !earliest || active <= earliest} onClick={() => active && navigate(shiftStudyMonth(active, -1))}><ChevronLeft className={dashboardCalendarNavIconClass} aria-hidden="true" /></button>
          <button ref={pickerTrigger} type="button" className={dashboardCalendarPickerClass + " " + calendarButton + " aria-expanded:bg-secondary-surface aria-expanded:enabled:hover:bg-secondary-surface"} aria-label={fullMonth} disabled={!active} aria-expanded={choosingMonth} aria-haspopup="dialog" onClick={() => setPickerYear(choosingMonth ? undefined : Number(active?.slice(0, 4)))}>
            <span className={dashboardCalendarShortMonthClass} aria-hidden="true">{shortMonth}</span>
            <span className={dashboardCalendarFullMonthClass} aria-hidden="true">{fullMonth}</span>
            <ChevronDown className={dashboardCalendarPickerIconClass} aria-hidden="true" />
          </button>
          <button type="button" className={dashboardCalendarNavButtonClass + " " + calendarButton} aria-label="Next month" disabled={!active || !latest || active >= latest} onClick={() => active && navigate(shiftStudyMonth(active, 1))}><ChevronRight className={dashboardCalendarNavIconClass} aria-hidden="true" /></button>
        </div>
        {pickerYear !== undefined && active && earliest && latest && <div ref={pickerDialog} role="dialog" aria-label="Choose calendar month" className="absolute top-full right-0 z-20 mt-1 w-64 max-w-full rounded-xl border border-border bg-surface p-3 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" className={control} aria-label="Previous picker year" disabled={pickerYear <= Number(earliest.slice(0, 4))} onClick={() => setPickerYear(pickerYear - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></button>
            <span className="text-sm font-medium tabular-nums text-foreground" aria-live="polite">{pickerYear}</span>
            <button type="button" className={control} aria-label="Next picker year" disabled={pickerYear >= Number(latest.slice(0, 4))} onClick={() => setPickerYear(pickerYear + 1)}><ChevronRight className="size-4" aria-hidden="true" /></button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {monthNames.map((name, index) => {
              const candidate = pickerYear + "-" + String(index + 1).padStart(2, "0");
              return <button key={candidate} type="button" disabled={candidate < earliest || candidate > latest} aria-pressed={candidate === active}
                className="min-h-11 min-w-0 rounded-lg text-sm wrap-anywhere text-foreground enabled:hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover aria-pressed:bg-secondary-surface aria-pressed:enabled:hover:bg-secondary-surface aria-pressed:font-semibold disabled:opacity-40"
                onClick={() => { navigate(candidate); setPickerYear(undefined); pickerTrigger.current?.focus(); }}>{name}</button>;
            })}
          </div>
        </div>}
      </div>
      <dl className={dashboardCalendarMetricsClass} aria-label="All-time study activity">
        {dashboardCalendarMetrics.map(([metric, label]) => {
          const value = metrics?.[metric];
          return <div key={metric} className={dashboardMetricClass}>
            <dt className={dashboardCalendarMetricLabelClass}>{label}</dt>
            <dd className={dashboardCalendarMetricValueClass}>
              {value?.toLocaleString("en-US") ?? "—"}
              {value !== undefined && <span className={dashboardMetricUnitClass}>{value === 1 ? "day" : "days"}</span>}
            </dd>
          </div>;
        })}
      </dl>
      <p className={dashboardCalendarContextClass}>All time</p>
      <div ref={plotRegion} className={dashboardCalendarSectionClass} aria-busy={loading}>
        <div className="relative grid min-w-0">
          <div aria-hidden={!windowReady || undefined} className={dashboardCalendarPlotClass + " col-start-1 row-start-1" + (windowReady ? "" : " invisible absolute inset-x-0 top-0")}>
            <div ref={plotMeasure} className="pointer-events-none col-start-2 row-start-1 h-0 min-w-0 self-start" aria-hidden="true" />
            {windowData && geometry && !chartFailed && <CalendarPlot key={chartAttempt} data={windowData} geometry={geometry} days={days} selected={selected}
              keyboardFocus={keyboardFocus} onCellChange={updateCell} onSelect={(day) => {
                if (windowReady) setDate((previous) => previous === day ? "" : day);
              }} onInitialReady={onInitialReady} onError={handleChartError} />}
          </div>
          {loading && <><span role="status" className="sr-only">Loading study calendar</span><StudyCalendarPlotSkeleton range={requestedRange} className="col-start-1 row-start-1" /></>}
          {!loading && (request.status === "error" || chartFailed) && <div className="col-start-1 row-start-1 flex min-h-44 flex-col items-start justify-center gap-3 text-sm text-muted">
            <p role="alert">{chartFailed ? "The study heatmap couldn’t display." : snapshot ? "This calendar month couldn’t load." : "Study activity couldn’t load."}</p>
            <Button variant="outline" className={dashboardActionSizeClass} onClick={() => {
              if (chartFailed) { setChartAttempt((value) => value + 1); setChartFailed(false); }
              else loadMonth(request.month);
            }}>Try calendar again</Button>
          </div>}
        </div>
        {windowReady && metrics?.studyDays === 0 && <p className="mt-3 text-[13px] text-muted">Complete a study session to see it here.</p>}
        <div className={dashboardCalendarFooterClass}>
          <div className={dashboardCalendarInspectSizeClass + " group"}>
            <div className={dashboardCalendarInspectVisualClass + " pointer-events-none flex items-center justify-between gap-1 border border-border bg-surface px-2 text-xs leading-tight wrap-anywhere text-foreground group-has-[:focus-visible]:ring-2 group-has-[:focus-visible]:ring-primary-hover group-has-[:disabled]:opacity-50 md:hidden"} aria-hidden="true">
              {selected ? formatStudyDate(selected.date, { month: "short", day: "numeric", year: "numeric" }) : "Inspect a date"}
              <ChevronDown className={dashboardCalendarPickerIconClass} aria-hidden="true" />
            </div>
            <select ref={inspect} aria-label="Inspect a study date" aria-describedby={selected && popover ? "study-calendar-date" : undefined}
              className="col-start-1 row-start-1 min-h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-foreground opacity-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover md:min-h-12 md:opacity-100 md:disabled:opacity-50"
              disabled={!windowReady} value={selected?.date ?? ""} onFocus={() => setKeyboardFocus(true)} onBlur={() => setKeyboardFocus(false)} onChange={(event) => setDate(event.target.value)}>
              <option value="">Inspect a date</option>
              {windowReady && days.map(({ date }) => <option key={date} value={date}>{formatStudyDate(date)}</option>)}
            </select>
          </div>
          <div className={dashboardCalendarLegendClass} role="img" aria-label="Study intensity from less to more: 0, 1, 2, 3 to 4, and 5 or more sessions">
            Less {intensityClasses.map((color) => <span key={color} aria-hidden="true" className={dashboardCalendarLegendSquareClass + " border border-border " + color} />)} More
          </div>
        </div>
      </div>
      {selected && typeof document !== "undefined" && createPortal(
        <aside ref={popoverRef} id="study-calendar-date" className="learner-theme fixed z-[100] w-[min(15rem,calc(100vw-1rem))] rounded-xl border border-border bg-surface p-4 shadow-sm"
          style={{ left: popover?.left ?? -10000, top: popover?.top ?? -10000, width: popover?.width }} aria-hidden={!popover || undefined} aria-label="Study date details">
          <span aria-hidden="true" className={"absolute size-2 rotate-45 bg-surface " + (popover?.placement === "below" ? "-top-[5px] border-l border-t border-border" : "-bottom-[5px] border-r border-b border-border")} style={{ left: (popover?.pointerLeft ?? 116) - 4 }} />
          <button type="button" aria-label="Close study date" className={control + " absolute top-0 right-0"} tabIndex={popover ? 0 : -1} onClick={() => closeDate(true)}><X className="size-4" aria-hidden="true" /></button>
          <div role="status">
            <p className="pr-11 text-xs font-medium text-muted">{formatStudyDate(selected.date)}</p>
            <p className="mt-2 text-2xl font-medium tabular-nums text-foreground">{count.toLocaleString("en-US")}</p>
            <p className="text-xs text-muted">Completed study {count === 1 ? "session" : "sessions"}</p>
          </div>
        </aside>, document.body)}
    </section>
  );
}
