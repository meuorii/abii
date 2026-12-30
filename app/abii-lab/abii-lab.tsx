"use client";

import Link from "next/link";
import { useState } from "react";
import { AbiiMascot } from "@/components/abii/abii-mascot";
import type { AbiiMood } from "@/components/abii/abii-frames";

const EXAMPLES: { mood: AbiiMood; screen: string; action: string }[] = [
  { mood: "correct", screen: "Correct", action: "Jumps with joy" },
  { mood: "wrong", screen: "Wrong", action: "Feels sad for a moment, then cheers up" },
  { mood: "results", screen: "Results", action: "Celebrates with confetti" },
  { mood: "welcome", screen: "Welcome / Splash", action: "Waves hello" },
  { mood: "idle", screen: "Home (review card)", action: "Quiet idle: breathes and blinks" },
];

const HERO_EXAMPLES: typeof EXAMPLES = [
  { mood: "hero-dashboard", screen: "Dashboard", action: "Gives a single wave" },
  { mood: "hero-subjects", screen: "Subjects", action: "Shows off the book" },
  { mood: "hero-review", screen: "Review", action: "Shows off the flashcard" },
  { mood: "hero-review-setup", screen: "Review setup", action: "Two little bounces" },
  { mood: "hero-quiz", screen: "Quiz session", action: "A calm nod" },
  { mood: "hero-complete", screen: "Quiz complete", action: "A small jump and clap" },
  { mood: "hero-progress", screen: "Progress", action: "A proud nod" },
  { mood: "hero-badges", screen: "Badges", action: "Raises both hands" },
  { mood: "hero-settings", screen: "Settings", action: "Tilts its head" },
  { mood: "hero-profile", screen: "Profile", action: "A small wave with a blush" },
  { mood: "hero-notifications", screen: "Notifications", action: "Wiggles its ears" },
];

const MODAL_EXAMPLES: typeof EXAMPLES = [
  { mood: "modal-create", screen: "Create", action: "Opens its paws, then claps once" },
  { mood: "modal-view", screen: "View", action: "Leans in for a look, then smiles" },
  { mood: "modal-update", screen: "Update", action: "Two small nods" },
  { mood: "modal-delete", screen: "Delete", action: "Worried, with a slow head shake" },
  { mood: "modal-confirmation", screen: "Confirmation", action: "Tilts its head and blinks twice" },
  { mood: "modal-information", screen: "Information", action: "Lifts a paw to explain" },
  { mood: "modal-logout", screen: "Log out", action: "A small goodbye wave" },
];

const TOAST_EXAMPLES: typeof EXAMPLES = [
  { mood: "toast-success", screen: "Success", action: "Pops up and cheers with both paws" },
  { mood: "toast-warning", screen: "Warning", action: "Holds up a stop paw" },
  { mood: "toast-info", screen: "Information", action: "Presents the message" },
  { mood: "toast-error", screen: "Error", action: "Paws together, asking sorry" },
];

export function AbiiLab() {
  // "run" changes on every click so the same animation can be replayed.
  const [{ mood, run }, setClip] = useState<{ mood: AbiiMood; run: number }>({ mood: "idle", run: 0 });
  const play = (next: AbiiMood) => setClip((clip) => ({ mood: next, run: clip.run + 1 }));

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-4 py-8 text-foreground">
      <header>
        <h1 className="text-2xl font-bold">Abii animation examples</h1>
        <p className="text-sm text-muted">Click an animation to watch it.</p>
        <Link href="/abii-lab/badges" className="text-sm font-semibold text-primary hover:underline">See the animated badges</Link>
      </header>

      <div className="flex justify-center rounded-2xl border border-border bg-[#FFF9FC] p-4">
        <AbiiMascot key={run} mood={mood} loop viewBox={mood.startsWith("modal-") ? "130 20 1000 980" : mood.startsWith("toast-") ? "130 40 1000 930" : undefined} className="aspect-square w-full max-w-md" />
      </div>

      {mood.startsWith("toast-") && (
        <div className="flex flex-wrap items-end justify-center gap-8" aria-label="Toast size preview">
          {[{ label: "Desktop toast size", width: "w-[170px]" }, { label: "Mobile toast size", width: "w-[111px]" }].map((size) => (
            <figure key={size.label} className="flex flex-col items-center gap-2">
              <AbiiMascot key={run} mood={mood} label="" settle viewBox="130 40 1000 930" className={`aspect-[1000/930] rounded-2xl border border-border bg-[#FFF9FC] ${size.width}`} />
              <figcaption className="text-xs text-muted">{size.label}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {[{ title: "Quiz and app", examples: EXAMPLES }, { title: "Page hero", examples: HERO_EXAMPLES }, { title: "Modals", examples: MODAL_EXAMPLES }, { title: "Toasts", examples: TOAST_EXAMPLES }].map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{group.title}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {group.examples.map((example) => (
            <button
              key={example.mood}
              type="button"
              aria-pressed={mood === example.mood}
              onClick={() => play(example.mood)}
              className="cursor-pointer rounded-xl border border-border p-4 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary/10"
            >
              <span className="block font-semibold">{example.screen}</span>
              <span className="block text-sm text-muted">{example.action}</span>
            </button>
          ))}
        </div>
        </section>
      ))}
    </main>
  );
}
