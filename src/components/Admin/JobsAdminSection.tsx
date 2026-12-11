"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { uploadToCloudinary } from "@/lib/cloudinaryUpload";
import { JobApplication, JobPosting } from "@/types/job";
import {
  FaBriefcase,
  FaCheckCircle,
  FaCreditCard,
  FaEdit,
  FaEnvelope,
  FaExternalLinkAlt,
  FaEye,
  FaFileCsv,
  FaFilePdf,
  FaImage,
  FaMapMarkerAlt,
  FaPlus,
  FaPrint,
  FaSearch,
  FaShareAlt,
  FaCheck,
  FaCopy,
  FaTimes,
  FaTrash,
  FaUpload,
  FaUsers,
} from "react-icons/fa";

const INITIAL_JOB_FORM = {
  title: "",
  company: "NLITedu",
  location: "Muzaffarpur, Bihar / Remote",
  job_type: "Full-Time",
  salary: "",
  description: "",
  thumbnail_url: "",
  document_url: "",
  apply_link: "",
  payment_link: "",
  application_fee: 0,
  last_date: "",
  is_active: true,
};

export default function JobsAdminSection() {
  const [subTab, setSubTab] = useState<"POSTINGS" | "APPLICATIONS">("POSTINGS");
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);

  // Job Form State
  const [jobForm, setJobForm] = useState(INITIAL_JOB_FORM);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [savingJob, setSavingJob] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Applications Filters & Detail Modal
  const [searchTerm, setSearchTerm] = useState("");
  const [jobFilter, setJobFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedApp, setSelectedApp] = useState<JobApplication | null>(null);
  const [resendingEmailId, setResendingEmailId] = useState<string | null>(null);
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  const handleCopyShareLink = async (jobId: string) => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/jobs/${jobId}`
        : `https://nlitedu.com/jobs/${jobId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedJobId(jobId);
      setTimeout(() => setCopiedJobId((prev) => (prev === jobId ? null : prev)), 2500);
    } catch {
      window.prompt("Copy job share link:", url);
    }
  };

  const getAuthToken = async () => {
    if (!supabase) return "";
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || "";
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/jobs/admin", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setJobs(data.jobs || []);
        setApplications(data.applications || []);
      } else {
        console.error("Failed to load jobs admin data:", data.error);
      }
    } catch (err) {
      console.error("Error fetching jobs admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUploadThumbnail = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Thumbnail image must be under 5 MB.");
      return;
    }
    setUploadingThumb(true);
    try {
      const url = await uploadToCloudinary(file);
      setJobForm((prev) => ({ ...prev, thumbnail_url: url }));
    } catch (err: any) {
      alert("Thumbnail upload failed: " + err.message);
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleUploadJobDoc = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert("Job PDF/Doc must be under 10 MB.");
      return;
    }
    setUploadingDoc(true);
    try {
      const url = await uploadToCloudinary(file);
      setJobForm((prev) => ({ ...prev, document_url: url }));
    } catch (err: any) {
      alert("Document upload failed: " + err.message);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSaveJob = async () => {
    if (!jobForm.title.trim() || !jobForm.description.trim()) {
      alert("Please fill Job Title and Description.");
      return;
    }
    setSavingJob(true);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/jobs/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(editingJobId ? { id: editingJobId } : {}),
          ...jobForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save job");

      alert(editingJobId ? "Job updated successfully!" : "Job posted successfully!");
      setEditingJobId(null);
      setJobForm(INITIAL_JOB_FORM);
      await fetchData();
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSavingJob(false);
    }
  };

  const handleEditJob = (job: JobPosting) => {
    setEditingJobId(job.id);
    setJobForm({
      title: job.title || "",
      company: job.company || "NLITedu",
      location: job.location || "",
      job_type: job.job_type || "Full-Time",
      salary: job.salary || "",
      description: job.description || "",
      thumbnail_url: job.thumbnail_url || "",
      document_url: job.document_url || "",
      apply_link: job.apply_link || "",
      payment_link: job.payment_link || "",
      application_fee: Number(job.application_fee) || 0,
      last_date: job.last_date || "",
      is_active: job.is_active !== false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleJobActive = async (job: JobPosting) => {
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/jobs/admin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entity: "job",
          id: job.id,
          is_active: !job.is_active,
        }),
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteJob = async (id: string) => {
    if (!confirm("Delete this job posting? Existing applications will remain archived.")) return;
    try {
      const token = await getAuthToken();
      const res = await fetch(`/api/jobs/admin?entity=job&id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateAppStatus = async (id: string, status: string) => {
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/jobs/admin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entity: "application",
          id,
          status,
        }),
      });
      const data = await res.json();
      if (res.ok && data.application) {
        setApplications((prev) =>
          prev.map((a) => (a.id === id ? data.application : a))
        );
        if (selectedApp?.id === id) {
          setSelectedApp(data.application);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResendConfirmationEmail = async (id: string) => {
    setResendingEmailId(id);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/jobs/admin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entity: "application",
          id,
          action: "resend_email",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send email");
      alert(`Confirmation email sent to: ${(data.recipients || []).join(", ")}`);
      await fetchData();
    } catch (err: any) {
      alert("Email failed: " + err.message);
    } finally {
      setResendingEmailId(null);
    }
  };

  const handleDeleteApplication = async (id: string) => {
    if (!confirm("Permanently delete this job application?")) return;
    try {
      const token = await getAuthToken();
      const res = await fetch(`/api/jobs/admin?entity=application&id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setApplications((prev) => prev.filter((a) => a.id !== id));
        if (selectedApp?.id === id) setSelectedApp(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        app.full_name?.toLowerCase().includes(q) ||
        app.email?.toLowerCase().includes(q) ||
        app.registered_email?.toLowerCase().includes(q) ||
        app.mobile?.toLowerCase().includes(q) ||
        app.application_number?.toLowerCase().includes(q) ||
        app.college_name?.toLowerCase().includes(q) ||
        app.job_title?.toLowerCase().includes(q);

      const matchesJob = jobFilter === "ALL" || app.job_id === jobFilter || app.job_title === jobFilter;
      const matchesStatus =
        statusFilter === "ALL" ||
        app.status === statusFilter ||
        app.payment_status === statusFilter;

      return matchesSearch && matchesJob && matchesStatus;
    });
  }, [applications, searchTerm, jobFilter, statusFilter]);

  const exportCSV = () => {
    if (filteredApplications.length === 0) return;
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = [
      "Application No",
      "Job Title",
      "Full Name",
      "Father Name",
      "Mother Name",
      "DOB",
      "Gender",
      "College",
      "Course",
      "Branch",
      "Passing Year",
      "Mobile",
      "Form Email",
      "Registered Email",
      "Address",
      "State",
      "Pincode",
      "Skills/Experience",
      "Payment Status",
      "Payment ID",
      "Amount",
      "Application Status",
      "Resume URL",
      "Photo URL",
      "Signature URL",
      "Applied At",
    ].join(",");

    const rows = filteredApplications.map((a) =>
      [
        esc(a.application_number),
        esc(a.job_title),
        esc(a.full_name),
        esc(a.father_name),
        esc(a.mother_name),
        esc(a.dob),
        esc(a.gender),
        esc(a.college_name),
        esc(a.course),
        esc(a.branch),
        esc(a.passing_year),
        esc(a.mobile),
        esc(a.email),
        esc(a.registered_email),
        esc(a.address),
        esc(a.state),
        esc(a.pincode),
        esc(a.skills_experience),
        esc(a.payment_status),
        esc(a.payment_id),
        esc(a.payment_amount),
        esc(a.status),
        esc(a.resume_url),
        esc(a.photo_url),
        esc(a.signature_url),
        esc(a.created_at),
      ].join(",")
    );

    const blob = new Blob([[headers, ...rows].join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "job_applications.csv";
    a.click();
  };

  return (
    <div className="space-y-8">
      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("POSTINGS")}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
              subTab === "POSTINGS"
                ? "bg-primary text-white shadow-md"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            <FaBriefcase /> Post & Manage Jobs ({jobs.length})
          </button>
          <button
            onClick={() => setSubTab("APPLICATIONS")}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
              subTab === "APPLICATIONS"
                ? "bg-primary text-white shadow-md"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            <FaUsers /> Applied Candidates ({applications.length})
          </button>
        </div>

        <button
          onClick={fetchData}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200"
        >
          ↻ Refresh Data
        </button>
      </div>

      {/* ─── SUB-TAB 1: POST & MANAGE JOBS ─── */}
      {subTab === "POSTINGS" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Create / Edit Job Form */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl sticky top-24 space-y-4">
              <h3 className="text-xl font-black flex items-center gap-2">
                {editingJobId ? (
                  <>
                    <FaEdit className="text-blue-500" /> Edit Job Posting
                  </>
                ) : (
                  <>
                    <FaPlus className="text-green-500" /> Post New Job
                  </>
                )}
              </h3>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                  Job Title *
                </label>
                <input
                  type="text"
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  placeholder="e.g. Junior Civil / CAD Engineer"
                  className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-primary text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                    Company / Org
                  </label>
                  <input
                    type="text"
                    value={jobForm.company}
                    onChange={(e) => setJobForm({ ...jobForm, company: e.target.value })}
                    placeholder="NLITedu"
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                    Job Type
                  </label>
                  <select
                    value={jobForm.job_type}
                    onChange={(e) => setJobForm({ ...jobForm, job_type: e.target.value })}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm font-bold"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Contract">Contract</option>
                    <option value="Apprenticeship">Apprenticeship</option>
                    <option value="Internship-to-Hire">Internship-to-Hire</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    placeholder="Bihar / Remote"
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                    Salary / Package
                  </label>
                  <input
                    type="text"
                    value={jobForm.salary}
                    onChange={(e) => setJobForm({ ...jobForm, salary: e.target.value })}
                    placeholder="₹25,000 - ₹40,000/mo"
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                    Application Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={jobForm.application_fee}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, application_fee: Number(e.target.value) || 0 })
                    }
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                    Last Date
                  </label>
                  <input
                    type="date"
                    value={jobForm.last_date}
                    onChange={(e) => setJobForm({ ...jobForm, last_date: e.target.value })}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm"
                  />
                </div>
              </div>

              {/* Thumbnail Uploader */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                  <FaImage className="text-primary" /> Job Card Thumbnail
                </label>
                <div className="flex gap-2 items-center">
                  <label className="cursor-pointer px-3 py-2 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary hover:text-white transition flex items-center gap-1.5 shrink-0">
                    <FaUpload /> {uploadingThumb ? "Uploading..." : "Upload Image"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadThumbnail(e.target.files?.[0])}
                    />
                  </label>
                  <input
                    type="url"
                    value={jobForm.thumbnail_url}
                    onChange={(e) => setJobForm({ ...jobForm, thumbnail_url: e.target.value })}
                    placeholder="Or paste image URL"
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none"
                  />
                </div>
                {jobForm.thumbnail_url && (
                  <img
                    src={jobForm.thumbnail_url}
                    alt="Thumbnail Preview"
                    className="w-full h-28 object-cover rounded-xl border border-slate-200"
                  />
                )}
              </div>

              {/* PDF / Doc Uploader */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                  <FaFilePdf className="text-rose-500" /> Job Notification PDF / DOC
                </label>
                <div className="flex gap-2 items-center">
                  <label className="cursor-pointer px-3 py-2 rounded-lg bg-rose-500/10 text-rose-600 text-xs font-bold hover:bg-rose-500 hover:text-white transition flex items-center gap-1.5 shrink-0">
                    <FaUpload /> {uploadingDoc ? "Uploading..." : "Upload PDF/Doc"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => handleUploadJobDoc(e.target.files?.[0])}
                    />
                  </label>
                  <input
                    type="url"
                    value={jobForm.document_url}
                    onChange={(e) => setJobForm({ ...jobForm, document_url: e.target.value })}
                    placeholder="Or paste PDF/Doc URL"
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none"
                  />
                </div>
                {jobForm.document_url && (
                  <a
                    href={jobForm.document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
                  >
                    <FaExternalLinkAlt /> View Uploaded Job PDF/Doc
                  </a>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                  Custom Payment Link (Optional)
                </label>
                <input
                  type="url"
                  value={jobForm.payment_link}
                  onChange={(e) => setJobForm({ ...jobForm, payment_link: e.target.value })}
                  placeholder="Leave empty to use integrated Cashfree/Razorpay Pay Button"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                  External Apply Link (Optional)
                </label>
                <input
                  type="url"
                  value={jobForm.apply_link}
                  onChange={(e) => setJobForm({ ...jobForm, apply_link: e.target.value })}
                  placeholder="Optional secondary apply URL (Built-in form always enabled)"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
                  Job Description *
                </label>
                <textarea
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  rows={4}
                  placeholder="Responsibilities, qualifications, required skills, eligibility..."
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm"
                />
              </div>

              <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <input
                  type="checkbox"
                  id="job_is_active"
                  checked={jobForm.is_active}
                  onChange={(e) => setJobForm({ ...jobForm, is_active: e.target.checked })}
                  className="w-4 h-4 accent-primary"
                />
                <label htmlFor="job_is_active" className="text-sm font-bold cursor-pointer">
                  Active & Accepting Applications
                </label>
              </div>

              <button
                onClick={handleSaveJob}
                disabled={savingJob || uploadingThumb || uploadingDoc}
                className="w-full py-3.5 bg-primary text-white font-black rounded-2xl shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingJob
                  ? "Saving..."
                  : editingJobId
                  ? "Update Job Posting"
                  : "Publish Job Posting"}
              </button>

              {editingJobId && (
                <button
                  onClick={() => {
                    setEditingJobId(null);
                    setJobForm(INITIAL_JOB_FORM);
                  }}
                  className="w-full py-2 text-xs font-bold text-slate-500 hover:text-red-500"
                >
                  Cancel Editing
                </button>
              )}
            </div>
          </div>

          {/* Right: Posted Jobs List */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center">
                <h3 className="font-black text-xl flex items-center gap-2">
                  <FaBriefcase className="text-primary" /> Posted Jobs ({jobs.length})
                </h3>
              </div>

              {loading ? (
                <div className="p-12 text-center">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                </div>
              ) : jobs.length === 0 ? (
                <div className="p-12 text-center text-slate-400 font-bold">
                  No jobs posted yet. Use the form on the left to publish your first job opening!
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {jobs.map((job) => {
                    const applicantCount = applications.filter(
                      (a) => a.job_id === job.id || a.job_title === job.title
                    ).length;

                    return (
                      <div
                        key={job.id}
                        className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          {job.thumbnail_url ? (
                            <img
                              src={job.thumbnail_url}
                              alt={job.title}
                              className="w-20 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-20 h-16 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <FaBriefcase className="text-xl" />
                            </div>
                          )}

                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span
                                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                  job.is_active
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {job.is_active ? "Active" : "Closed"}
                              </span>
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                {job.job_type}
                              </span>
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                {Number(job.application_fee) > 0
                                  ? `Fee: ₹${job.application_fee}`
                                  : "Free"}
                              </span>
                            </div>

                            <h4 className="font-bold text-lg text-slate-900 dark:text-white">
                              {job.title}
                            </h4>
                            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-3 mt-1">
                              <span>{job.company}</span>
                              <span className="flex items-center gap-1">
                                <FaMapMarkerAlt /> {job.location}
                              </span>
                              {job.salary && <span>{job.salary}</span>}
                            </p>

                            <div className="flex flex-wrap gap-3 mt-2.5">
                              <button
                                onClick={() => {
                                  setJobFilter(job.id);
                                  setSubTab("APPLICATIONS");
                                }}
                                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                              >
                                <FaUsers /> {applicantCount} Applicant
                                {applicantCount === 1 ? "" : "s"}
                              </button>
                              {job.document_url && (
                                <a
                                  href={job.document_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1"
                                >
                                  <FaFilePdf /> Job PDF/Doc
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleCopyShareLink(job.id)}
                                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                              >
                                {copiedJobId === job.id ? (
                                  <>
                                    <FaCheck className="text-emerald-500" /> Link Copied!
                                  </>
                                ) : (
                                  <>
                                    <FaShareAlt /> Copy Share Link
                                  </>
                                )}
                              </button>
                              <a
                                href={`/jobs/${job.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-bold text-slate-500 hover:text-primary flex items-center gap-1"
                              >
                                <FaExternalLinkAlt /> Open Card
                              </a>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleToggleJobActive(job)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
                              job.is_active
                                ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {job.is_active ? "Close" : "Reopen"}
                          </button>
                          <button
                            onClick={() => handleEditJob(job)}
                            className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition"
                            title="Edit Job"
                          >
                            <FaEdit />
                          </button>
                          <button
                            onClick={() => handleDeleteJob(job.id)}
                            className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition"
                            title="Delete Job"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── SUB-TAB 2: ALL JOB APPLICATIONS & DETAILS ─── */}
      {subTab === "APPLICATIONS" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row justify-between items-center gap-4">
            <div className="flex flex-wrap gap-3 flex-1 w-full">
              <div className="relative flex-1 min-w-[220px]">
                <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search name, email, mobile, ID, college..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm"
                />
              </div>

              <select
                value={jobFilter}
                onChange={(e) => setJobFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 outline-none text-sm font-semibold"
              >
                <option value="ALL">All Jobs</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 outline-none text-sm font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="SHORTLISTED">Shortlisted</option>
                <option value="REJECTED">Rejected</option>
                <option value="PAID">Paid</option>
                <option value="FREE">Free</option>
                <option value="PENDING">Pending Payment</option>
              </select>
            </div>

            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white font-bold rounded-xl shadow-lg text-sm shrink-0"
            >
              <FaFileCsv /> Export CSV
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-bold">
              No job applications found matching the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">
                      Candidate
                    </th>
                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">
                      Job & App ID
                    </th>
                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">
                      College & Course
                    </th>
                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">
                      Payment
                    </th>
                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredApplications.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={app.photo_url}
                            alt={app.full_name}
                            className="w-11 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                          />
                          <div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white">
                              {app.full_name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {app.mobile} • {app.email}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              S/D/o {app.father_name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          {app.job_title}
                        </div>
                        <div className="text-xs font-mono text-primary font-semibold">
                          {app.application_number}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {app.created_at
                            ? new Date(app.created_at).toLocaleString("en-IN")
                            : ""}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {app.college_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {app.course} {app.branch ? `(${app.branch})` : ""}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                            app.payment_status === "PAID" || app.payment_status === "FREE"
                              ? "bg-emerald-100 text-emerald-700"
                              : app.payment_status === "LINK_SUBMITTED"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {app.payment_status}
                          {Number(app.payment_amount) > 0 ? ` ₹${app.payment_amount}` : ""}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={app.status}
                          onChange={(e) => handleUpdateAppStatus(app.id, e.target.value)}
                          className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                        >
                          <option value="SUBMITTED">SUBMITTED</option>
                          <option value="UNDER_REVIEW">UNDER REVIEW</option>
                          <option value="SHORTLISTED">SHORTLISTED</option>
                          <option value="REJECTED">REJECTED</option>
                          <option value="PENDING">PENDING</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => setSelectedApp(app)}
                          className="p-2 text-primary hover:bg-primary/10 rounded-lg"
                          title="View Full Application Details"
                        >
                          <FaEye />
                        </button>
                        <button
                          onClick={() => handleResendConfirmationEmail(app.id)}
                          disabled={resendingEmailId === app.id}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg disabled:opacity-50"
                          title="Resend Confirmation Email"
                        >
                          <FaEnvelope />
                        </button>
                        <button
                          onClick={() => handleDeleteApplication(app.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                          title="Delete Application"
                        >
                          <FaTrash />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─── APPLICATION DETAIL MODAL ─── */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedApp(null);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60">
              <div>
                <span className="text-xs font-mono font-bold text-primary">
                  {selectedApp.application_number}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {selectedApp.full_name} — {selectedApp.job_title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="p-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200 hover:text-red-500"
              >
                <FaTimes />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Photo & Resume Header */}
              <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-5">
                  <a href={selectedApp.photo_url} target="_blank" rel="noopener noreferrer">
                    <img
                      src={selectedApp.photo_url}
                      alt="Photo"
                      className="w-24 h-28 object-cover rounded-xl border border-slate-300 bg-white"
                    />
                  </a>
                  {selectedApp.signature_url && (
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-400 mb-1">Signature</p>
                      <a href={selectedApp.signature_url} target="_blank" rel="noopener noreferrer">
                        <img
                          src={selectedApp.signature_url}
                          alt="Signature"
                          className="w-36 h-14 object-contain rounded-lg border border-slate-300 bg-white p-1"
                        />
                      </a>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={selectedApp.resume_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow"
                  >
                    <FaFilePdf /> Open Resume
                  </a>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900"
                  >
                    <FaPrint /> Print
                  </button>
                </div>
              </div>

              {/* All Data Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <h4 className="text-xs font-black uppercase text-primary mb-2">
                    Personal Information
                  </h4>
                  <p><strong>Full Name:</strong> {selectedApp.full_name}</p>
                  <p><strong>Father&apos;s Name:</strong> {selectedApp.father_name}</p>
                  <p><strong>Mother&apos;s Name:</strong> {selectedApp.mother_name}</p>
                  <p><strong>DOB:</strong> {selectedApp.dob}</p>
                  <p><strong>Gender:</strong> {selectedApp.gender || "N/A"}</p>
                </div>

                <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <h4 className="text-xs font-black uppercase text-primary mb-2">
                    Academic Details
                  </h4>
                  <p><strong>College:</strong> {selectedApp.college_name}</p>
                  <p><strong>Course:</strong> {selectedApp.course}</p>
                  <p><strong>Branch:</strong> {selectedApp.branch || "N/A"}</p>
                  <p><strong>Passing Year / Sem:</strong> {selectedApp.passing_year || "N/A"}</p>
                  <p><strong>Skills / Exp:</strong> {selectedApp.skills_experience || "N/A"}</p>
                </div>

                <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <h4 className="text-xs font-black uppercase text-primary mb-2">
                    Contact & Address
                  </h4>
                  <p><strong>Mobile:</strong> {selectedApp.mobile}</p>
                  <p><strong>Form Email:</strong> {selectedApp.email}</p>
                  <p><strong>Registered Email:</strong> {selectedApp.registered_email || "Guest"}</p>
                  <p>
                    <strong>Address:</strong> {selectedApp.address}
                    {selectedApp.state ? `, ${selectedApp.state}` : ""}
                    {selectedApp.pincode ? ` - ${selectedApp.pincode}` : ""}
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <h4 className="text-xs font-black uppercase text-primary mb-2">
                    Payment & Status
                  </h4>
                  <p><strong>Payment Status:</strong> {selectedApp.payment_status}</p>
                  <p><strong>Payment / Ref ID:</strong> {selectedApp.payment_id || "N/A"}</p>
                  <p><strong>Amount:</strong> ₹{selectedApp.payment_amount || selectedApp.application_fee || 0}</p>
                  <p>
                    <strong>Email Sent:</strong>{" "}
                    {selectedApp.confirmation_email_sent ? (
                      <span className="text-emerald-600 font-bold inline-flex items-center gap-1">
                        <FaCheckCircle /> Yes
                      </span>
                    ) : (
                      "Pending / Not sent"
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Application Status:
                  </span>
                  <select
                    value={selectedApp.status}
                    onChange={(e) =>
                      handleUpdateAppStatus(selectedApp.id, e.target.value)
                    }
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    <option value="SUBMITTED">SUBMITTED</option>
                    <option value="UNDER_REVIEW">UNDER REVIEW</option>
                    <option value="SHORTLISTED">SHORTLISTED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>

                <button
                  onClick={() => handleResendConfirmationEmail(selectedApp.id)}
                  disabled={resendingEmailId === selectedApp.id}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
                >
                  <FaEnvelope />{" "}
                  {resendingEmailId === selectedApp.id
                    ? "Sending..."
                    : "Resend Confirmation Email"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
