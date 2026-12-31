import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage, legalLinkClassName } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Terms and Conditions | Abii", description: "The rules for using Abii." };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and Conditions"
      summary={[
        "Abii helps you study. It cannot promise a grade or a passing result.",
        "Your flashcards are yours.",
        "Only add content you are allowed to use, and do not misuse the app.",
        "You must be at least 13, with permission from a parent or guardian if you are under 18.",
      ]}
      sections={[
        { title: "Agreeing to these terms", body: <p>Abii is offered by Meuorii, operated by Kian J. Fontillas. By creating an account or using Abii, you agree to these terms and to our <Link className={legalLinkClassName} href="/privacy">Privacy Policy</Link>.</p> },
        { title: "Who can use Abii", body: <p>You must be at least 13 years old. If you are 13 to 17, you need your parent or guardian&apos;s permission.</p> },
        { title: "Your account", body: <p>Give a real email address, keep your password private and tell us if you think someone else is using your account. You are responsible for what happens in your account.</p> },
        { title: "Your content", body: <>
          <p>You own the flashcards and other materials you create. You allow us to store, copy and display them only as needed to run Abii for you.</p>
          <p>Do not paste or upload material that you do not have the right to use, such as whole books or paid reviewers. If you believe something on Abii breaks your copyright, email us.</p>
        </> },
        { title: "Do not misuse Abii", body: <ul>
          <li>Do not break the law or add harmful, hateful or sexual content.</li>
          <li>Do not try to get into other accounts or damage the service.</li>
          <li>Do not use bots or scripts to overload Abii.</li>
          <li>Do not use Abii to cheat on an exam.</li>
        </ul> },
        { title: "Suspension and ending", body: <p>We may suspend or remove an account that breaks these terms or puts others at risk. You can stop using Abii and delete your account at any time. See <Link className={legalLinkClassName} href="/delete-account">Delete your account</Link>.</p> },
        { title: "No guarantee", body: <p>Abii is provided as it is. Answer checking and progress numbers can be wrong, so check important facts with your class materials. The service may change, stop or lose data, so keep your own copy of anything important.</p> },
        { title: "Limit of responsibility", body: <p>As far as the law allows, we are not responsible for indirect loss from using Abii, including exam results. Nothing here removes rights that the law gives you.</p> },
        { title: "Changes, law and contact", body: <p>We may update these terms and will change the date at the top. Philippine law applies. Questions can go to <ContactEmail />.</p> },
      ]}
    />
  );
}
