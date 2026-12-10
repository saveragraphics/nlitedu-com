"use client";

import { useState } from "react";
import Link from "next/link";
import { JobPosting } from "@/types/job";
import {
  FaArrowLeft,
  FaArrowRight,
  FaBriefcase,
  FaBuilding,
  FaCalendarAlt,
  FaCheck,
  FaCheckCircle,
  FaCopy,
  FaExternalLinkAlt,
  FaFilePdf,
  FaLinkedin,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaShareAlt,
  FaWhatsapp,
} from "react-icons/fa";

export default function JobDetailClient({
  initialJob,
}: {
  initialJob: JobPosting | null;
}) {
  const [copied, setCopied] = useState(false);

  if (!initialJob) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-[160px] pb-20 px-4">
        <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl p-10 border border-slate-200 dark:border-slate-800 text-center shadow-xl">
          <FaBriefcase className="text-4xl text-slate-400 mx-auto mb-4" />
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
            Job Posting Not Found
          </h1>
          <p className="text-sm text-slate-500 mb-6">
            This job link may have expired or been removed. Browse all active career openings below.
          </p>
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700"
          >
            <FaArrowLeft /> View All Jobs
          </Link>
        </div>
      </main>
    );
  }

  const job = initialJob;

  const getShareUrl = () => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/jobs/${job.id}`;
    }
    return `https://nlitedu.com/jobs/${job.id}`;
  };

  const handleCopyLink = async () => {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this job link:", url);
    }
  };

  const handleNativeShare = async () => {
    const url = getShareUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${job.title} - ${job.company}`,
          text: `Check out this job opening: ${job.title} at ${job.company} (${job.location}).`,
          url,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyLink();
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `*${job.title}* at *${job.company}* (${job.location})\n${
      Number(job.application_fee) > 0
        ? "Application Fee: ₹****"
        : "Free Apply"
    }\n\nView & Apply here: ${getShareUrl()}`
  )}`;

  const linkedinShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    getShareUrl()
  )}`;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-[140px] pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600"
          >
            <FaArrowLeft /> All Job Openings
          </Link>

          {/* Share Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition shadow-sm"
            >
              {copied ? (
                <>
                  <FaCheck className="text-emerald-500" /> Link Copied!
                </>
              ) : (
                <>
                  <FaCopy className="text-blue-600" /> Copy Job Link
                </>
              )}
            </button>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm"
            >
              <FaWhatsapp /> WhatsApp
            </a>
            <a
              href={linkedinShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a66c2] hover:bg-[#004182] text-white text-xs font-bold transition shadow-sm"
            >
              <FaLinkedin /> LinkedIn
            </a>
            <button
              onClick={handleNativeShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold transition shadow-sm"
              title="Share"
            >
              <FaShareAlt /> Share
            </button>
          </div>
        </div>

        {/* Shareable Job Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
          {/* Thumbnail Header */}
          <div className="relative h-56 sm:h-72 w-full bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
            {job.thumbnail_url ? (
              <img
                src={job.thumbnail_url}
                alt={job.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-white/90 p-6">
                <FaBriefcase className="text-5xl mb-3 text-blue-300" />
                <span className="text-sm font-bold uppercase tracking-widest text-blue-200">
                  {job.company || "NLITedu Careers"}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-white/95 text-slate-900 text-xs font-extrabold shadow">
                {job.job_type || "Full-Time"}
              </span>
              {!job.is_active && (
                <span className="px-3.5 py-1.5 rounded-full bg-rose-600 text-white text-xs font-extrabold shadow">
                  Closed
                </span>
              )}
            </div>
            <div className="absolute top-4 right-4">
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold shadow ${
                  Number(job.application_fee) > 0
                    ? "bg-amber-400 text-slate-950"
                    : "bg-emerald-500 text-white"
                }`}
              >
                {Number(job.application_fee) > 0
                  ? "Application Fee: ₹****"
                  : "Free Application"}
              </span>
            </div>
            <div className="absolute bottom-5 left-6 right-6 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5 mb-1">
                <FaBuilding /> {job.company || "NLITedu"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                {job.title}
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-10 space-y-8">
            {/* Key Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center shrink-0">
                  <FaMapMarkerAlt />
                </div>
                <div>
                  <span className="block text-[11px] font-bold uppercase text-slate-400">
                    Location
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {job.location || "Remote / Bihar"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 flex items-center justify-center shrink-0">
                  <FaMoneyBillWave />
                </div>
                <div>
                  <span className="block text-[11px] font-bold uppercase text-slate-400">
                    Salary / Pay
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {job.salary || "As per industry standards"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 flex items-center justify-center shrink-0">
                  <FaCalendarAlt />
                </div>
                <div>
                  <span className="block text-[11px] font-bold uppercase text-slate-400">
                    Last Date
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {job.last_date
                      ? new Date(job.last_date).toLocaleDateString("en-IN")
                      : "Open Until Filled"}
                  </span>
                </div>
              </div>
            </div>

            {/* Job Description */}
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-400 mb-3">
                Job Description & Responsibilities
              </h2>
              <div className="text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {job.description}
              </div>
            </div>

            {/* Checklist */}
            <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-xs text-blue-800 dark:text-blue-200 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <FaCheckCircle /> Required Documents to Apply:
              </p>
              <p>
                Resume / CV (PDF/DOC up to 2 MB), Passport Photograph (up to 1 MB), and Candidate Signature (up to 1 MB).
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {job.document_url && (
                <a
                  href={job.document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 py-3.5 px-6 font-bold text-sm hover:bg-rose-100 transition"
                >
                  <FaFilePdf /> Official Notification PDF / Doc
                </a>
              )}
              {job.apply_link && (
                <a
                  href={job.apply_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 py-3.5 px-6 font-bold text-sm hover:bg-slate-200 transition"
                >
                  External Apply Link <FaExternalLinkAlt />
                </a>
              )}
              {job.is_active && (
                <Link
                  href={`/jobs/apply?jobId=${job.id}`}
                  className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-8 font-extrabold text-base transition shadow-lg shadow-blue-600/25"
                >
                  Apply Now <FaArrowRight />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
