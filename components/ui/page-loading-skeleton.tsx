import { SkeletonRegion } from "@/components/ui/skeleton";
import { DashboardSkeleton, NotificationsSkeleton, ProfileSkeleton, ProgressSkeleton, SettingsSkeleton, SubjectsSkeleton } from "@/components/ui/main-page-skeletons";
import { QuizCompletionSkeleton, QuizSessionSkeleton, ReviewSetupSkeleton, ReviewSkeleton } from "@/components/review/review-skeletons";
import type { QuizType, ReviewScope } from "@/lib/quiz/types";
import {
  SubjectDetailSkeleton,
  SubjectFolderDetailSkeleton,
  TopicDetailSkeleton,
} from "@/components/ui/study-page-skeletons";

export type PageLoadingVariant =
  | "dashboard"
  | "subjects"
  | "subject-detail"
  | "subject-folder-detail"
  | "topic-detail"
  | "review"
  | "quiz-setup"
  | "quiz"
  | "finish"
  | "progress"
  | "settings"
  | "profile"
  | "notifications";

type LoadingProps = {
  variant: PageLoadingVariant;
  knownQuestionCount?: number;
  queueRows?: number;
  setupScope?: ReviewScope;
  quizRenderer?: QuizType;
  quizItemCount?: number;
  quizOptionCount?: number;
  quizHasHint?: boolean;
  quizHasFeedback?: boolean;
  quizExplanation?: boolean;
  reviewUnavailable?: boolean;
};

function Content({ variant, knownQuestionCount, queueRows, setupScope, quizRenderer, quizItemCount, quizOptionCount, quizHasHint, quizHasFeedback, quizExplanation, reviewUnavailable }: LoadingProps) {
  switch (variant) {
    case "dashboard": return <DashboardSkeleton />;
    case "subjects": return <SubjectsSkeleton />;
    case "subject-detail": return <SubjectDetailSkeleton />;
    case "subject-folder-detail": return <SubjectFolderDetailSkeleton />;
    case "topic-detail": return <TopicDetailSkeleton />;
    case "review": return <ReviewSkeleton queueRows={queueRows} />;
    case "quiz-setup": return <ReviewSetupSkeleton scope={setupScope} unavailable={reviewUnavailable} />;
    case "quiz": return <QuizSessionSkeleton renderer={quizRenderer} itemCount={quizItemCount} optionCount={quizOptionCount} hasHint={quizHasHint} hasFeedback={quizHasFeedback} explanation={quizExplanation} unavailable={reviewUnavailable} />;
    case "finish": return <QuizCompletionSkeleton knownQuestionCount={knownQuestionCount} unavailable={reviewUnavailable} />;
    case "progress": return <ProgressSkeleton />;
    case "settings": return <SettingsSkeleton />;
    case "profile": return <ProfileSkeleton />;
    case "notifications": return <NotificationsSkeleton />;
  }
}

export function PageLoadingSkeleton({ variant, ...props }: LoadingProps) {
  const pageLabels: Record<PageLoadingVariant, string> = {
    dashboard: "Loading dashboard page",
    subjects: "Loading subjects page",
    "subject-detail": "Loading subject detail page",
    "subject-folder-detail": "Loading subject folder page",
    "topic-detail": "Loading topic detail page",
    review: "Loading review page",
    "quiz-setup": "Loading review setup page",
    quiz: "Loading quiz page",
    finish: "Loading quiz completion page",
    progress: "Loading progress page",
    settings: "Loading settings page",
    profile: "Loading profile page",
    notifications: "Loading notifications page",
  };
  if (variant === "subjects" || variant === "subject-detail" || variant === "subject-folder-detail" || variant === "topic-detail") {
    return <Content variant={variant} />;
  }

  return <SkeletonRegion label={pageLabels[variant]} className="min-h-full">
    <div className="min-h-full"><Content variant={variant} {...props} /></div>
  </SkeletonRegion>;
}
