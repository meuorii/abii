import { Types } from "mongoose";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { getCurrentUser } from "@/lib/auth/session";
import { privateJson, trustedAdminOrigin } from "@/lib/auth/admin-http";
import { withRequiredTransaction } from "@/lib/mongodb-transaction";
import { hintBalance, hintDecision, hintPeriod, publicSupport, type HintAttempt } from "@/lib/quiz/hint-policy";
import { QuizSession } from "@/models/QuizSession";
import { User } from "@/models/User";

export const runtime = "nodejs";
type Context = { params: Promise<{ sessionId: string }> };

async function handle(request: Request, context: Context) {
  const reveal = request.method === "POST";
  // The origin check protects the cookie. A token request from the mobile app has no origin and never uses the cookie.
  const mobile = request.headers.get("authorization")?.startsWith("Bearer ") && !request.headers.has("origin");
  if (reveal && !mobile && !trustedAdminOrigin(request)) return privateJson({ error: "Reload Abii and try again." }, 403);
  const user = await getCurrentUser();
  if (!user) return privateJson({ error: "Sign in to continue." }, 401);
  const { sessionId } = await context.params;
  const userId = user._id;
  const missing = () => privateJson({ error: "This quiz is unavailable." }, 404);
  if (!/^[a-f\d]{24}$/i.test(sessionId)) return missing();
  const scope = { _id: new Types.ObjectId(sessionId), userId, status: "active" };
  try {
    if (!reveal) {
      const now = new Date();
      const [quiz] = await QuizSession.aggregate<{ index: number; question?: HintAttempt }>([
        { $match: { ...scope, expiresAt: { $gt: now } } },
        { $project: {
          questions: 1,
          index: { $indexOfArray: [{ $map: { input: "$questions", as: "q", in: { $ifNull: ["$$q.answered", false] } } }, false] },
        } },
        { $project: { index: 1, question: { $arrayElemAt: ["$questions", "$index"] } } },
      ]);
      if (!quiz) return missing();
      const owner = await User.findById(userId).select("hintPeriod settings.studyTimezone").lean();
      if (!owner) return missing();
      const hint = quiz.index >= 0 && quiz.question?.hintRevealed ? publicSupport(quiz.question, true).hint : null;
      return privateJson({ index: quiz.index, hint, balance: hintBalance(hintPeriod(owner.hintPeriod, owner.settings?.studyTimezone, now), now) });
    }
    if (!await checkAuthRateLimit("quiz-hint", String(userId), 60, 60000)) {
      return privateJson({ error: "Wait a minute before retrying this hint." }, 429);
    }
    const body = await request.json().catch(() => null);
    const index = body?.questionIndex;
    if (!Number.isSafeInteger(index) || index < 0 || index > 2147483647 || Object.keys(body).length !== 1) {
      return privateJson({ error: "Invalid question." }, 400);
    }
    return await withRequiredTransaction(async session => {
      const now = new Date();
      const active = { ...scope, expiresAt: { $gt: now } };
      const [quiz] = await QuizSession.aggregate<{ question?: HintAttempt; first: number }>([
        { $match: active },
        { $project: {
          question: { $arrayElemAt: ["$questions", index] },
          first: { $indexOfArray: [{ $map: { input: "$questions", as: "q", in: { $ifNull: ["$$q.answered", false] } } }, false] },
        } },
      ]).session(session);
      if (!quiz?.question) return missing();
      const owner = await User.findById(userId).select("hintPeriod settings.studyTimezone").session(session).lean();
      if (!owner) return missing();
      const period = hintPeriod(owner.hintPeriod, owner.settings?.studyTimezone, now);
      const decision = hintDecision(quiz.question, index === quiz.first, period);
      if ("error" in decision) return privateJson({ error: decision.error, balance: hintBalance(period, now) }, decision.status);
      if (decision.charge) {
        // Grading writes this same session. Concurrent reveals also contend on the same owner.
        const prefix = "questions." + index;
        const marked = await QuizSession.updateOne({
          ...active, [prefix + ".answered"]: { $ne: true }, [prefix + ".hintRevealed"]: { $ne: true },
        }, { $set: { [prefix + ".hintRevealed"]: true } }, { session, timestamps: false });
        if (!marked.modifiedCount) throw new Error("Attempt changed");
        period.used++;
        const charged = await User.updateOne({ _id: userId }, { $set: { hintPeriod: period } },
          { session, timestamps: false, runValidators: true });
        if (!charged.modifiedCount) throw new Error("Allowance changed");
      }
      return privateJson({ balance: hintBalance(period, now), hint: decision.hint });
    }, { timeoutMS: 8000 });
  } catch {
    return privateJson({ error: "Hints are temporarily unavailable. Try again or continue answering." }, 503);
  }
}

export { handle as GET, handle as POST };
