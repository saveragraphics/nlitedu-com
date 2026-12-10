import { NextResponse } from "next/server";
import { getSupabaseAdmin, verifyAdminRequest } from "@/lib/supabaseAdmin";
import { sendJobApplicationConfirmationEmail } from "@/lib/jobEmail";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const isAdmin = await verifyAdminRequest(req);
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const [jobsRes, appsRes] = await Promise.all([
      supabase.from("jobs").select("*").order("created_at", { ascending: false }),
      supabase
        .from("job_applications")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (jobsRes.error) {
      return NextResponse.json({ error: jobsRes.error.message }, { status: 500 });
    }
    if (appsRes.error) {
      return NextResponse.json({ error: appsRes.error.message }, { status: 500 });
    }

    return NextResponse.json({
      jobs: jobsRes.data || [],
      applications: appsRes.data || [],
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const isAdmin = await verifyAdminRequest(req);
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      id,
      title,
      company,
      location,
      job_type,
      salary,
      description,
      thumbnail_url,
      document_url,
      apply_link,
      payment_link,
      application_fee,
      last_date,
      is_active,
    } = body;

    if (!title?.trim() || !description?.trim()) {
      return NextResponse.json(
        { error: "Job title and description are required." },
        { status: 400 }
      );
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const payload = {
      title: title.trim(),
      slug,
      company: company?.trim() || "NLITedu",
      location: location?.trim() || "Muzaffarpur, Bihar / Remote",
      job_type: job_type || "Full-Time",
      salary: salary?.trim() || null,
      description: description.trim(),
      thumbnail_url: thumbnail_url?.trim() || null,
      document_url: document_url?.trim() || null,
      apply_link: apply_link?.trim() || null,
      payment_link: payment_link?.trim() || null,
      application_fee: Number(application_fee) || 0,
      last_date: last_date || null,
      is_active: is_active !== undefined ? Boolean(is_active) : true,
      updated_at: new Date().toISOString(),
    };

    const supabase = getSupabaseAdmin();

    if (id) {
      const { data, error } = await supabase
        .from("jobs")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ job: data });
    } else {
      const { data, error } = await supabase
        .from("jobs")
        .insert([payload])
        .select()
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ job: data });
    }
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to save job" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const isAdmin = await verifyAdminRequest(req);
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { entity, id, action, status, payment_status, is_active } = body;
    const supabase = getSupabaseAdmin();

    if (entity === "job") {
      const { data, error } = await supabase
        .from("jobs")
        .update({ is_active: Boolean(is_active), updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ job: data });
    }

    if (entity === "application") {
      if (action === "resend_email") {
        const { data: app, error: fetchErr } = await supabase
          .from("job_applications")
          .select("*")
          .eq("id", id)
          .single();

        if (fetchErr || !app) {
          return NextResponse.json({ error: "Application not found" }, { status: 404 });
        }

        let jobData = null;
        if (app.job_id) {
          const { data: j } = await supabase
            .from("jobs")
            .select("*")
            .eq("id", app.job_id)
            .maybeSingle();
          jobData = j;
        }

        const emailRes = await sendJobApplicationConfirmationEmail(app, jobData);
        if (!emailRes.sent) {
          return NextResponse.json(
            { error: emailRes.error || "Failed to send email" },
            { status: 500 }
          );
        }

        await supabase
          .from("job_applications")
          .update({ confirmation_email_sent: true })
          .eq("id", id);

        return NextResponse.json({ success: true, recipients: emailRes.recipients });
      }

      const updateFields: Record<string, any> = {};
      if (status) updateFields.status = status;
      if (payment_status) updateFields.payment_status = payment_status;

      const { data, error } = await supabase
        .from("job_applications")
        .update(updateFields)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ application: data });
    }

    return NextResponse.json({ error: "Invalid entity" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const isAdmin = await verifyAdminRequest(req);
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get("entity");
    const id = searchParams.get("id");

    if (!entity || !id) {
      return NextResponse.json({ error: "Missing entity or id" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const table = entity === "job" ? "jobs" : "job_applications";
    const { error } = await supabase.from(table).delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Delete failed" },
      { status: 500 }
    );
  }
}
