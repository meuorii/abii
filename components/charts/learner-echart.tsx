"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, HeatmapChart, LineChart, PieChart } from "echarts/charts";
import { CalendarComponent, GraphicComponent, GridComponent, LegendComponent, TooltipComponent, VisualMapComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";

echarts.use([BarChart, HeatmapChart, LineChart, PieChart, CalendarComponent, GridComponent, LegendComponent, TooltipComponent, GraphicComponent, VisualMapComponent, CanvasRenderer]);

function applyOption(chart: echarts.EChartsType, next: EChartsOption) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  chart.dispatchAction({ type: "hideTip" });
  const fontFamily = getComputedStyle(chart.getDom()).fontFamily;
  chart.setOption({ ...next, textStyle: { fontFamily, ...next.textStyle }, animation: !reducedMotion, animationDuration: reducedMotion ? 0 : 180 }, { notMerge: true });
}

export function LearnerEChart({ option, label, className = "h-56", style, onDataClick }: { option: EChartsOption; label: string; className?: string; style?: React.CSSProperties; onDataClick?: (dataIndex: number) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const instance = useRef<echarts.EChartsType | null>(null);
  const currentOption = useRef(option);
  const appliedOption = useRef<EChartsOption | null>(null);
  currentOption.current = option;
  const click = useRef(onDataClick);
  useEffect(() => { click.current = onDataClick; }, [onDataClick]);

  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const handleClick = ({ dataIndex }: { dataIndex?: number }) => {
      if (typeof dataIndex === "number") click.current?.(dataIndex);
    };
    const resize = () => {
      if (node.clientWidth <= 0 || node.clientHeight <= 0) return;
      let chart = instance.current;
      if (!chart) {
        chart = echarts.init(node, undefined, { renderer: "canvas" });
        instance.current = chart;
        chart.on("click", "series", handleClick);
        applyOption(chart, currentOption.current);
        appliedOption.current = currentOption.current;
      } else {
        chart.resize();
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    return () => {
      observer.disconnect();
      instance.current?.off("click", handleClick);
      instance.current?.dispose();
      instance.current = null;
      appliedOption.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = instance.current;
    if (chart && appliedOption.current !== option) {
      applyOption(chart, option);
      appliedOption.current = option;
    }
  }, [option]);
  return <div ref={element} role="img" aria-label={label} className={`w-full min-w-0 ${className}`} style={style} />;
}
