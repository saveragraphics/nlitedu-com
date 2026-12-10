import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Apply for Job",
  description:
    "Submit your online job application with academic details, resume, photograph, and signature.",
};

export default function JobApplyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
