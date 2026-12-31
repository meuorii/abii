import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage, legalLinkClassName } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Privacy Policy | Abii", description: "What Abii collects, why, and the choices you have." };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      summary={[
        "We collect what Abii needs to work: your account, your study materials and your study activity.",
        "We do not sell your data and we do not show ads.",
        "You must be at least 13. If you are 13 to 17, you need a parent or guardian's permission.",
        "You can download your data, and you can delete your account.",
      ]}
      sections={[
        { title: "Who we are", body: <p>Abii is a study app published under the name Meuorii, which is operated by Kian J. Fontillas in the Philippines. For any privacy question, email <ContactEmail />.</p> },
        { title: "What we collect", body: <ul>
          <li><strong>Account:</strong> your name, email address and password. We store only a scrambled (hashed) form of your password. We also keep your age group, your parent or guardian confirmation if you are 13 to 17, and when you accepted our Terms. We do not ask for your birthdate.</li>
          <li><strong>Profile picture:</strong> only if you choose to add one.</li>
          <li><strong>Study materials:</strong> subjects, folders, topics, flashcards, and text you paste to import.</li>
          <li><strong>Study activity:</strong> quiz sessions, answers, review history, badges and notifications.</li>
          <li><strong>Settings:</strong> for example your time zone, preferred study time and notification choices.</li>
          <li><strong>Support messages:</strong> your name, email address and message when you contact us.</li>
          <li><strong>Technical data:</strong> your IP address is used to limit repeated attempts and stop abuse. Our hosting provider may also keep standard server logs.</li>
        </ul> },
        { title: "Why we use it", body: <ul>
          <li>To create your account and keep you signed in.</li>
          <li>To save your materials, run quizzes and show your progress.</li>
          <li>To email you verification and password reset codes.</li>
          <li>To answer your support messages.</li>
          <li>To protect Abii and its users from abuse.</li>
        </ul> },
        { title: "Who handles your data", body: <>
          <p>We use these services to run Abii. They may process data outside the Philippines.</p>
          <ul>
            <li><strong>Vercel:</strong> hosts the website and server.</li>
            <li><strong>MongoDB:</strong> stores the database.</li>
            <li><strong>Brevo:</strong> sends account emails.</li>
            <li><strong>Cloudinary:</strong> stores profile pictures.</li>
          </ul>
          <p>Abii does not send your study materials to an AI service. If you copy our AI prompt and use it in another AI tool, that tool&apos;s own privacy policy applies to what you give it.</p>
          <p>We may also share data when the law requires it.</p>
        </> },
        { title: "Cookies and device storage", body: <ul>
          <li>A sign-in cookie keeps you logged in for up to 30 days. Short-lived cookies are used while you verify your email or reset your password.</li>
          <li>Your browser stores study preferences, such as sound and quiz options.</li>
          <li>The mobile app keeps your sign-in token and preferences in your device&apos;s secure storage.</li>
          <li>We do not use advertising or analytics trackers.</li>
        </ul> },
        { title: "How long we keep it", body: <>
          <p>We keep your account and study data while your account exists. Verification codes, reset requests, sign-in sessions and unfinished imports expire on their own.</p>
          <p>Some items are not removed automatically when you delete your account. See <Link className={legalLinkClassName} href="/delete-account">Delete your account</Link>.</p>
        </> },
        { title: "Your choices and rights", body: <>
          <p>Under the Data Privacy Act of 2012, you can ask to see, correct or delete your personal data, object to how it is used, and get a copy of it.</p>
          <ul>
            <li>Edit your name and picture in your profile.</li>
            <li>Download your data in Settings on the website.</li>
            <li>Delete your account from your profile.</li>
            <li>Email <ContactEmail /> for anything else.</li>
          </ul>
          <p>You may also file a complaint with the National Privacy Commission of the Philippines.</p>
        </> },
        { title: "Students under 18", body: <p>Abii is not for children under 13. If you are 13 to 17, ask a parent or guardian to read this with you and get their permission first. A parent or guardian can email us to ask us to review or delete their child&apos;s account.</p> },
        { title: "Security and changes", body: <p>We take steps to protect your data, but no system is perfectly secure. If we change this policy, we will update the date at the top. We will tell you about important changes.</p> },
      ]}
    />
  );
}
