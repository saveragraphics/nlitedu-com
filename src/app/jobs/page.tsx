"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { JobPosting } from "@/types/job";
import {
  FaBriefcase,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaFilePdf,
  FaArrowRight,
  FaSearch,
  FaCalendarAlt,
  FaBuilding,
  FaExternalLinkAlt,
  FaTimes,
  FaCheckCircle,
  FaShareAlt,
  FaCheck,
  FaCopy,
  FaWhatsapp,
} from "react-icons/fa";

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  const getJobShareUrl = (jobId: string) => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/jobs/${jobId}`;
    }
    return `https://nlitedu.com/jobs/${jobId}`;
  };

  const handleCopyJobLink = async (job: JobPosting) => {
    const url = getJobShareUrl(job.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedJobId(job.id);
      setTimeout(() => setCopiedJobId((prev) => (prev === job.id ? null : prev)), 2500);
    } catch {
      window.prompt("Copy job share link:", url);
    }
  };

  const handleShareJob = async (job: JobPosting) => {
    const url = getJobShareUrl(job.id);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${job.title} - ${job.company}`,
          text: `Check out this job opening: ${job.title} at ${job.company} (${job.location}).`,
          url,
        });
        return;
      } catch {
        // User cancelled or unsupported; fallback to copy
      }
    }
    handleCopyJobLink(job);
  };

  useEffect(() => {
    async function loadJobs() {
      try {
        const res = await fetch("/api/jobs");
        const data = await res.json();
        if (res.ok && data.jobs) {
          setJobs(data.jobs);
        }
      } catch (err) {
        console.error("Failed to fetch jobs:", err);
      } finally {
        setLoading(false);
      }
    }
    loadJobs();
  }, []);

  const jobTypes = useMemo(() => {
    const types = new Set(jobs.map((j) => j.job_type).filter(Boolean));
    return ["ALL", ...Array.from(types)];
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        job.title?.toLowerCase().includes(q) ||
        job.company?.toLowerCase().includes(q) ||
        job.location?.toLowerCase().includes(q) ||
        job.description?.toLowerCase().includes(q);

      const matchesType = typeFilter === "ALL" || job.job_type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [jobs, searchTerm, typeFilter]);

  return (
    <>
      {/* Hero / Breadcrumb Section */}
      <section className="relative z-10 overflow-hidden pt-24 sm:pt-28 lg:pt-[150px] pb-12">
        <div className="container">
          <div className="-mx-4 flex flex-wrap items-center">
            <div className="w-full px-4 md:w-8/12 lg:w-7/12">
              <div className="mb-8 max-w-[620px] md:mb-0">
                <span className="mb-3 inline-block rounded-full bg-blue-100 px-4 py-1.5 text-xs font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  💼 Career & Job Portal
                </span>
                <h1 className="mb-5 text-2xl font-bold text-black dark:text-white sm:text-4xl">
                  Latest Job Openings & Recruitment
                </h1>
                <p className="text-base font-medium leading-relaxed text-body-color mb-6">
                  Browse verified job opportunities, download official notification PDFs/documents, and submit your application directly online with instant email confirmation.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="#job-listings"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3 text-sm font-bold text-white transition hover:bg-blue-700 shadow-md shadow-blue-600/20"
                  >
                    Explore Openings <FaArrowRight />
                  </Link>
                </div>
              </div>
            </div>
            <div className="w-full px-4 md:w-4/12 lg:w-5/12">
              <div className="text-end">
                <ul className="flex items-center md:justify-end">
                  <li className="flex items-center">
                    <Link
                      href="/"
                      className="pr-1 text-base font-medium text-body-color hover:text-primary"
                    >
                      Home
                    </Link>
                    <span className="mr-3 block h-2 w-2 rotate-45 border-r-2 border-t-2 border-body-color"></span>
                  </li>
                  <li className="flex items-center">
                    <span className="pr-1 text-base font-medium text-body-color">
                      Services
                    </span>
                    <span className="mr-3 block h-2 w-2 rotate-45 border-r-2 border-t-2 border-body-color"></span>
                  </li>
                  <li className="text-base font-medium text-primary">Jobs</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative Background */}
        <div>
          <span className="absolute left-0 top-0 z-[-1]">
            <svg width="287" height="254" viewBox="0 0 287 254" fill="none">
              <path
                opacity="0.1"
                d="M286.5 0.5L-14.5 254.5V69.5L286.5 0.5Z"
                fill="url(#paint0_linear_jobs_1)"
              />
              <defs>
                <linearGradient
                  id="paint0_linear_jobs_1"
                  x1="-40.5"
                  y1="117"
                  x2="301.926"
                  y2="-97.1485"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#4A6CF7" />
                  <stop offset="1" stopColor="#4A6CF7" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </span>
        </div>
      </section>

      {/* Jobs Listing Section */}
      <section id="job-listings" className="py-16 bg-slate-50 dark:bg-slate-900/40 min-h-[60vh]">
        <div className="container mx-auto px-4 max-w-7xl">
          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-10 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:max-w-md">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by role, company, location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:border-blue-600 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap gap-2 w-full md:w-auto justify-start md:justify-end">
              {jobTypes.map((type) => (
                <button
                  key={type}
                  onClick={() => setTypeFilter(type)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    typeFilter === type
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {type === "ALL" ? "All Jobs" : type}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mb-4" />
              <p className="text-sm font-semibold text-slate-500">Loading active job openings...</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 flex items-center justify-center mx-auto mb-4">
                <FaBriefcase className="text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                No Job Openings Found
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {jobs.length === 0
                  ? "There are currently no active job postings. Please check back soon for new career announcements."
                  : "No jobs match your search or selected filter. Try clearing the search filter."}
              </p>
            </div>
          ) : (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950/80 overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 group"
                >
                  <div>
                    {/* Thumbnail */}
                    <div className="relative h-48 w-full bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 overflow-hidden">
                      {job.thumbnail_url ? (
                        <img
                          src={job.thumbnail_url}
                          alt={job.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center text-white/90 p-6">
                          <FaBriefcase className="text-4xl mb-2 text-blue-300" />
                          <span className="text-xs font-bold uppercase tracking-widest text-blue-200">
                            {job.company || "NLITedu Careers"}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                        <span className="px-3 py-1 rounded-full bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white text-[11px] font-bold shadow">
                          {job.job_type || "Full-Time"}
                        </span>
                      </div>
                      <div className="absolute top-3 right-3">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-extrabold shadow ${
                            Number(job.application_fee) > 0
                              ? "bg-amber-400 text-slate-950"
                              : "bg-emerald-500 text-white"
                          }`}
                        >
                          {Number(job.application_fee) > 0
                            ? "Fee: ₹****"
                            : "Free Apply"}
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <p className="text-xs font-semibold text-blue-200 flex items-center gap-1.5">
                          <FaBuilding className="shrink-0" /> {job.company || "NLITedu"}
                        </p>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="p-6">
                      <Link href={`/jobs/${job.id}`} className="block group-hover:text-blue-600 transition-colors">
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                          {job.title}
                        </h3>
                      </Link>

                      <div className="flex flex-wrap gap-y-2 gap-x-4 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4">
                        <span className="flex items-center gap-1.5">
                          <FaMapMarkerAlt className="text-blue-500" />
                          {job.location || "Remote / Bihar"}
                        </span>
                        {job.salary && (
                          <span className="flex items-center gap-1.5">
                            <FaMoneyBillWave className="text-emerald-500" />
                            {job.salary}
                          </span>
                        )}
                        {job.last_date && (
                          <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                            <FaCalendarAlt />
                            Last Date: {new Date(job.last_date).toLocaleDateString("en-IN")}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3 mb-3">
                        {job.description}
                      </p>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => setSelectedJob(job)}
                          className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Read Full Job Description →
                        </button>
                        <Link
                          href={`/jobs/${job.id}`}
                          className="text-xs font-bold text-slate-500 hover:text-blue-600 dark:text-slate-400"
                        >
                          Open Card ↗
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Buttons */}
                  <div className="px-6 pb-6 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                    <div className="flex flex-wrap gap-2">
                      {job.document_url && (
                        <a
                          href={job.document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 py-2.5 px-3 font-bold text-xs hover:bg-rose-100 dark:hover:bg-rose-900/40 transition"
                        >
                          <FaFilePdf className="text-sm" /> Job PDF / Doc
                        </a>
                      )}
                      {job.apply_link && (
                        <a
                          href={job.apply_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 py-2.5 px-3 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <FaExternalLinkAlt /> External Link
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopyJobLink(job)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 py-2.5 px-3.5 font-bold text-xs hover:bg-blue-100 dark:hover:bg-blue-900/40 transition"
                        title="Copy Shareable Job Link"
                      >
                        {copiedJobId === job.id ? (
                          <>
                            <FaCheck className="text-emerald-500" /> Copied!
                          </>
                        ) : (
                          <>
                            <FaCopy /> Copy Link
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShareJob(job)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 py-2.5 px-3 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Share Job Card"
                      >
                        <FaShareAlt />
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `*${job.title}* at *${job.company}* (${job.location})\nApply here: ${getJobShareUrl(job.id)}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 py-2.5 px-3 font-bold text-sm hover:bg-emerald-100 transition"
                        title="Share on WhatsApp"
                      >
                        <FaWhatsapp />
                      </a>
                    </div>

                    <Link
                      href={`/jobs/apply?jobId=${job.id}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-3 px-6 font-bold hover:bg-blue-600 dark:hover:bg-blue-600 hover:text-white dark:hover:text-white shadow-sm hover:shadow-md transition-all text-sm w-full"
                    >
                      Apply Now <FaArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Full Job Description Modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedJob(null);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800">
            {selectedJob.thumbnail_url && (
              <div className="relative h-52 w-full">
                <img
                  src={selectedJob.thumbnail_url}
                  alt={selectedJob.title}
                  className="h-full w-full object-cover"
                />
                <button
                  onClick={() => setSelectedJob(null)}
                  className="absolute top-4 right-4 p-2.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition"
                >
                  <FaTimes />
                </button>
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold mb-2">
                    {selectedJob.job_type || "Full-Time"}
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {selectedJob.title}
                  </h2>
                  <p className="text-sm font-semibold text-slate-500 mt-1">
                    {selectedJob.company} • {selectedJob.location}
                  </p>
                </div>
                {!selectedJob.thumbnail_url && (
                  <button
                    onClick={() => setSelectedJob(null)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-red-500"
                  >
                    <FaTimes />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 mb-6 text-xs">
                <div>
                  <span className="block text-slate-400 font-semibold uppercase">Salary / Pay</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedJob.salary || "Competitive"}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400 font-semibold uppercase">Application Fee</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {Number(selectedJob.application_fee) > 0
                      ? "₹****"
                      : "Free"}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400 font-semibold uppercase">Deadline</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedJob.last_date
                      ? new Date(selectedJob.last_date).toLocaleDateString("en-IN")
                      : "Open Until Filled"}
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Job Description & Eligibility
                </h4>
                <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {selectedJob.description}
                </div>
              </div>

              <div className="mb-6 p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-xs text-blue-800 dark:text-blue-300 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <FaCheckCircle /> Required Documents for Online Application:
                </p>
                <p>Resume / CV (PDF/DOC up to 2 MB), Passport Photo (up to 1 MB), Signature (up to 1 MB).</p>
              </div>

              <div className="flex flex-wrap gap-3">
                {selectedJob.document_url && (
                  <a
                    href={selectedJob.document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 py-3 px-5 font-bold text-sm hover:bg-rose-100 transition"
                  >
                    <FaFilePdf /> Download Job PDF / Doc
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleCopyJobLink(selectedJob)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 py-3 px-4 font-bold text-sm hover:bg-blue-100 transition"
                >
                  {copiedJobId === selectedJob.id ? (
                    <>
                      <FaCheck className="text-emerald-500" /> Link Copied!
                    </>
                  ) : (
                    <>
                      <FaCopy /> Copy Link
                    </>
                  )}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `*${selectedJob.title}* at *${selectedJob.company}* (${selectedJob.location})\nApply here: ${getJobShareUrl(selectedJob.id)}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 font-bold text-sm transition"
                >
                  <FaWhatsapp /> Share
                </a>
                <Link
                  href={`/jobs/apply?jobId=${selectedJob.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 font-bold text-sm transition shadow-lg shadow-blue-600/20"
                >
                  Apply for This Job <FaArrowRight />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
