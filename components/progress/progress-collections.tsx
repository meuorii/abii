"use client";

import Link from "next/link";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { BookOpen, ChevronRight } from "lucide-react";
import { LibrarySelect } from "@/components/review/library-select";
import { MasteryProgressBar } from "@/components/progress/mastery-progress-bar";
import { buttonClassNames } from "@/components/ui/button";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { filterProgressTopics, progressEditorial as editorial, progressFocus, progressLayout as layout, progressPageSize } from "./progress-layout";
import type { ProgressPayload, RecentSession, SubjectRow, TopicRow } from "./progress-types";

function ProgressTabs({ label, heading, tabs, children }: { label: string; heading: ReactNode; tabs: readonly [string, string]; children: readonly [ReactNode, ReactNode] }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const tabId = (index: number) => id + "-tab-" + index;
  const panelId = (index: number) => id + "-panel-" + index;

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
      : event.key === "ArrowRight" ? (index + 1) % tabs.length
      : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    document.getElementById(tabId(next))?.focus();
  }

  return <>
    <div className={editorial.header}>
      {heading}
      <div role="tablist" aria-label={label} className={editorial.tabs}>
        {tabs.map((tab, index) => <button key={tab} id={tabId(index)} role="tab" type="button" aria-selected={active === index}
          aria-controls={panelId(index)} tabIndex={active === index ? 0 : -1}
          onClick={() => setActive(index)} onKeyDown={(event) => navigate(event, index)}
          className={editorial.tab + " " + progressFocus + (active === index ? " bg-secondary-surface text-foreground" : " text-muted hover:bg-surface-hover active:bg-secondary-surface")}>{tab}</button>)}
      </div>
    </div>
    {tabs.map((tab, index) => <div key={tab} id={panelId(index)} role="tabpanel" aria-labelledby={tabId(index)}
      tabIndex={0} hidden={active !== index}
      className={"min-w-0 rounded-xl motion-safe:transition-opacity motion-safe:duration-150 motion-safe:starting:opacity-0 " + progressFocus}>{children[index]}</div>)}
  </>;
}

function percentageText(value: number | null) {
  return value === null ? "—" : value + "%";
}

function RowMetric({ label, value }: { label: string; value: number | string | null }) {
  return <div className={editorial.stat}>
    <dt className={layout.copy}>{label}</dt>
    <dd className={editorial.statValue}>{value ?? "—"}</dd>
  </div>;
}

function RequirementMetric({ row, accuracy }: { row: SubjectRow | TopicRow; accuracy?: number | null }) {
  const hasRequirements = row.completedRequirements !== null && row.totalRequirements !== null && row.totalRequirements > 0;
  const value = hasRequirements ? row.progress : null;
  const note = value !== null ? row.completedRequirements + "/" + row.totalRequirements + " requirements completed"
    : row.totalRequirements === 0 ? "No mastery requirements" : "Mastery unavailable";
  return <div className={editorial.masteryPanel + (accuracy === undefined ? "" : " " + editorial.masteryPair)}>
    <div className={editorial.stat}>
      <p className={layout.copy}>Mastery</p>
      <p className={editorial.masteryValue}>{percentageText(value)}</p>
    </div>
    {accuracy !== undefined && <div className={editorial.stat + " " + editorial.metricDivider}>
      <p className={layout.copy}>Accuracy</p>
      <p className={editorial.masteryValue}>{percentageText(accuracy)}</p>
    </div>}
    {value !== null && <MasteryProgressBar variant="progress-row" progress={value} ariaLabel="Mastery progress" showSummary={false} className="col-span-full" />}
    <p className={"col-span-full " + layout.copy}>{note}</p>
  </div>;
}

const rowLink = " " + editorial.rowLink + " " + progressFocus + " focus-visible:ring-inset";

function RowNavigation({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={editorial.navigation + " " + className}>
    {children}
    <ChevronRight className="size-4 shrink-0 text-primary group-active/editorial-row:text-primary-active" aria-hidden="true" />
  </span>;
}

function SubjectDetails({ subject }: { subject: SubjectRow }) {
  return <Link href={"/subjects/" + subject.id} className={editorial.splitRow + rowLink}>
    <div className={editorial.entry}>
      <h3 className={editorial.entryName}>{subject.name}</h3>
      <p className={editorial.inlineMetadata}>{subject.totalCards} flashcards · {subject.reviewed} reviewed · {subject.mastered ?? "—"} mastered</p>
      <dl className={editorial.desktopStats}>
        <RowMetric label="Flashcards" value={subject.totalCards} />
        <RowMetric label="Reviewed" value={subject.reviewed} />
        <RowMetric label="Mastered" value={subject.mastered} />
        <RowMetric label="Accuracy" value={percentageText(subject.accuracy)} />
      </dl>
    </div>
    <RequirementMetric row={subject} accuracy={subject.accuracy} />
    <RowNavigation className={editorial.splitNavigation}>Open subject</RowNavigation>
  </Link>;
}

function TopicDetails({ topic }: { topic: TopicRow }) {
  return <Link href={"/subjects/" + topic.subjectId + "/topics/" + topic.id} className={editorial.splitRow + rowLink}>
    <div className={editorial.entry}>
      <h3 className={editorial.entryName}>{topic.name}</h3>
      <p className={layout.copy}>{topic.subject}</p>
      <p className={editorial.inlineMetadata}>{topic.totalCards} flashcards · {topic.mastered ?? "—"} mastered</p>
      <dl className={editorial.topicStats}>
        <RowMetric label="Flashcards" value={topic.totalCards} />
        <RowMetric label="Mastered" value={topic.mastered} />
      </dl>
    </div>
    <RequirementMetric row={topic} />
    <RowNavigation className={editorial.splitNavigation}>Open topic</RowNavigation>
  </Link>;
}

function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <div className="grid min-w-0 justify-items-start gap-2 py-5">
    <h3 className={layout.title}>{title}</h3>
    <div className={layout.copy}>{children}</div>
  </div>;
}

export function LearningBreakdown({ subjects, topics, heading }: Pick<ProgressPayload, "subjects" | "topics"> & { heading: ReactNode }) {
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [subjectPage, setSubjectPage] = useState(1);
  const [topicPage, setTopicPage] = useState(1);
  const subjectId = subjects?.some((subject) => subject.id === subjectFilter) ? subjectFilter : "all";
  const filteredTopics = topics && filterProgressTopics(topics, subjectId);

  function changeSubject(value: string) {
    setSubjectFilter(value);
    setTopicPage(1);
  }

  return <ProgressTabs label="Learning breakdown" heading={heading} tabs={["Subjects", "Topics"]}>{[
    subjects === null ? <EmptyState title="Subject progress unavailable">Your subject details could not be displayed.</EmptyState>
      : subjects.length ? <PaginatedCollection items={subjects} pageSize={progressPageSize.subjects} itemLabel="subjects"
        navigationLabel="Subject progress pages" page={subjectPage} onPageChange={setSubjectPage} className={editorial.collection} editorial>
        {(rows) => <ul className={editorial.list}>{rows.map((subject) => <li key={subject.id}><SubjectDetails subject={subject} /></li>)}</ul>}
      </PaginatedCollection>
      : <EmptyState title="No subjects yet"><p>Create a subject and add flashcards to track your learning.</p>
        <Link href="/subjects" className={buttonClassNames({ className: "mt-3" })}>Go to My Subjects</Link>
      </EmptyState>,
    <div key="topic-content" className={editorial.collection}>
      {topics !== null && subjects && subjects.length > 1 && <div className="w-full max-w-sm">
        <LibrarySelect label="Subject" icon={BookOpen} placeholder="All subjects" value={subjectId} onSelect={changeSubject}
          options={[{ id: "all", name: "All subjects", flashcardCount: subjects.reduce((count, subject) => count + subject.totalCards, 0) },
            ...subjects.map((subject) => ({ id: subject.id, name: subject.name, flashcardCount: subject.totalCards }))]} />
      </div>}
      {topics === null || filteredTopics === null ? <EmptyState title="Topic progress unavailable">Your topic details could not be displayed.</EmptyState>
        : filteredTopics.length ? <PaginatedCollection items={filteredTopics} pageSize={progressPageSize.topics} itemLabel="topics"
          navigationLabel="Topic progress pages" page={topicPage} onPageChange={setTopicPage} className={editorial.collection} editorial>
          {(rows) => <ul className={editorial.list}>{rows.map((topic) => <li key={topic.id}><TopicDetails topic={topic} /></li>)}</ul>}
        </PaginatedCollection>
        : subjectId === "all" ? <EmptyState title="No topics yet"><p>Create topics in a subject to see their progress here.</p>
          <Link href="/subjects" className={buttonClassNames({ className: "mt-3" })}>Go to My Subjects</Link>
        </EmptyState>
          : <EmptyState title="No topics for this subject"><p>Choose another subject or show all topics.</p>
            <button type="button" className={buttonClassNames({ variant: "outline", className: "mt-3" })} onClick={() => changeSubject("all")}>Show all subjects</button>
          </EmptyState>}
    </div>,
  ]}</ProgressTabs>;
}

function NeedsMorePractice({ cards, subjects }: { cards: ProgressPayload["challengingCards"]; subjects: ProgressPayload["lowerAccuracySubjects"] }) {
  return <div className={editorial.practice}>
    <section aria-labelledby="challenging-cards-heading" className={editorial.practiceColumn}>
      <div className="grid min-w-0 gap-2">
        <h3 id="challenging-cards-heading" className={editorial.groupHeading}>Challenging Flashcards</h3>
        <p className={layout.copy}>Revisit questions you’ve missed in previous reviews.</p>
      </div>
      {cards?.length ? <ul className={editorial.list}>{cards.map((card) => <li key={card.id}>
        <Link href={"/subjects/" + card.subjectId} className={editorial.practiceRow + rowLink}>
          <div className={editorial.entry}>
            <p className={editorial.question}>{card.question}</p>
            <p className={layout.copy}>{card.subject}</p>
          </div>
          <div className={editorial.practiceMetrics}>
            <p className={layout.copy}><span className={editorial.incorrectCount}>{card.wrong}/{card.total}</span> incorrect answers</p>
            <p className={layout.copy + " font-medium tabular-nums"}>{card.wrongRate}% incorrect</p>
          </div>
          <RowNavigation>Open subject</RowNavigation>
        </Link>
      </li>)}</ul> : <EmptyState title={cards === null ? "Practice insights unavailable" : "No challenging flashcards to show"}>
        {cards === null ? "Your challenging flashcards could not be displayed." : "Questions with at least two attempts and a recorded mistake will appear here."}
      </EmptyState>}
    </section>
    <section aria-labelledby="revisit-heading" className={editorial.revisit}>
      <div className="grid min-w-0 gap-2">
        <h3 id="revisit-heading" className={editorial.groupHeading}>Subjects to Revisit</h3>
        <p className={layout.copy}>Focus on subjects where recorded answer accuracy is lower.</p>
      </div>
      {subjects?.length ? <ul className={editorial.revisitList}>{subjects.map((subject) => <li key={subject.id}>
        <Link href={"/subjects/" + subject.id} className={editorial.revisitRow + rowLink}>
          <span className="flex min-w-0 items-start justify-between gap-2">
            <span className={layout.title}>{subject.name}</span>
            <ChevronRight className="size-4 shrink-0 text-primary group-active/editorial-row:text-primary-active" aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
            <span className={layout.copy}>Recorded accuracy</span>
            <span className={layout.title + " tabular-nums"}>{percentageText(subject.accuracy)}</span>
          </span>
          {subject.accuracy !== null && <MasteryProgressBar variant="progress-row" progress={subject.accuracy} ariaLabel="Recorded answer accuracy" showSummary={false} />}
        </Link>
      </li>)}</ul> : <EmptyState title={subjects === null ? "Subject insights unavailable" : "More answer history needed"}>
        {subjects === null ? "Your subject insights could not be displayed." : "More recorded answers are needed before comparing subject accuracy."}
      </EmptyState>}
      <div className={editorial.footer + " mt-auto"}>
        <Link href="/subjects" className={buttonClassNames({ variant: "outline" })}>View all subjects</Link>
      </div>
    </section>
  </div>;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });

function RecentSessions({ sessions }: { sessions: RecentSession[] | null }) {
  const empty = sessions?.length === 0;
  return <section aria-labelledby="recent-sessions-heading" className={editorial.collection}>
    <div className="grid min-w-0 gap-2">
      <h3 id="recent-sessions-heading" className={editorial.groupHeading}>Recent Study Sessions</h3>
      <p className={layout.copy}>Latest completed quizzes</p>
    </div>
    {sessions?.length ? <ul className={editorial.list}>{sessions.map((session) => <li key={session.id} className={editorial.splitRow}>
      <div className={editorial.entry}>
        <p className={layout.title}>{session.subject}</p>
        <p className={layout.copy}>{session.type} · <time dateTime={session.date}>{dateFormat.format(new Date(session.date))}</time></p>
      </div>
      <div className={editorial.sessionAccuracy}>
        <p className={layout.copy}>Session accuracy</p>
        <p className={editorial.sessionValue}>{percentageText(session.accuracy)}{session.accuracy === null && <span className="sr-only"> unavailable</span>}</p>
        <p className={layout.copy + " tabular-nums"}>{session.correct}/{session.answered} correct</p>
      </div>
    </li>)}</ul> : <EmptyState title={sessions === null ? "Recent sessions unavailable" : "No completed sessions yet"}>
      {sessions === null ? "Your recent history could not be displayed." : "Finish a quiz and your completed session will appear here."}
    </EmptyState>}
    <div className={editorial.footer}>
      <Link className={buttonClassNames({ variant: empty ? "primary" : "outline" })} href="/review">{empty ? "Start a review" : "Review"}</Link>
    </div>
  </section>;
}

export function StudyInsights({ challengingCards, lowerAccuracySubjects, recentSessions, heading }: Pick<ProgressPayload, "challengingCards" | "lowerAccuracySubjects" | "recentSessions"> & { heading: ReactNode }) {
  return <ProgressTabs label="Study insights" heading={heading} tabs={["Needs Practice", "Recent Sessions"]}>{[
    <NeedsMorePractice key="practice" cards={challengingCards} subjects={lowerAccuracySubjects} />,
    <RecentSessions key="sessions" sessions={recentSessions} />,
  ]}</ProgressTabs>;
}
