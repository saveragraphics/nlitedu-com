export interface JobPosting {
  id: string;
  title: string;
  slug?: string | null;
  company: string;
  location: string;
  job_type: string;
  salary?: string | null;
  description: string;
  thumbnail_url?: string | null;
  document_url?: string | null;
  apply_link?: string | null;
  payment_link?: string | null;
  application_fee: number;
  last_date?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface JobApplication {
  id: string;
  application_number: string;
  job_id?: string | null;
  job_title: string;
  user_id?: string | null;
  registered_email?: string | null;
  full_name: string;
  father_name: string;
  mother_name: string;
  dob: string;
  gender?: string | null;
  college_name: string;
  course: string;
  branch?: string | null;
  passing_year?: string | null;
  address: string;
  state?: string | null;
  pincode?: string | null;
  mobile: string;
  email: string;
  skills_experience?: string | null;
  resume_url: string;
  photo_url: string;
  signature_url: string;
  application_fee: number;
  payment_status: "FREE" | "PENDING" | "PAID" | "LINK_SUBMITTED" | string;
  payment_id?: string | null;
  payment_amount?: number | null;
  payment_method?: string | null;
  payment_time?: string | null;
  confirmation_email_sent?: boolean;
  status: "SUBMITTED" | "UNDER_REVIEW" | "SHORTLISTED" | "REJECTED" | "PENDING" | string;
  created_at?: string;
}
