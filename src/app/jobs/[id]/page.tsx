import { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import JobDetailClient from "./JobDetailClient";
import { JobPosting } from "@/types/job";

interface Props {
  params: Promise<{ id: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function fetchJobByIdOrSlug(idOrSlug: string): Promise<JobPosting | null> {
  try {
    const supabase = getSupabaseAdmin();
    const isUuid = UUID_REGEX.test(idOrSlug);
    const { data } = await supabase
      .from("jobs")
      .select("*")
      .eq(isUuid ? "id" : "slug", idOrSlug)
      .maybeSingle();
    return (data as JobPosting) || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const job = await fetchJobByIdOrSlug(id);

  if (!job) {
    return {
      title: "Job Opening | NLITedu Careers",
      description:
        "Explore verified job openings, view official notifications, and apply online at NLITedu.",
    };
  }

  const title = `${job.title} | ${job.company || "NLITedu"} Careers`;
  const description =
    job.description?.slice(0, 160) ||
    `Apply for ${job.title} (${job.job_type}) at ${job.company || "NLITedu"} - ${job.location}.`;
  const imageUrl = job.thumbnail_url || "https://nlitedu.com/company/logo.png";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: job.title,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function JobDetailPage({ params }: Props) {
  const { id } = await params;
  const job = await fetchJobByIdOrSlug(id);

  return <JobDetailClient initialJob={job} />;
}
