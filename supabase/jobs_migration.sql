-- ============================================================
-- Jobs & Job Applications Schema Migration
-- Safe to run multiple times (idempotent)
-- ============================================================

-- 1. Create `jobs` table
CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT,
  company TEXT DEFAULT 'NLITedu',
  location TEXT DEFAULT 'Muzaffarpur, Bihar / Remote',
  job_type TEXT DEFAULT 'Full-Time',
  salary TEXT,
  description TEXT NOT NULL,
  thumbnail_url TEXT,
  document_url TEXT,
  apply_link TEXT,
  payment_link TEXT,
  application_fee INTEGER DEFAULT 0,
  last_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create `job_applications` table
CREATE TABLE IF NOT EXISTS public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_number TEXT UNIQUE NOT NULL,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  job_title TEXT NOT NULL,
  user_id UUID,
  registered_email TEXT,
  full_name TEXT NOT NULL,
  father_name TEXT NOT NULL,
  mother_name TEXT NOT NULL,
  dob TEXT NOT NULL,
  gender TEXT,
  college_name TEXT NOT NULL,
  course TEXT NOT NULL,
  branch TEXT,
  passing_year TEXT,
  address TEXT NOT NULL,
  state TEXT,
  pincode TEXT,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  skills_experience TEXT,
  resume_url TEXT NOT NULL,
  photo_url TEXT NOT NULL,
  signature_url TEXT NOT NULL,
  application_fee NUMERIC DEFAULT 0,
  payment_status TEXT DEFAULT 'PENDING',
  payment_id TEXT,
  payment_amount NUMERIC DEFAULT 0,
  payment_method TEXT,
  payment_time TIMESTAMPTZ,
  confirmation_email_sent BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'SUBMITTED',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_jobs_is_active ON public.jobs(is_active);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON public.jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_applications_job_id ON public.job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_payment_id ON public.job_applications(payment_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_email ON public.job_applications(email);
CREATE INDEX IF NOT EXISTS idx_job_applications_created_at ON public.job_applications(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

-- Policies for `jobs`
DROP POLICY IF EXISTS "Public can view jobs" ON public.jobs;
CREATE POLICY "Public can view jobs"
  ON public.jobs FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin can insert jobs" ON public.jobs;
CREATE POLICY "Admin can insert jobs"
  ON public.jobs FOR INSERT
  WITH CHECK ((auth.jwt() ->> 'email') = 'info@nlitedu.com');

DROP POLICY IF EXISTS "Admin can update jobs" ON public.jobs;
CREATE POLICY "Admin can update jobs"
  ON public.jobs FOR UPDATE
  USING ((auth.jwt() ->> 'email') = 'info@nlitedu.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'info@nlitedu.com');

DROP POLICY IF EXISTS "Admin can delete jobs" ON public.jobs;
CREATE POLICY "Admin can delete jobs"
  ON public.jobs FOR DELETE
  USING ((auth.jwt() ->> 'email') = 'info@nlitedu.com');

-- Policies for `job_applications`
DROP POLICY IF EXISTS "Anyone can submit job application" ON public.job_applications;
CREATE POLICY "Anyone can submit job application"
  ON public.job_applications FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Applicants and admin can view job applications" ON public.job_applications;
CREATE POLICY "Applicants and admin can view job applications"
  ON public.job_applications FOR SELECT
  USING (
    user_id = auth.uid()
    OR email = (auth.jwt() ->> 'email')
    OR registered_email = (auth.jwt() ->> 'email')
    OR (auth.jwt() ->> 'email') = 'info@nlitedu.com'
  );

DROP POLICY IF EXISTS "Admin can update job applications" ON public.job_applications;
CREATE POLICY "Admin can update job applications"
  ON public.job_applications FOR UPDATE
  USING ((auth.jwt() ->> 'email') = 'info@nlitedu.com');

DROP POLICY IF EXISTS "Admin can delete job applications" ON public.job_applications;
CREATE POLICY "Admin can delete job applications"
  ON public.job_applications FOR DELETE
  USING ((auth.jwt() ->> 'email') = 'info@nlitedu.com');
