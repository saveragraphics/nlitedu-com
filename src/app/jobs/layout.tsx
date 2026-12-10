import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jobs & Career Openings",
  description:
    "Explore latest job openings at NLITedu and partner organizations. View official notifications, download job PDFs, and submit your online job application.",
};

export default function JobsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
