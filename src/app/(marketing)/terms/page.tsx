import type { Metadata } from "next";
import Link from "next/link";
import { Fact, PolicyPage, PolicySection } from "@/features/legal/components/policy-page";
import { policiesReady } from "@/lib/business";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for learning and teaching on Krudex, in plain language.",
  alternates: { canonical: "/terms" },
  ...(!policiesReady && { robots: { index: false } }),
};

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of use" intro="These are the rules for learning and teaching on Krudex. By creating an account you agree to them.">
      <PolicySection title="Who you agree with">
        <p>
          <Fact name="legalName" missing="registered name" />, <Fact name="address" missing="registered address" />, called &ldquo;Krudex&rdquo; or &ldquo;we&rdquo; below.
        </p>
      </PolicySection>
      <PolicySection title="Your account">
        <ul>
          <li>Use your own name. It is printed on your certificates and can&rsquo;t be changed there afterwards, except to correct a mistake.</li>
          <li>Keep your password to yourself. One account is for one person.</li>
          <li>If you are too young to agree to a contract where you live, a parent or guardian has to agree for you.</li>
        </ul>
      </PolicySection>
      <PolicySection title="What things cost">
        <p>All courses on Krudex are free today, certificates included. If we add something you can pay for, you will see the full price before you decide.</p>
      </PolicySection>
      <PolicySection title="Using the courses">
        <p>
          Courses are for your own learning. Don&rsquo;t copy, resell or republish them. Code you write in exercises and work you submit stay yours; you allow us to store them and show them to the instructor of
          that course.
        </p>
      </PolicySection>
      <PolicySection title="Being fair to others">
        <ul>
          <li>Submit your own work.</li>
          <li>Don&rsquo;t harass people, post spam or publish anything illegal.</li>
          <li>Don&rsquo;t try to break the site or reach other people&rsquo;s data.</li>
        </ul>
        <p>We can remove content or suspend an account that breaks these rules. If you think we got it wrong, write to us and a person will look at it again.</p>
      </PolicySection>
      <PolicySection title="Certificates">
        <p>A certificate shows that you completed every lesson of a course on Krudex. It is not a degree or a licence, and we can&rsquo;t promise that an employer or school will accept it.</p>
      </PolicySection>
      <PolicySection title="Teaching on Krudex">
        <p>
          You keep the rights to the courses you make, and you allow us to host them and show them to learners. Publish only material that is yours or that you may use. We review each course before it goes live and can take one down if it breaks these terms.
        </p>
      </PolicySection>
      <PolicySection title="If something goes wrong">
        <p>
          We work to keep Krudex correct and available but can&rsquo;t promise that it always will be. Nothing here limits the rights that consumer law gives you. These terms follow the law of <Fact name="governingLaw" missing="country and courts" />.
        </p>
      </PolicySection>
      <PolicySection title="Changes and questions">
        <p>
          If we change these terms in a way that matters, we tell you before it takes effect. Questions go through the{" "}
          <Link href="/contact" className="font-medium text-accent underline underline-offset-4">
            contact page
          </Link>
          .
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
