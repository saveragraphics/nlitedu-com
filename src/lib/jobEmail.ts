import nodemailer from "nodemailer";
import { JobApplication, JobPosting } from "@/types/job";

function escapeHtml(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return "N/A";
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendJobApplicationConfirmationEmail(
  application: JobApplication,
  job?: Partial<JobPosting> | null
): Promise<{ sent: boolean; recipients: string[]; error?: string }> {
  const smtpHost = (process.env.SMTP_HOST || "").replace(/^["']|["']$/g, "");
  const smtpPort = Number(process.env.SMTP_PORT) || 465;
  const smtpUser = (process.env.SMTP_USER || "").replace(/^["']|["']$/g, "");
  const smtpPass = (process.env.SMTP_PASS || "").replace(/^["']|["']$/g, "");
  const adminEmail = (process.env.ADMIN_EMAIL || smtpUser || "info@nlitedu.com").replace(
    /^["']|["']$/g,
    ""
  );

  if (!smtpHost || !smtpUser || !smtpPass) {
    return {
      sent: false,
      recipients: [],
      error: "SMTP credentials not configured",
    };
  }

  // Send to form email AND registered email (deduplicated)
  const recipientSet = new Set<string>();
  if (application.email && application.email.trim()) {
    recipientSet.add(application.email.trim().toLowerCase());
  }
  if (application.registered_email && application.registered_email.trim()) {
    recipientSet.add(application.registered_email.trim().toLowerCase());
  }

  const recipients = Array.from(recipientSet);
  if (recipients.length === 0) {
    return { sent: false, recipients: [], error: "No recipient email found" };
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  const paymentBadgeColor =
    application.payment_status === "PAID" || application.payment_status === "FREE"
      ? "#10b981"
      : application.payment_status === "LINK_SUBMITTED"
      ? "#2563eb"
      : "#f59e0b";

  const paymentLabel =
    application.payment_status === "FREE"
      ? "Free Application (No Fee)"
      : application.payment_status === "PAID"
      ? `Paid (₹${application.payment_amount || application.application_fee || 0})`
      : application.payment_status === "LINK_SUBMITTED"
      ? `Submitted via Payment Link (Ref: ${application.payment_id || "N/A"})`
      : application.payment_status || "Pending";

  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { margin: 0; padding: 0; background-color: #f3f4f6; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; }
        .container { max-width: 640px; margin: 32px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%); padding: 36px 24px; text-align: center; color: #ffffff; }
        .logo-pill { display: inline-block; background: #ffffff; color: #2563eb; font-weight: 800; font-size: 18px; letter-spacing: 1px; padding: 6px 16px; border-radius: 999px; margin-bottom: 14px; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 800; }
        .header p { margin: 8px 0 0; font-size: 13px; color: #bfdbfe; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 600; }
        .content { padding: 32px 28px; }
        .app-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; }
        .app-box-label { font-size: 11px; text-transform: uppercase; color: #1d4ed8; font-weight: 700; letter-spacing: 1px; }
        .app-box-id { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 4px; font-family: monospace; }
        .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin: 22px 0 12px; }
        table.details { width: 100%; border-collapse: collapse; font-size: 13.5px; }
        table.details td { padding: 7px 4px; vertical-align: top; border-bottom: 1px solid #f1f5f9; }
        table.details td.label { width: 42%; font-weight: 600; color: #64748b; }
        table.details td.value { width: 58%; font-weight: 600; color: #0f172a; word-break: break-word; }
        .doc-links { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
        .doc-btn { display: inline-block; padding: 8px 14px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; color: #1d4ed8 !important; font-size: 12px; font-weight: 700; text-decoration: none; margin-right: 8px; margin-bottom: 8px; }
        .footer { background: #f8fafc; padding: 20px 24px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo-pill">NLITedu</div>
          <h1>Job Application Submitted</h1>
          <p>Official Application Confirmation</p>
        </div>
        <div class="content">
          <p style="font-size: 15px; margin-top: 0;">Dear <strong>${escapeHtml(application.full_name)}</strong>,</p>
          <p style="font-size: 14px; line-height: 1.6; color: #475569;">
            Thank you for applying for <strong>${escapeHtml(application.job_title)}</strong>${job?.company ? ` at <strong>${escapeHtml(job.company)}</strong>` : ""}. Your final job application and uploaded documents have been successfully received.
          </p>

          <div class="app-box">
            <div class="app-box-label">Application Reference Number</div>
            <div class="app-box-id">${escapeHtml(application.application_number)}</div>
            <div style="margin-top: 8px; font-size: 13px; color: #334155;">
              <strong>Position:</strong> ${escapeHtml(application.job_title)} &nbsp;|&nbsp;
              <strong>Payment:</strong> <span style="color: ${paymentBadgeColor}; font-weight: 700;">${escapeHtml(paymentLabel)}</span>
            </div>
          </div>

          <div class="section-title">Candidate Personal Details</div>
          <table class="details">
            <tr><td class="label">Full Name</td><td class="value">${escapeHtml(application.full_name)}</td></tr>
            <tr><td class="label">Father's Name</td><td class="value">${escapeHtml(application.father_name)}</td></tr>
            <tr><td class="label">Mother's Name</td><td class="value">${escapeHtml(application.mother_name)}</td></tr>
            <tr><td class="label">Date of Birth</td><td class="value">${escapeHtml(application.dob)}</td></tr>
            <tr><td class="label">Gender</td><td class="value">${escapeHtml(application.gender || "N/A")}</td></tr>
          </table>

          <div class="section-title">Academic & Contact Details</div>
          <table class="details">
            <tr><td class="label">College / Institute</td><td class="value">${escapeHtml(application.college_name)}</td></tr>
            <tr><td class="label">Course / Qualification</td><td class="value">${escapeHtml(application.course)}${application.branch ? ` (${escapeHtml(application.branch)})` : ""}</td></tr>
            <tr><td class="label">Passing Year / Sem</td><td class="value">${escapeHtml(application.passing_year || "N/A")}</td></tr>
            <tr><td class="label">Mobile Number</td><td class="value">${escapeHtml(application.mobile)}</td></tr>
            <tr><td class="label">Form Email</td><td class="value">${escapeHtml(application.email)}</td></tr>
            ${
              application.registered_email
                ? `<tr><td class="label">Registered Email</td><td class="value">${escapeHtml(application.registered_email)}</td></tr>`
                : ""
            }
            <tr><td class="label">Address</td><td class="value">${escapeHtml(application.address)}${application.state ? `, ${escapeHtml(application.state)}` : ""}${application.pincode ? ` - ${escapeHtml(application.pincode)}` : ""}</td></tr>
            ${
              application.skills_experience
                ? `<tr><td class="label">Skills / Experience</td><td class="value">${escapeHtml(application.skills_experience)}</td></tr>`
                : ""
            }
          </table>

          <div class="section-title">Payment & Uploaded Documents</div>
          <table class="details">
            <tr><td class="label">Transaction / Ref ID</td><td class="value">${escapeHtml(application.payment_id || "N/A")}</td></tr>
            <tr><td class="label">Payment Status</td><td class="value" style="color: ${paymentBadgeColor};">${escapeHtml(paymentLabel)}</td></tr>
          </table>

          <div class="doc-links">
            ${application.resume_url ? `<a href="${escapeHtml(application.resume_url)}" class="doc-btn" target="_blank">📄 View Resume</a>` : ""}
            ${application.photo_url ? `<a href="${escapeHtml(application.photo_url)}" class="doc-btn" target="_blank">🖼️ View Photo</a>` : ""}
            ${application.signature_url ? `<a href="${escapeHtml(application.signature_url)}" class="doc-btn" target="_blank">✍️ View Signature</a>` : ""}
          </div>

          <p style="font-size: 13px; color: #64748b; margin-top: 24px; line-height: 1.6;">
            Please keep your Application Reference Number <strong>${escapeHtml(application.application_number)}</strong> for future correspondence. Our recruitment team will review your application and contact you if shortlisted.
          </p>
        </div>
        <div class="footer">
          <p style="margin: 0 0 6px;">&copy; ${new Date().getFullYear()} NLIT EDU (OPC) PVT. LTD. All rights reserved.</p>
          <p style="margin: 0;">For queries, reach out to <a href="mailto:info@nlitedu.com" style="color: #2563eb;">info@nlitedu.com</a></p>
          <p style="margin-top: 12px; font-size: 10px; color: #94a3b8;">Email sent by <a href="https://saveragraphics.com" target="_blank" rel="noopener noreferrer" style="color: #64748b; font-weight: 600; text-decoration: underline;">Savera Graphics</a> email system</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await transporter.sendMail({
      from: `"NLITedu Careers" <${smtpUser}>`,
      to: recipients.join(", "),
      subject: `✅ Job Application Confirmed: ${application.job_title} (${application.application_number})`,
      html: htmlBody,
    });

    if (adminEmail && !recipients.includes(adminEmail.toLowerCase())) {
      await transporter.sendMail({
        from: `"NLITedu Careers" <${smtpUser}>`,
        to: adminEmail,
        subject: `📋 New Job Application: ${application.full_name} for ${application.job_title} (${application.application_number})`,
        html: htmlBody,
      });
    }

    return { sent: true, recipients };
  } catch (err: any) {
    console.error("Failed to send job application confirmation email:", err);
    return {
      sent: false,
      recipients,
      error: err?.message || "SMTP send error",
    };
  }
}
