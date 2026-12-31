import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage, legalLinkClassName } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Delete your account | Abii", description: "How to delete your Abii account and data." };

export default function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your Abii account"
      summary={[
        "You can delete your account yourself on the website or in the mobile app.",
        "Deleting is permanent. Download your data first if you want a copy.",
        "Remove your profile picture before you delete your account.",
        "If you cannot sign in, email us.",
      ]}
      sections={[
        { title: "Before you delete", body: <ul>
          <li>Remove your profile picture in your profile. Deleting the account does not yet remove the picture file from our image host.</li>
          <li>To keep a copy of your materials, use Export Study Data in Settings on the website.</li>
        </ul> },
        { title: "On the website", body: <ul>
          <li><Link className={legalLinkClassName} href="/login?next=/profile">Sign in</Link> and open your profile.</li>
          <li>Choose Delete Account.</li>
          <li>Type DELETE and confirm.</li>
        </ul> },
        { title: "In the mobile app", body: <ul>
          <li>Open the Profile tab.</li>
          <li>Tap Delete Account.</li>
          <li>Type DELETE and confirm.</li>
        </ul> },
        { title: "If you cannot sign in", body: <p>Email <ContactEmail /> from the email address of your account, with the subject &quot;Delete my Abii account&quot;. We may ask you to confirm that the account is yours. Do not send your password.</p> },
        { title: "What gets deleted", body: <p>Your account and settings, subjects, folders, topics, flashcards, quiz sessions, review history, badges, notifications and mobile sign-in sessions.</p> },
        { title: "What may remain", body: <ul>
          <li>Messages you sent to support. Email us to have them deleted.</li>
          <li>A profile picture file that was not removed first. Email us to have it deleted.</li>
          <li>Temporary items such as verification codes and unfinished imports, which expire on their own.</li>
          <li>Standard server logs kept by our service providers.</li>
        </ul> },
      ]}
    />
  );
}
