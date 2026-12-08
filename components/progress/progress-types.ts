import type { ActivityPoint } from "@/components/charts/learning-activity-options";

type Mastery = { totalCards: number; mastered: number | null; usable: number; progress: number | null; completedRequirements: number | null; totalRequirements: number | null };
export type SubjectRow = Mastery & { id: string; name: string; reviewed: number; accuracy: number | null };
export type TopicRow = Mastery & { id: string; subjectId: string; subject: string; name: string };
export type ChallengingCard = { id: string; question: string; subject: string; wrong: number; total: number; wrongRate: number; subjectId: string };
export type RecentSession = { id: string; subject: string; type: string; date: string; correct: number; answered: number; accuracy: number | null };

export type ProgressPayload = {
  summary: {
    totalReviews: number | null;
    accuracy: number | null;
    sessions: number | null;
    masteredCards: number | null;
    totalCards: number | null;
    masteryProgress: number | null;
    completedRequirements: number | null;
    totalRequirements: number | null;
  };
  activity: ActivityPoint[] | null;
  subjects: SubjectRow[] | null;
  topics: TopicRow[] | null;
  challengingCards: ChallengingCard[] | null;
  lowerAccuracySubjects: SubjectRow[] | null;
  recentSessions: RecentSession[] | null;
};
