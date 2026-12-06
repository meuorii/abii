"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, CustomChart, HeatmapChart, LineChart, PieChart } from "echarts/charts";
import { CalendarComponent, GraphicComponent, GridComponent, LegendComponent, TooltipComponent, VisualMapComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";

echarts.use([BarChart, CustomChart, HeatmapChart, LineChart, PieChart, CalendarComponent, GridComponent, LegendComponent, TooltipComponent, GraphicComponent, VisualMapComponent, CanvasRenderer]);

function applyOption(chart: echarts.EChartsType, next: EChartsOption, animate = true) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  chart.dispatchAction({ type: "hideTip" });
  const fontFamily = getComputedStyle(chart.getDom()).fontFamily;
  chart.setOption({ ...next, textStyle: { fontFamily, ...next.textStyle }, animation: animate && !reducedMotion, animationDuration: animate && !reducedMotion ? 180 : 0 }, { notMerge: true });
}

export function LearnerEChart({ option, label, className = "h-56", style, onDataClick, calendarCell, animateInitial = true, animateUpdates = true, onInitialReady, onError }: {
  option: EChartsOption; label: string; className?: string; style?: React.CSSProperties;
  onDataClick?: (dataIndex: number, value?: unknown) => void;
  calendarCell?: {
    rect?: { left: number; top: number; width: number; height: number };
    plotWidth: number; plotHeight: number;
    onChange: (rect: DOMRect | null) => void;
  };
  animateInitial?: boolean; animateUpdates?: boolean; onInitialReady?: () => void; onError?: () => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const instance = useRef<echarts.EChartsType | null>(null);
  const currentOption = useRef(option);
  const appliedOption = useRef<EChartsOption | null>(null);
  currentOption.current = option;
  const click = useRef(onDataClick);
  const calendar = useRef(calendarCell);
  const reportCell = useRef<() => void>(() => {});
  const scheduleReady = useRef<() => void>(() => {});
  const ready = useRef(onInitialReady);
  const reportError = useRef(onError);
  const initialReady = useRef(false);
  ready.current = onInitialReady;
  reportError.current = onError;
  useEffect(() => { click.current = onDataClick; }, [onDataClick]);
  calendar.current = calendarCell;

  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const handleClick = ({ dataIndex, value }: { dataIndex?: number; value?: unknown }) => {
      if (typeof dataIndex === "number") click.current?.(dataIndex, value);
    };
    let geometryFrame = 0;
    let initialFrame = 0;
    let chartFailed = false;
    scheduleReady.current = () => {
      if (!ready.current || initialReady.current || initialFrame) return;
      initialFrame = requestAnimationFrame(() => {
        initialFrame = 0;
        if (appliedOption.current !== currentOption.current) return;
        initialReady.current = true;
        ready.current?.();
      });
    };
    const handleFinished = () => reportCell.current();
    reportCell.current = () => {
      const chart = instance.current;
      const selected = calendar.current;
      if (!chart || !node.isConnected || !selected) return;
      const cell = selected.rect;
      if (!cell) { selected.onChange(null); return; }
      const bounds = node.getBoundingClientRect();
      const scaleX = bounds.width / selected.plotWidth;
      const scaleY = bounds.height / selected.plotHeight;
      selected.onChange(new DOMRect(bounds.left + cell.left * scaleX, bounds.top + cell.top * scaleY, cell.width * scaleX, cell.height * scaleY));
      let ancestor: HTMLElement | null = node;
      while (ancestor) {
        if (ancestor.getAnimations().some((animation) => animation.playState === "running")) {
          if (!geometryFrame) geometryFrame = requestAnimationFrame(() => { geometryFrame = 0; reportCell.current(); });
          break;
        }
        ancestor = ancestor.parentElement;
      }
    };
    const resize = () => {
      if (chartFailed || node.clientWidth <= 0 || node.clientHeight <= 0) return;
      let chart = instance.current;
      if (!chart) {
        try {
          chart = echarts.init(node, undefined, { renderer: "canvas" });
          instance.current = chart;
          chart.on("click", "series", handleClick);
          chart.on("finished", handleFinished);
          applyOption(chart, currentOption.current, animateInitial);
          appliedOption.current = currentOption.current;
          reportCell.current();
          scheduleReady.current();
        } catch (error) {
          chartFailed = true;
          console.error("Study calendar chart could not be prepared.", error);
          reportError.current?.();
          instance.current?.dispose();
          instance.current = null;
          if (!initialReady.current) {
            initialReady.current = true;
            ready.current?.();
          }
        }
      } else {
        chart.resize();
        reportCell.current();
        scheduleReady.current();
      }
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    observer?.observe(node);
    if (!observer) window.addEventListener("resize", resize);
    let scrollFrame = 0;
    const updateOnScroll = () => {
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; reportCell.current(); });
    };
    const tracksCalendar = Boolean(calendar.current);
    if (tracksCalendar) {
      window.addEventListener("scroll", updateOnScroll, true);
      window.addEventListener("resize", updateOnScroll);
    }
    resize();
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener("resize", resize);
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      if (geometryFrame) cancelAnimationFrame(geometryFrame);
      if (initialFrame) cancelAnimationFrame(initialFrame);
      scheduleReady.current = () => {};
      initialReady.current = false;
      if (tracksCalendar) {
        window.removeEventListener("scroll", updateOnScroll, true);
        window.removeEventListener("resize", updateOnScroll);
      }
      instance.current?.off("click", handleClick);
      instance.current?.off("finished", handleFinished);
      instance.current?.dispose();
      instance.current = null;
      appliedOption.current = null;
    };
  }, [animateInitial]);

  useEffect(() => {
    const chart = instance.current;
    if (chart && appliedOption.current !== option) {
      try {
        applyOption(chart, option, animateUpdates);
        appliedOption.current = option;
        reportCell.current();
        scheduleReady.current();
      } catch (error) {
        if (!reportError.current) throw error;
        console.error("Study calendar chart could not be updated.", error);
        reportError.current();
      }
    }
  }, [option, animateUpdates]);
  useEffect(() => { reportCell.current(); }, [calendarCell]);
  return <div ref={element} role="img" aria-label={label} className={`w-full min-w-0 ${className}`} style={style} />;
}
