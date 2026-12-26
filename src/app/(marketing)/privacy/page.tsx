import type { Metadata } from "next";
import Link from "next/link";
import { Fact, PolicyPage, PolicySection } from "@/features/legal/components/policy-page";
import { policiesReady } from "@/lib/business";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Krudex stores about you, why, who can see it and how to have it deleted.",
  alternates: { canonical: "/privacy" },
  ...(!policiesReady && { robots: { index: false } }),
};

const contact = (
  <Link href="/contact" className="font-medium text-accent underline underline-offset-4">
    contact page
  </Link>
);

// Every statement here describes what the software does. Change the page when the software changes.
export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy policy"
      intro="We store what we need to run your courses and certificates. We don’t sell it, show ads or use advertising trackers."
    >
      <PolicySection title="Who is responsible">
        <p>
          Krudex is run by <Fact name="legalName" missing="registered name" />, <Fact name="address" missing="registered address" />. You can reach us through the {contact}.
        </p>
      </PolicySection>
      <PolicySection title="What we store">
        <ul>
          <li>Your account: name, email address and password. The password is stored only as a hash, so we can&rsquo;t read it.</li>
          <li>What you choose to add: photo, bio, interests, weekly goal and study days.</li>
          <li>Your learning: courses, progress, quiz answers and scores, code, assignments, grades, notes, bookmarks and certificates.</li>
          <li>What you write to others: questions, replies, course reviews and applications to teach.</li>
          <li>Messages you send from the contact page, with the name and email address you give.</li>
        </ul>
      </PolicySection>
      <PolicySection title="Why we store it">
        <p>To run your account, remember where you stopped, grade your work, issue certificates that can be checked, answer you and keep the site safe. We don&rsquo;t use it for advertising.</p>
      </PolicySection>
      <PolicySection title="Who can see it">
        <ul>
          <li>Only you see your notes, bookmarks and saved courses.</li>
          <li>The instructor of a course sees your name, photo, progress, scores, code and submitted work in that course.</li>
          <li>Learners in the same course see the questions and replies you post there, with your name.</li>
          <li>Anyone can read your course reviews, with your name.</li>
          <li>If you teach, your name, photo and bio are public.</li>
          <li>Anyone who has a certificate&rsquo;s code can see your name, the course, the instructor and the date.</li>
          <li>Krudex admins can see accounts and course activity when they need to help you or handle a problem.</li>
        </ul>
        <p>Our hosting, database and email providers process this data for us and only on our instructions.</p>
      </PolicySection>
      <PolicySection title="Cookies and storage in your browser">
        <p>
          We use cookies to keep you logged in and to remember your light or dark theme. Your browser also remembers small settings, such as your preferred coding language. Some lessons play videos from YouTube
          or Vimeo, which have their own policies.
        </p>
      </PolicySection>
      <PolicySection title="How long we keep it">
        <p>For as long as you have an account. When your account is deleted, your profile, learning records and certificates are deleted with it, and those certificates can no longer be checked. Messages you sent from the contact page stay until you ask us to delete them.</p>
      </PolicySection>
      <PolicySection title="Your choices">
        <p>
          You can change your profile in settings. To get a copy of your data, correct it, delete your account or withdraw your consent, write to us through the {contact}. We may ask you to confirm that the account is
          yours. You can also complain to the data protection authority where you live.
        </p>
      </PolicySection>
      <PolicySection title="Complaints">
        <p>
          Our grievance officer is <Fact name="grievanceOfficer" missing="name" />. Write through the {contact} and choose the topic that fits best.
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
