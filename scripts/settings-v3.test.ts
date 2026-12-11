import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { compile } from "tailwindcss";
import { DEFAULT_NOTIFICATION_PREFERENCES, NOTIFICATION_TYPES } from "../lib/notifications/contracts";
import { notificationSettingsPatch } from "../components/notifications/notification-settings-state";
import { notificationSettingGroups, settingsLayout } from "../components/settings/settings-layout";
import { landingPages, sameStudyDraft, searchTimezones, studyDraft, studyTimezones, validSubjectTarget } from "../components/settings/study-preferences-state";

test("study drafts preserve valid aliases, meaningful changes and exact landing destinations", () => {
  assert.deepEqual(landingPages.map(([route]) => route), ["/dashboard", "/subjects", "/review", "/progress"]);
  assert.equal(studyDraft({ defaultLandingPage: "/favorites" }).defaultLandingPage, "/dashboard");
  const saved = studyDraft({ targetSubjects: 9, studyTimezone: "US/Pacific", subjectLayout: "list" });
  assert.equal(saved.studyTimezone, "US/Pacific");
  assert.ok(sameStudyDraft({ ...saved, targetSubjects: "09" }, saved));
  assert.ok(!sameStudyDraft({ ...saved, targetSubjects: "10" }, saved));
  for (const value of ["1", "50", "100"]) assert.ok(validSubjectTarget(value));
  for (const value of ["", "0", "101", "1.5", "2.0", "3e1", "abc", "-1"]) assert.ok(!validSubjectTarget(value));
  const zones = studyTimezones(saved.studyTimezone);
  assert.ok(zones.includes("UTC"));
  assert.ok(zones.includes("US/Pacific"));
  assert.ok(searchTimezones(zones, "manila").includes("Asia/Manila"));
  assert.ok(searchTimezones(zones, "Asia/Calcutta").includes("Asia/Calcutta"));
  assert.deepEqual(searchTimezones(zones, "bad zone"), []);
});

test("notification patches preserve all ten types, mandatory security, and a retained time", () => {
  assert.deepEqual([...notificationSettingGroups.flatMap((group) => Array.from(group.types))].sort(), [...NOTIFICATION_TYPES].sort());
  const saved = { ...DEFAULT_NOTIFICATION_PREFERENCES, daily_study_reminder: true, dailyStudyTime: "07:30" };
  assert.deepEqual(notificationSettingsPatch(saved, { ...saved, account_security: false }), {});
  assert.deepEqual(notificationSettingsPatch(saved, { ...saved, daily_study_reminder: false, dailyStudyTime: null }), {
    notifications: { daily_study_reminder: false },
  });
  assert.deepEqual(notificationSettingsPatch(saved, { ...saved, dailyStudyTime: "09:10" }), { dailyStudyTime: "09:10" });
  assert.deepEqual(notificationSettingsPatch(saved, { ...saved, dailyStudyTime: "25:00" }), {});
});

test("settings uses five surfaces and keeps destructive requests inside explicit confirmation", async () => {
  const [page, dialogs, notifications, skeleton, audio, quiz] = await Promise.all([
    readFile("components/settings/settings-client.tsx", "utf8"),
    readFile("components/settings/settings-data-modals.tsx", "utf8"),
    readFile("components/notifications/notification-preferences.tsx", "utf8"),
    readFile("components/ui/main-page-skeletons.tsx", "utf8"),
    readFile("components/settings/sound-studio.tsx", "utf8"),
    readFile("components/review/quiz-session.tsx", "utf8"),
  ]);
  const titles = Array.from(page.matchAll(/<SectionCard[^>]*title="([^"]+)"/g), (match) => match[1]);
  assert.deepEqual(titles, ["Study Preferences", "Sound & Feedback", "Notification Preferences", "Data & Privacy", "Danger Zone"]);
  assert.match(page, /subjectLayout: initialUser\.settings\?\.subjectLayout/);
  assert.match(page, /request\("\/api\/settings", "PATCH"/);
  assert.match(page, /refresh\(\(\) => router\.refresh\(\)\)/);
  assert.match(page, /key !== "export" && \(!confirmOpen \|\| confirmOperation !== key\)/);
  assert.match(page, /fetch\("\/api\/data\/export"\)/);
  assert.match(page, /"\/api\/data\/history" : "\/api\/data\/materials", "DELETE"/);
  assert.match(dialogs, /What will be removed[\s\S]*?What will remain[\s\S]*?This action cannot be undone\./);
  assert.match(dialogs, /aria-describedby=\{error \? errorId : undefined\}/);
  assert.match(dialogs, /error && <p id=\{errorId\}/);
  assert.match(notifications, /type === "daily_study_reminder" && draft\.daily_study_reminder/);
  assert.match(notifications, /dirty \|\| savingRef\.current \|\| missingDailyTime/);
  assert.match(skeleton, /<SoundStudioSkeleton[\s\S]*?<NotificationSettingsSkeleton[\s\S]*?<SettingsManagementSkeleton/);
  assert.match(audio, /stopAbiiSound\(owner\)/);
  assert.match(quiz, /shouldPlayCompletionSound[\s\S]*?playAbiiSound\("complete"\)/);
});

test("Settings sends action feedback through the root toast provider, with local recovery intact", async () => {
  const [page, sound, notifications, root] = await Promise.all([
    readFile("components/settings/settings-client.tsx", "utf8"),
    readFile("components/settings/sound-studio.tsx", "utf8"),
    readFile("components/notifications/notification-preferences.tsx", "utf8"),
    readFile("app/layout.tsx", "utf8"),
  ]);
  for (const source of [page, sound, notifications]) {
    assert.match(source, /const \{ toast \} = useToast\(\)/);
    assert.doesNotMatch(source, /InlineNotice|setNotice/);
  }
  assert.match(root, /<ToastProvider>\{children\}<\/ToastProvider>/);
  assert.match(page, /await request\("\/api\/settings", "PATCH"[\s\S]*?kind: "success"[\s\S]*?router\.refresh\(\)/);
  assert.match(page, /link\.click\(\)[\s\S]*?title: "Study data export prepared"/);
  assert.match(page, /await request\(key === "history"[\s\S]*?kind: "success"[\s\S]*?router\.replace\(destination\)/);
  assert.match(page, /if \(key === "history" \|\| key === "materials"\) setConfirmationError\(message\)/);
  assert.match(notifications, /await saveNotificationPreferences\(patch\)[\s\S]*?title: "Notification preferences saved"/);
  assert.match(notifications, /!draft \? <div[^>]*role="alert"[\s\S]*?Try again/);
  assert.match(sound, /choices\[kind\] === variant\) return/);
  assert.match(sound, /next\.persisted[\s\S]*?kind: "success"[\s\S]*?kind: "warning"/);
  assert.match(sound, /state === "unavailable"[\s\S]*?kind: "info"[\s\S]*?state === "failed"[\s\S]*?kind: "error"/);
  assert.doesNotMatch(sound.match(/<input id="quizSoundVolume"[^]*?\/>/)?.[0] ?? "", /toast|reportSaved/);
});

test("settings columns depend on actual card and modal width", async () => {
  const css = await compile("@tailwind utilities;");
  const output = css.build([settingsLayout.trio, settingsLayout.notificationGroups, settingsLayout.managementRow, settingsLayout.modalGrid].join(" ").split(" "));
  assert.match(output, /@container settings-card \(width >= 590px\)[\s\S]*?repeat\(3,/);
  assert.match(output, /@container settings-card \(width >= 620px\)[\s\S]*?repeat\(2,/);
  assert.match(output, /@container settings-card \(width >= 520px\)[\s\S]*?flex-direction: row/);
  assert.match(output, /@container settings-modal \(width >= 470px\)[\s\S]*?repeat\(2,/);
});
