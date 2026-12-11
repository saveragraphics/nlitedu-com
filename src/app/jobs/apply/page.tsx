"use client";

import Link from "next/link";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { ChangeEvent, FormEvent, Suspense, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  FaArrowLeft,
  FaBriefcase,
  FaCheckCircle,
  FaCreditCard,
  FaEnvelope,
  FaExternalLinkAlt,
  FaFilePdf,
  FaFileUpload,
  FaImage,
  FaPrint,
  FaUser,
} from "react-icons/fa";
import { useAuth } from "@/context/AuthContext";
import { uploadToCloudinary } from "@/lib/cloudinaryUpload";
import { JobApplication, JobPosting } from "@/types/job";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Lakshadweep", "Delhi", "Puducherry", "Ladakh", "Jammu and Kashmir",
].sort();

const BIHAR_GOVT_COLLEGES = [
  "B.C.E BHAGALPUR",
  "D.C.E DARBHANGA",
  "G.E.C ARARIA",
  "G.E.C ARWAL",
  "G.E.C AURANGABAD",
  "G.E.C BANKA",
  "G.E.C BEGUSARAI",
  "G.E.C BHOJPUR",
  "G.E.C BUXAR",
  "G.E.C GAYA",
  "G.E.C GOPALGANJ",
  "G.E.C JAMUI",
  "G.E.C JEHANABAD",
  "G.E.C KAIMUR",
  "G.E.C KATIHAR",
  "G.E.C KHAGARIA",
  "G.E.C KISHANGANJ",
  "G.E.C LAKHISARAI",
  "G.E.C MADHEPURA",
  "G.E.C MADHUBANI",
  "G.E.C MUNGER",
  "G.E.C MUZAFFARPUR",
  "G.E.C NAWADA",
  "G.E.C PURNEA",
  "G.E.C SAHARSA",
  "G.E.C SAMASTIPUR",
  "G.E.C SARAN",
  "G.E.C SHEIKHPURA",
  "G.E.C SHEOHAR",
  "G.E.C SIWAN",
  "G.E.C SUPAUL",
  "G.E.C VAISHALI",
  "G.E.C WEST CHAMPARAN",
  "L.J.P.I.T SARAN",
  "M.C.E MOTIHARI",
  "N.C.E NALANDA",
  "N.S.I.T PATNA",
  "G.P PATNA",
  "N.G.P PATNA",
  "G.W.P PATNA",
  "G.P MUZAFFARPUR",
  "G.W.P MUZAFFARPUR",
  "G.P GAYA",
  "G.P TEKARI",
  "G.P BHAGALPUR",
  "G.P DARBHANGA",
  "G.P BARAUNI",
  "G.P SAHARSA",
  "G.P PURNEA",
  "G.P KATIHAR",
  "G.P MOTIHARI",
  "G.P BETTIAH",
  "G.P CHAPRA",
  "G.P GOPALGANJ",
  "G.P VAISHALI",
  "G.P LAKHISARAI",
  "G.P ASTHAWAN",
  "G.P DEHRI-ON-SONE",
  "G.P MADHUBANI",
  "G.P SHEOHAR",
  "G.P SITAMARHI",
  "G.P SIWAN",
  "G.P AURANGABAD",
  "G.P ARARIA",
  "G.P ARWAL",
  "G.P BANKA",
  "G.P BHOJPUR",
  "G.P BUXAR",
  "G.P JAMUI",
  "G.P JEHANABAD",
  "G.P KAIMUR",
  "G.P KHAGARIA",
  "G.P KISHANGANJ",
  "G.P MADHEPURA",
  "G.P MUNGER",
  "G.P NAWADA",
  "G.P SAMASTIPUR",
  "G.P SHEIKHPURA",
  "G.P SUPAUL",
  "OTHER (in case college name not listed)",
];

const PASSING_YEAR_OPTIONS = [
  "Appearing",
  "2027",
  "2026",
  "2025",
  "2024",
  "2023",
  "2022",
  "2021",
  "2020",
  "2019",
  "2018",
];

const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_IMAGE_BYTES = 1 * 1024 * 1024; // 1 MB

function JobApplyContent() {
  const searchParams = useSearchParams();
  const jobIdParam = searchParams.get("jobId") || "";
  const orderIdParam = searchParams.get("order_id") || "";
  const { user } = useAuth();

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>(jobIdParam);
  const [loadingJobs, setLoadingJobs] = useState(true);

  const [form, setForm] = useState({
    full_name: "",
    father_name: "",
    mother_name: "",
    dob: "",
    gender: "",
    college_name: "",
    course: "",
    branch: "",
    passing_year: "",
    address: "",
    state: "Bihar",
    pincode: "",
    mobile: "",
    email: "",
    skills_experience: "",
    payment_reference: "",
  });

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [collegeSearch, setCollegeSearch] = useState("");
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const [selectedListCollege, setSelectedListCollege] = useState("");
  const [passingYearSelect, setPassingYearSelect] = useState("");
  const [customPassingYear, setCustomPassingYear] = useState("");
  const collegeDropdownRef = useRef<HTMLDivElement>(null);

  const filteredColleges = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return BIHAR_GOVT_COLLEGES;
    return BIHAR_GOVT_COLLEGES.filter((c) => c.toLowerCase().includes(q));
  }, [collegeSearch]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        collegeDropdownRef.current &&
        !collegeDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCollegeDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<JobApplication | null>(null);
  const [emailStatus, setEmailStatus] = useState<{ sent: boolean; recipients?: string[] } | null>(null);

  // Initialize Cashfree SDK
  const [cashfree, setCashfree] = useState<any>(null);
  useEffect(() => {
    if (typeof window !== "undefined" && (window as any).Cashfree) {
      const mode = process.env.NEXT_PUBLIC_CASHFREE_MODE || "production";
      setCashfree((window as any).Cashfree({ mode }));
    }
  }, []);

  // Prefill registered user details
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        email: prev.email || user.email || "",
        full_name: prev.full_name || user.user_metadata?.full_name || "",
      }));
    }
  }, [user]);

  // Fetch active jobs
  useEffect(() => {
    async function loadJobs() {
      try {
        const res = await fetch("/api/jobs");
        const data = await res.json();
        if (res.ok && data.jobs) {
          setJobs(data.jobs);
          if (jobIdParam) {
            setSelectedJobId(jobIdParam);
          } else if (data.jobs.length > 0 && !selectedJobId) {
            setSelectedJobId(data.jobs[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to fetch jobs:", err);
      } finally {
        setLoadingJobs(false);
      }
    }
    loadJobs();
  }, [jobIdParam]);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || null;

  const isFormComplete =
    Boolean(selectedJob) &&
    form.full_name.trim() !== "" &&
    form.father_name.trim() !== "" &&
    form.mother_name.trim() !== "" &&
    form.dob !== "" &&
    form.gender !== "" &&
    form.college_name.trim() !== "" &&
    form.course.trim() !== "" &&
    form.passing_year.trim() !== "" &&
    form.address.trim() !== "" &&
    form.state.trim() !== "" &&
    form.pincode.trim() !== "" &&
    /^\d{10}$/.test(form.mobile.replace(/\D/g, "").slice(-10)) &&
    /\S+@\S+\.\S+/.test(form.email.trim()) &&
    resumeFile !== null &&
    photoFile !== null;

  // Handle return from Cashfree checkout
  useEffect(() => {
    if (orderIdParam) {
      verifyGatewayPayment({ orderId: orderIdParam });
    }
  }, [orderIdParam]);

  const verifyGatewayPayment = async (payload: any, retryCount = 0) => {
    setSubmitting(true);
    setError(null);
    setUploadProgress("Verifying payment and finalizing your application...");

    try {
      const res = await fetch("/api/jobs/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok && data.status === "PAID") {
        setSubmittedApp(data.application);
        setEmailStatus({ sent: Boolean(data.emailSent) });
        setUploadProgress(null);
        setSubmitting(false);
        confetti({
          particleCount: 140,
          spread: 70,
          origin: { y: 0.6 },
        });
        return;
      }

      if (retryCount < 3) {
        setUploadProgress(`Confirming payment status (attempt ${retryCount + 1}/3)...`);
        await new Promise((r) => setTimeout(r, 2500));
        return verifyGatewayPayment(payload, retryCount + 1);
      }

      setError(
        data.error ||
          "Payment is still being confirmed. Please click Retry Verification or contact info@nlitedu.com."
      );
      setUploadProgress(null);
      setSubmitting(false);
    } catch (err: any) {
      if (retryCount < 3) {
        await new Promise((r) => setTimeout(r, 2500));
        return verifyGatewayPayment(payload, retryCount + 1);
      }
      setError(err?.message || "Payment verification failed.");
      setUploadProgress(null);
      setSubmitting(false);
    }
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleResumeChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_RESUME_BYTES) {
      setError("Resume file size must strictly be 2 MB or less.");
      e.target.value = "";
      return;
    }
    if (!/\.(pdf|doc|docx)$/i.test(file.name)) {
      setError("Resume must be a PDF, DOC, or DOCX file.");
      e.target.value = "";
      return;
    }
    setResumeFile(file);
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Photo file size must strictly be 1 MB or less.");
      e.target.value = "";
      return;
    }
    if (!/\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
      setError("Photo must be JPG, JPEG, PNG, or WEBP.");
      e.target.value = "";
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    if (!selectedJob) return "Please select a job position.";
    if (!form.full_name.trim()) return "Please enter your full name.";
    if (!form.father_name.trim()) return "Please enter your father's name.";
    if (!form.mother_name.trim()) return "Please enter your mother's name.";
    if (!form.dob) return "Please select your date of birth.";
    if (!form.gender) return "Please select your gender.";
    if (!form.college_name.trim()) return "Please select or enter your college/institute name.";
    if (!form.course.trim()) return "Please enter your course/qualification.";
    if (!form.passing_year.trim()) return "Please select or enter your passing year.";
    if (!form.address.trim()) return "Please enter your full address.";
    if (!form.pincode.trim()) return "Please enter your pincode.";
    if (!/^\d{10}$/.test(form.mobile.replace(/\D/g, "").slice(-10))) {
      return "Please enter a valid 10-digit mobile number.";
    }
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) {
      return "Please enter a valid email address.";
    }
    if (!resumeFile) return "Please upload your Resume (max 2 MB).";
    if (!photoFile) return "Please upload your Passport Photo (max 1 MB).";
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationErr = validate();
    if (validationErr) {
      setError(validationErr);
      return;
    }
    if (!selectedJob || !resumeFile || !photoFile) return;

    setSubmitting(true);
    try {
      setUploadProgress("Uploading Resume (1/2)...");
      const resume_url = await uploadToCloudinary(resumeFile);

      setUploadProgress("Uploading Passport Photo (2/2)...");
      const photo_url = await uploadToCloudinary(photoFile);

      setUploadProgress("Saving application details...");

      const res = await fetch("/api/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: selectedJob.id,
          user_id: user?.id || null,
          registered_email: user?.email || null,
          ...form,
          resume_url,
          photo_url,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit job application.");
      }

      if (data.mode === "free" || data.mode === "payment_link") {
        setSubmittedApp(data.application);
        setEmailStatus({
          sent: Boolean(data.emailSent),
          recipients: data.emailRecipients,
        });
        setUploadProgress(null);
        setSubmitting(false);
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
        });
        return;
      }

      // Gateway checkout flow
      if (data.mode === "gateway") {
        if (data.gateway === "razorpay") {
          if (typeof window === "undefined" || !(window as any).Razorpay) {
            throw new Error("Razorpay SDK not loaded. Please refresh and try again.");
          }
          const options = {
            key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
            amount: data.orderData.amount,
            currency: data.orderData.currency,
            name: "NLITedu Careers",
            description: `Application Fee - ${selectedJob.title}`,
            order_id: data.orderData.id,
            handler: function (response: any) {
              verifyGatewayPayment({
                orderId: data.orderId,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              });
            },
            prefill: {
              name: form.full_name,
              email: form.email,
              contact: form.mobile,
            },
            theme: { color: "#2563EB" },
          };
          const rzp = new (window as any).Razorpay(options);
          rzp.on("payment.failed", function (resp: any) {
            setError(`Payment Failed: ${resp.error?.description || "Transaction declined"}`);
            setSubmitting(false);
            setUploadProgress(null);
          });
          rzp.open();
          return;
        }

        // Cashfree checkout
        const cfInstance =
          cashfree ||
          (typeof window !== "undefined" && (window as any).Cashfree
            ? (window as any).Cashfree({
                mode: process.env.NEXT_PUBLIC_CASHFREE_MODE || "production",
              })
            : null);

        if (!cfInstance) {
          throw new Error("Cashfree payment SDK is still loading. Please try again.");
        }

        cfInstance.checkout({
          paymentSessionId: data.orderData.payment_session_id,
          returnUrl: `${window.location.origin}/jobs/apply?jobId=${selectedJob.id}&order_id=${data.orderId}`,
        });
      }
    } catch (err: any) {
      setError(err?.message || "Something went wrong while submitting your application.");
      setUploadProgress(null);
      setSubmitting(false);
    }
  };

  // Success View
  if (submittedApp) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-[140px] pb-20 px-4">
        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-8 text-white text-center">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4">
              <FaCheckCircle className="text-3xl" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Application Submitted Successfully!
            </h1>
            <p className="text-emerald-100 text-sm mt-2">
              Reference ID:{" "}
              <span className="font-mono font-bold text-white bg-black/20 px-3 py-1 rounded-lg">
                {submittedApp.application_number}
              </span>
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 flex items-start gap-3 text-sm text-blue-800 dark:text-blue-200">
              <FaEnvelope className="text-lg mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">
                  {emailStatus?.sent
                    ? "Confirmation Email Dispatched!"
                    : "Application Recorded!"}
                </p>
                <p className="text-xs mt-1 opacity-90">
                  {emailStatus?.sent
                    ? `Full application details have been sent to ${submittedApp.email}${
                        submittedApp.registered_email &&
                        submittedApp.registered_email.toLowerCase() !==
                          submittedApp.email.toLowerCase()
                          ? ` and ${submittedApp.registered_email}`
                          : ""
                      }.`
                    : `Your application is saved under ${submittedApp.application_number}. Please print or save this confirmation page for your records.`}
                </p>
              </div>
            </div>

            {/* Candidate Summary with Photo & Signature */}
            <div className="flex flex-col sm:flex-row justify-between gap-6 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div className="space-y-1.5 text-sm">
                <p className="text-xs font-bold uppercase text-slate-400">Position Applied</p>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {submittedApp.job_title}
                </h3>
                <p>
                  <span className="text-slate-500">Applicant:</span>{" "}
                  <strong>{submittedApp.full_name}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Father / Mother:</span>{" "}
                  {submittedApp.father_name} / {submittedApp.mother_name}
                </p>
                <p>
                  <span className="text-slate-500">DOB & Gender:</span> {submittedApp.dob} (
                  {submittedApp.gender})
                </p>
                <p>
                  <span className="text-slate-500">College & Course:</span>{" "}
                  {submittedApp.college_name} — {submittedApp.course}
                </p>
                <p>
                  <span className="text-slate-500">Mobile & Email:</span> {submittedApp.mobile} •{" "}
                  {submittedApp.email}
                </p>
                <p>
                  <span className="text-slate-500">Payment:</span>{" "}
                  <span className="font-bold text-emerald-600">
                    {submittedApp.payment_status}
                  </span>{" "}
                  {submittedApp.payment_id ? `(${submittedApp.payment_id})` : ""}
                </p>
              </div>

              <div className="flex sm:flex-col items-center gap-4 shrink-0">
                <img
                  src={submittedApp.photo_url}
                  alt="Candidate Photo"
                  className="w-24 h-28 object-cover rounded-xl border border-slate-300 dark:border-slate-600 bg-white"
                />
                {submittedApp.signature_url && (
                  <img
                    src={submittedApp.signature_url}
                    alt="Candidate Signature"
                    className="w-28 h-12 object-contain rounded-lg border border-slate-300 dark:border-slate-600 bg-white p-1"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-between items-center pt-2">
              <div className="flex flex-wrap gap-3">
                <a
                  href={submittedApp.resume_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-200"
                >
                  <FaFilePdf className="text-rose-500" /> View Uploaded Resume
                </a>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                >
                  <FaPrint /> Print Receipt
                </button>
              </div>

              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:underline"
              >
                ← Back to All Jobs
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-[140px] pb-20 px-4">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600"
          >
            <FaArrowLeft /> Back to Jobs Portal
          </Link>
          {user && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <FaUser className="text-blue-600" /> Registered Account:{" "}
              <span className="font-bold text-slate-900 dark:text-white">{user.email}</span>
            </div>
          )}
        </div>

        {/* Selected Job Banner Card */}
        {loadingJobs ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 mb-8 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto" />
          </div>
        ) : selectedJob ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden mb-8 flex flex-col md:flex-row">
            {selectedJob.thumbnail_url && (
              <div className="md:w-64 h-48 md:h-auto shrink-0 bg-slate-900">
                <img
                  src={selectedJob.thumbnail_url}
                  alt={selectedJob.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold">
                    {selectedJob.job_type}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      Number(selectedJob.application_fee) > 0
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                    }`}
                  >
                    {Number(selectedJob.application_fee) > 0
                      ? isFormComplete
                        ? `Application Fee: ₹${selectedJob.application_fee}`
                        : "Application Fee: ₹****"
                      : "Free Application"}
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {selectedJob.title}
                </h1>
                <p className="text-sm font-semibold text-slate-500 mt-1">
                  {selectedJob.company} • {selectedJob.location}
                  {selectedJob.salary ? ` • ${selectedJob.salary}` : ""}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 line-clamp-2">
                  {selectedJob.description}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                {selectedJob.document_url && (
                  <a
                    href={selectedJob.document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800 hover:bg-rose-100"
                  >
                    <FaFilePdf /> Official Notification PDF / Doc
                  </a>
                )}
                {selectedJob.payment_link && isFormComplete && (
                  <a
                    href={selectedJob.payment_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 text-xs font-bold border border-amber-200 dark:border-amber-800 hover:bg-amber-100"
                  >
                    <FaCreditCard /> Payment Link <FaExternalLinkAlt />
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-amber-200 dark:border-amber-800 mb-8 text-center">
            <FaBriefcase className="text-3xl text-amber-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              No Active Job Selected
            </h2>
            <p className="text-sm text-slate-500 mt-1 mb-4">
              Please select a job opening from the Jobs portal first.
            </p>
            <Link
              href="/jobs"
              className="inline-block px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold"
            >
              Browse Jobs
            </Link>
          </div>
        )}

        {/* Application Form */}
        {selectedJob && (
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-10 space-y-8"
          >
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Candidate Job Application Form
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  All fields marked with * are mandatory. Confirmation email will be sent to your email address.
                </p>
              </div>
              {jobs.length > 1 && (
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold outline-none dark:text-white"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} (
                      {Number(j.application_fee) > 0
                        ? isFormComplete && j.id === selectedJobId
                          ? `₹${j.application_fee}`
                          : "₹****"
                        : "Free"}
                      )
                    </option>
                  ))}
                </select>
              )}
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-semibold">
                ⚠️ {error}
              </div>
            )}

            {/* 1. Personal Details */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-4">
                1. Personal Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Candidate Full Name *
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter full name as per certificates"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Father&apos;s Name *
                  </label>
                  <input
                    type="text"
                    name="father_name"
                    value={form.father_name}
                    onChange={handleChange}
                    placeholder="Enter father's full name"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Mother&apos;s Name *
                  </label>
                  <input
                    type="text"
                    name="mother_name"
                    value={form.mother_name}
                    onChange={handleChange}
                    placeholder="Enter mother's full name"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Date of Birth (DOB) *
                    </label>
                    <input
                      type="date"
                      name="dob"
                      value={form.dob}
                      onChange={handleChange}
                      required
                      className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Gender *
                    </label>
                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                      required
                      className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Academic & Qualification */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-4">
                2. Academic / Course Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="relative" ref={collegeDropdownRef}>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    College / Institute Name *
                  </label>
                  <input
                    type="text"
                    value={collegeSearch}
                    onFocus={() => setShowCollegeDropdown(true)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCollegeSearch(val);
                      setShowCollegeDropdown(true);
                      if (val !== selectedListCollege) {
                        setSelectedListCollege("");
                        setForm((prev) => ({ ...prev, college_name: "" }));
                      }
                    }}
                    placeholder="Search or select your college..."
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />

                  {showCollegeDropdown && (
                    <div className="absolute z-30 mt-1.5 w-full max-h-60 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl">
                      {filteredColleges.length > 0 ? (
                        filteredColleges.map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => {
                              setSelectedListCollege(col);
                              setCollegeSearch(col);
                              setShowCollegeDropdown(false);
                              if (col.startsWith("OTHER")) {
                                setForm((prev) => ({ ...prev, college_name: "" }));
                              } else {
                                setForm((prev) => ({ ...prev, college_name: col }));
                              }
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 dark:hover:bg-slate-800 transition ${
                              col.startsWith("OTHER")
                                ? "font-bold text-blue-600 dark:text-blue-400 border-t border-slate-100 dark:border-slate-800"
                                : "text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            {col}
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-xs text-slate-500 flex items-center justify-between gap-2">
                          <span>No matching college found.</span>
                          <button
                            type="button"
                            onClick={() => {
                              const otherOpt = "OTHER (in case college name not listed)";
                              setSelectedListCollege(otherOpt);
                              setCollegeSearch(otherOpt);
                              setShowCollegeDropdown(false);
                              setForm((prev) => ({ ...prev, college_name: "" }));
                            }}
                            className="font-bold text-blue-600 hover:underline"
                          >
                            Select OTHER
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedListCollege.startsWith("OTHER") && (
                    <div className="mt-2.5">
                      <input
                        type="text"
                        name="college_name"
                        value={form.college_name}
                        onChange={handleChange}
                        placeholder="Enter your College / Institute full name *"
                        required
                        className="w-full p-3.5 rounded-xl bg-blue-50/40 dark:bg-slate-800 border border-blue-300 dark:border-blue-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                      />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Course / Degree *
                  </label>
                  <input
                    type="text"
                    name="course"
                    value={form.course}
                    onChange={handleChange}
                    placeholder="e.g. Diploma, B.Tech, BCA, MCA, B.Sc, ITI"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Branch / Specialization
                  </label>
                  <input
                    type="text"
                    name="branch"
                    value={form.branch}
                    onChange={handleChange}
                    placeholder="e.g. Civil Engineering, CSE, Mechanical"
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Passing Year *
                  </label>
                  <select
                    value={passingYearSelect}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPassingYearSelect(val);
                      if (val === "Other") {
                        setForm((prev) => ({ ...prev, passing_year: customPassingYear }));
                      } else {
                        setCustomPassingYear("");
                        setForm((prev) => ({ ...prev, passing_year: val }));
                      }
                    }}
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  >
                    <option value="">-- Select Passing Year --</option>
                    {PASSING_YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                    <option value="Other">Other (Mention Passing Year)</option>
                  </select>

                  {passingYearSelect === "Other" && (
                    <div className="mt-2.5">
                      <input
                        type="text"
                        value={customPassingYear}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomPassingYear(val);
                          setForm((prev) => ({ ...prev, passing_year: val }));
                        }}
                        placeholder="Mention passing year (e.g. 2017, 2028) *"
                        required
                        className="w-full p-3.5 rounded-xl bg-blue-50/40 dark:bg-slate-800 border border-blue-300 dark:border-blue-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Contact & Address Details */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-4">
                3. Contact & Address Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    name="mobile"
                    value={form.mobile}
                    onChange={handleChange}
                    placeholder="10-digit mobile / WhatsApp number"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Confirmation & admit/interview details sent here"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Full Correspondence Address *
                  </label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    rows={2}
                    placeholder="House/Street, Village/Mohalla, Post, Police Station, District"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    State *
                  </label>
                  <select
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder="6-digit PIN code"
                    required
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Skills / Prior Experience (Optional)
                  </label>
                  <textarea
                    name="skills_experience"
                    value={form.skills_experience}
                    onChange={handleChange}
                    rows={2}
                    placeholder="Mention technical skills, software proficiency, internships, or experience..."
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* 4. Documents Upload */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-4">
                4. Upload Documents (Resume & Photo)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Resume <= 2 MB */}
                <div className="p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40">
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-2">
                    <FaFileUpload className="text-blue-600" /> Resume / CV *
                  </label>
                  <p className="text-[11px] text-slate-500 mb-3">PDF, DOC, DOCX • Max 2 MB</p>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleResumeChange}
                    required
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {resumeFile && (
                    <p className="mt-2 text-xs font-semibold text-emerald-600 truncate">
                      ✓ {resumeFile.name} ({(resumeFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </p>
                  )}
                </div>

                {/* Photo <= 1 MB */}
                <div className="p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40">
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-2">
                    <FaImage className="text-blue-600" /> Passport Photo *
                  </label>
                  <p className="text-[11px] text-slate-500 mb-3">JPG, PNG, WEBP • Max 1 MB</p>
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    required
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {photoPreview && (
                    <div className="mt-3 flex items-center gap-3">
                      <img
                        src={photoPreview}
                        alt="Photo preview"
                        className="w-14 h-16 object-cover rounded-lg border border-slate-300"
                      />
                      <span className="text-xs font-semibold text-emerald-600">
                        ✓ {(photoFile!.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 5. Payment / Final Submit Section */}
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FaCreditCard className="text-blue-600" /> Application Fee & Final Submission
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    {Number(selectedJob.application_fee) > 0 && !isFormComplete
                      ? "Fill all required form details and upload Resume & Photo above to view the application fee and proceed to payment."
                      : selectedJob.payment_link
                      ? "Complete the payment using the Pay button below, enter your transaction reference ID, and click Final Submit."
                      : Number(selectedJob.application_fee) > 0
                      ? `Application fee of ₹${selectedJob.application_fee} will be processed securely via payment gateway.`
                      : "This job requires zero application fee. Click Submit Application to complete."}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span className="text-xs font-bold uppercase text-slate-400 block">Total Fee</span>
                  <span className="text-2xl font-black text-slate-900 dark:text-white">
                    {Number(selectedJob.application_fee) > 0
                      ? isFormComplete
                        ? `₹${selectedJob.application_fee}`
                        : "₹****"
                      : "FREE"}
                  </span>
                </div>
              </div>

              {selectedJob.payment_link && isFormComplete && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                  <div>
                    <a
                      href={selectedJob.payment_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-sm shadow-md transition"
                    >
                      <FaCreditCard /> Pay ₹{selectedJob.application_fee > 0 ? selectedJob.application_fee : ""} via Payment Link <FaExternalLinkAlt />
                    </a>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Payment Transaction / UTR Reference ID
                    </label>
                    <input
                      type="text"
                      name="payment_reference"
                      value={form.payment_reference}
                      onChange={handleChange}
                      placeholder="Enter UTR / Payment ID after paying"
                      className="w-full p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-blue-600 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {uploadProgress && (
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-3">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                  {uploadProgress}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !isFormComplete}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-base shadow-lg shadow-blue-600/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {submitting
                  ? "Processing..."
                  : !isFormComplete
                  ? Number(selectedJob.application_fee) > 0
                    ? "Fill All Details to View Fee & Pay (₹****)"
                    : "Fill All Details to Submit Application"
                  : selectedJob.payment_link
                  ? "Final Submit Job Application"
                  : Number(selectedJob.application_fee) > 0
                  ? `Pay ₹${selectedJob.application_fee} & Submit Application`
                  : "Submit Final Job Application"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

export default function JobApplyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      }
    >
      <JobApplyContent />
    </Suspense>
  );
}
