"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart } from "echarts/charts";
import { GraphicComponent, GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";

echarts.use([BarChart, LineChart, PieChart, GridComponent, LegendComponent, TooltipComponent, GraphicComponent, CanvasRenderer]);

function applyOption(chart: echarts.EChartsType, next: EChartsOption) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  chart.setOption({ ...next, animation: !reducedMotion, animationDuration: reducedMotion ? 0 : 180 }, { notMerge: true });
}

export function LearnerEChart({ option, label, className = "h-56", style }: { option: EChartsOption; label: string; className?: string; style?: React.CSSProperties }) {
  const element = useRef<HTMLDivElement>(null);
  const instance = useRef<echarts.EChartsType | null>(null);
  const currentOption = useRef(option);
  const appliedOption = useRef<EChartsOption | null>(null);
  currentOption.current = option;

  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const resize = () => {
      if (node.clientWidth <= 0 || node.clientHeight <= 0) return;
      let chart = instance.current;
      if (!chart) {
        chart = echarts.init(node, undefined, { renderer: "canvas" });
        instance.current = chart;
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
