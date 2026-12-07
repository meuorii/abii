import type { PublicQuestion, QuestionResult } from "./types";
import { truthJudgment } from "./true-false-presentation";

export type QuizAnswerFeedbackContent = {
  answer: string | string[];
  responseText?: string;
  answerLabel?: string;
};

function submittedAnswer(result: QuestionResult): string | undefined {
  const answer = result.userAnswers?.length ? result.userAnswers : result.userAnswer;
  if (Array.isArray(answer)) return answer.map((item, index) => `${index + 1}. ${item}`).join(", ");
  return answer;
}

function listFromOption(option: string): string[] | undefined {
  if (!/[\r\n]/.test(option)) return undefined;
  const items = option.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  return items.length > 1 ? items : undefined;
}

export function getQuizAnswerFeedbackContent(question: PublicQuestion, result: QuestionResult, submittedTruth?: boolean | null): QuizAnswerFeedbackContent {
  const submitted = !result.correct ? submittedAnswer(result) : undefined;
  const submittedText = submitted ? `Your answer: ${submitted}` : undefined;
  if (question.type === "true-false") {
    const judgment = truthJudgment(result, submittedTruth);
    return {
      answer: result.correctAnswer,
      answerLabel: "Actual flashcard answer",
      responseText: judgment.expected === null
        ? submittedText ?? result.explanation
        : `Your judgment: ${judgment.submitted ? "True" : "False"}. Correct judgment: ${judgment.expected ? "True" : "False"}.`,
    };
  }

  if (question.type === "multiple-choice" || question.type === "enumeration-multiple-choice") {
    const correctOption = question.options?.[result.correctIndex ?? -1];
    if (correctOption !== undefined) {
      return {
        answer: question.type === "enumeration-multiple-choice" ? listFromOption(correctOption) ?? correctOption : correctOption,
        responseText: submittedText,
      };
    }
  }

  if (question.type === "enumeration-identification" && result.correctItems?.length) {
    return { answer: result.correctItems, responseText: submittedText };
  }

  // Keep the saved representation intact when structured items are unavailable.
  // In particular, commas in an ordinary answer are not evidence of a list.
  return { answer: result.correctAnswer, responseText: submittedText };
}
