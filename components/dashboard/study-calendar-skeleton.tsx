"use client";

import { useRef } from "react";
import { SkeletonBlock } from "@/components/ui/skeleton";
import { fitStudyCalendar, studyCalendarCellRect, studyCalendarGrid, STUDY_CALENDAR_WEEKDAYS, type StudyCalendarData } from "@/lib/progress/study-calendar";
import { dashboardCalendarMonthClass, dashboardCalendarMonthOffset, dashboardCalendarPlotClass } from "./dashboard-layout";
import { useDashboardWidth } from "./use-dashboard-width";

type CalendarRange = Pick<StudyCalendarData, "start" | "end" | "month">;
export function StudyCalendarPlotSkeleton({ range, className = "" }: { range?: CalendarRange; className?: string } = {}) {
  const plot = useRef<HTMLDivElement>(null);
  const width = useDashboardWidth(plot);
  const geometry = range && width > 0 ? fitStudyCalendar(range, width) : undefined;
  const days = geometry ? studyCalendarGrid(geometry.start, geometry.end).days : [];
  return (
    <div aria-hidden="true" className={dashboardCalendarPlotClass + " " + className}>
      <div ref={plot} className="@container/plot col-start-2 min-w-0">
        <div className="relative w-full">
          <div className="absolute inset-y-0 right-full grid w-9 grid-rows-7 items-center gap-y-[3px]">
            {STUDY_CALENDAR_WEEKDAYS.map((weekday) => <SkeletonBlock key={weekday} className="h-2 w-5 rounded-sm" />)}
          </div>
          {geometry ? (
            <div className="relative max-w-full overflow-hidden" style={{ width: geometry.width, height: geometry.height }}>
              {days.map((day) => <div key={day.date} className="absolute" style={studyCalendarCellRect(day, geometry)}><SkeletonBlock className="size-full rounded-[3px]" /></div>)}
            </div>
          ) : (
            <div className="grid gap-y-[3px] [--placeholder-weeks:13] @min-[290px]/plot:[--placeholder-weeks:17] @min-[375px]/plot:[--placeholder-weeks:22] @min-[440px]/plot:[--placeholder-weeks:26]">
              {STUDY_CALENDAR_WEEKDAYS.map((weekday) => (
                <div key={weekday} className="grid auto-rows-[0px] grid-cols-[repeat(var(--placeholder-weeks),minmax(0,1fr))] grid-rows-[auto] gap-x-[3px] overflow-hidden">
                  {Array.from({ length: 26 }, (_, column) => <SkeletonBlock key={column} className="aspect-square w-full rounded-[3px]" />)}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className={dashboardCalendarMonthClass}>
          {geometry ? days.filter(({ date }) => date.endsWith("-01")).map(({ date, week }) => <div key={date} className="absolute" style={{ left: dashboardCalendarMonthOffset(week * geometry.pitch, geometry.width) }}><SkeletonBlock className="h-2 w-5 rounded-sm" /></div>) : (
            <div className="grid w-full grid-cols-3 @min-[375px]/plot:grid-cols-5 @min-[440px]/plot:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((label) => <SkeletonBlock key={label} className={"h-2 w-5 rounded-sm " + (label === 5 ? "hidden @min-[440px]/plot:block" : label > 2 ? "hidden @min-[375px]/plot:block" : "")} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
