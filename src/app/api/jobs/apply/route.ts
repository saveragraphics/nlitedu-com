import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendJobApplicationConfirmationEmail } from "@/lib/jobEmail";

const CASHFREE_MODES = {
  sandbox: "https://sandbox.cashfree.com/pg/orders",
  production: "https://api.cashfree.com/pg/orders",
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      job_id,
      user_id,
      registered_email,
      full_name,
      father_name,
      mother_name,
      dob,
      gender,
      college_name,
      course,
      branch,
      passing_year,
      address,
      state,
      pincode,
      mobile,
      email,
      skills_experience,
      resume_url,
      photo_url,
      signature_url,
      payment_reference,
    } = body;

    // 1. Validate required fields
    const requiredFields: Array<[string, string]> = [
      [job_id, "Job selection"],
      [full_name, "Full Name"],
      [father_name, "Father's Name"],
      [mother_name, "Mother's Name"],
      [dob, "Date of Birth"],
      [college_name, "College Name"],
      [course, "Course"],
      [address, "Address"],
      [mobile, "Mobile Number"],
      [email, "Email Address"],
      [resume_url, "Resume"],
      [photo_url, "Photo"],
    ];

    for (const [val, label] of requiredFields) {
      if (!val || !String(val).trim()) {
        return NextResponse.json(
          { error: `${label} is required.` },
          { status: 400 }
        );
      }
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // 2. Fetch job record
    const { data: job, error: jobErr } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", job_id)
      .single();

    if (jobErr || !job) {
      return NextResponse.json(
        { error: "Selected job posting was not found." },
        { status: 404 }
      );
    }

    if (!job.is_active) {
      return NextResponse.json(
        { error: "Applications for this job are currently closed." },
        { status: 400 }
      );
    }

    const applicationFee = Number(job.application_fee) || 0;
    const hasCustomPaymentLink = Boolean(job.payment_link && job.payment_link.trim());
    const applicationNumber = `NLIT-JOB-${new Date().getFullYear()}-${Date.now()
      .toString()
      .slice(-6)}${Math.floor(10 + Math.random() * 90)}`;

    // Determine flow:
    // A) Free (fee <= 0 and no custom payment_link)
    // B) Custom external payment_link provided by admin
    // C) Built-in gateway checkout (fee > 0 and no custom payment_link)

    if (applicationFee <= 0 && !hasCustomPaymentLink) {
      const { data: inserted, error: insertErr } = await supabase
        .from("job_applications")
        .insert([
          {
            application_number: applicationNumber,
            job_id: job.id,
            job_title: job.title,
            user_id: user_id || null,
            registered_email: registered_email || null,
            full_name: full_name.trim(),
            father_name: father_name.trim(),
            mother_name: mother_name.trim(),
            dob: dob.trim(),
            gender: gender || null,
            college_name: college_name.trim(),
            course: course.trim(),
            branch: branch?.trim() || null,
            passing_year: passing_year?.trim() || null,
            address: address.trim(),
            state: state?.trim() || null,
            pincode: pincode?.trim() || null,
            mobile: mobile.trim(),
            email: email.trim(),
            skills_experience: skills_experience?.trim() || null,
            resume_url,
            photo_url,
            signature_url: signature_url || "",
            application_fee: 0,
            payment_status: "FREE",
            payment_id: "FREE_APPLICATION",
            payment_amount: 0,
            payment_method: "free",
            payment_time: new Date().toISOString(),
            status: "SUBMITTED",
          },
        ])
        .select()
        .single();

      if (insertErr || !inserted) {
        return NextResponse.json(
          { error: insertErr?.message || "Failed to save application." },
          { status: 500 }
        );
      }

      const emailRes = await sendJobApplicationConfirmationEmail(inserted, job);
      if (emailRes.sent) {
        await supabase
          .from("job_applications")
          .update({ confirmation_email_sent: true })
          .eq("id", inserted.id);
      }

      return NextResponse.json({
        success: true,
        mode: "free",
        application: inserted,
        emailSent: emailRes.sent,
        emailRecipients: emailRes.recipients,
      });
    }

    if (hasCustomPaymentLink) {
      const refId = payment_reference?.trim();
      const { data: inserted, error: insertErr } = await supabase
        .from("job_applications")
        .insert([
          {
            application_number: applicationNumber,
            job_id: job.id,
            job_title: job.title,
            user_id: user_id || null,
            registered_email: registered_email || null,
            full_name: full_name.trim(),
            father_name: father_name.trim(),
            mother_name: mother_name.trim(),
            dob: dob.trim(),
            gender: gender || null,
            college_name: college_name.trim(),
            course: course.trim(),
            branch: branch?.trim() || null,
            passing_year: passing_year?.trim() || null,
            address: address.trim(),
            state: state?.trim() || null,
            pincode: pincode?.trim() || null,
            mobile: mobile.trim(),
            email: email.trim(),
            skills_experience: skills_experience?.trim() || null,
            resume_url,
            photo_url,
            signature_url: signature_url || "",
            application_fee: applicationFee,
            payment_status: refId ? "LINK_SUBMITTED" : "PENDING",
            payment_id: refId || "PAYMENT_LINK",
            payment_amount: applicationFee,
            payment_method: "payment_link",
            payment_time: refId ? new Date().toISOString() : null,
            status: "SUBMITTED",
          },
        ])
        .select()
        .single();

      if (insertErr || !inserted) {
        return NextResponse.json(
          { error: insertErr?.message || "Failed to save application." },
          { status: 500 }
        );
      }

      const emailRes = await sendJobApplicationConfirmationEmail(inserted, job);
      if (emailRes.sent) {
        await supabase
          .from("job_applications")
          .update({ confirmation_email_sent: true })
          .eq("id", inserted.id);
      }

      return NextResponse.json({
        success: true,
        mode: "payment_link",
        application: inserted,
        emailSent: emailRes.sent,
        emailRecipients: emailRes.recipients,
      });
    }

    // Case C: Integrated Payment Gateway (Cashfree or Razorpay)
    const activeGateway = process.env.NEXT_PUBLIC_ACTIVE_PAYMENT_GATEWAY || "cashfree";
    const orderIdPrefix = activeGateway === "razorpay" ? "NLIT_JOB_RZP_" : "NLIT_JOB_";
    const orderId = `${orderIdPrefix}${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    const { data: pendingApp, error: pendingErr } = await supabase
      .from("job_applications")
      .insert([
        {
          application_number: applicationNumber,
          job_id: job.id,
          job_title: job.title,
          user_id: user_id || null,
          registered_email: registered_email || null,
          full_name: full_name.trim(),
          father_name: father_name.trim(),
          mother_name: mother_name.trim(),
          dob: dob.trim(),
          gender: gender || null,
          college_name: college_name.trim(),
          course: course.trim(),
          branch: branch?.trim() || null,
          passing_year: passing_year?.trim() || null,
          address: address.trim(),
          state: state?.trim() || null,
          pincode: pincode?.trim() || null,
          mobile: mobile.trim(),
          email: email.trim(),
          skills_experience: skills_experience?.trim() || null,
          resume_url,
          photo_url,
          signature_url: signature_url || "",
          application_fee: applicationFee,
          payment_status: "PENDING",
          payment_id: orderId,
          payment_amount: applicationFee,
          payment_method: activeGateway,
          status: "PENDING",
        },
      ])
      .select()
      .single();

    if (pendingErr || !pendingApp) {
      return NextResponse.json(
        { error: pendingErr?.message || "Could not initialize application." },
        { status: 500 }
      );
    }

    const origin =
      req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "https://www.nlitedu.com";

    if (activeGateway === "razorpay") {
      const fnUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-razorpay-order`;
      const fnRes = await fetch(fnUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
        },
        body: JSON.stringify({
          amount: applicationFee,
          order_id: orderId,
          customer_id: email.replace(/[^a-zA-Z0-9]/g, "_"),
          customer_email: email.trim(),
          customer_phone: mobile.trim(),
        }),
      });

      const orderData = await fnRes.json();
      if (!fnRes.ok || !orderData?.id) {
        return NextResponse.json(
          { error: orderData?.error || "Failed to create Razorpay order" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        mode: "gateway",
        gateway: "razorpay",
        orderId,
        orderData,
        application: pendingApp,
      });
    }

    // Cashfree order creation
    const cfMode = (process.env.NEXT_PUBLIC_CASHFREE_MODE || "production").replace(
      /^["']|["']$/g,
      ""
    );
    const appId = (
      process.env.CASHFREE_APP_ID ||
      process.env.NEXT_PUBLIC_CASHFREE_APP_ID ||
      ""
    ).replace(/^["']|["']$/g, "");
    const secretKey = (process.env.CASHFREE_SECRET_KEY || "").replace(/^["']|["']$/g, "");

    let orderData: any = null;

    if (appId && secretKey) {
      const cfRes = await fetch(
        CASHFREE_MODES[cfMode as keyof typeof CASHFREE_MODES] || CASHFREE_MODES.production,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-version": "2023-08-01",
            "x-client-id": appId,
            "x-client-secret": secretKey,
          },
          body: JSON.stringify({
            order_amount: applicationFee,
            order_currency: "INR",
            order_id: orderId,
            customer_details: {
              customer_id: email.replace(/[^a-zA-Z0-9]/g, "_"),
              customer_email: email.trim(),
              customer_phone: mobile.trim(),
            },
            order_meta: {
              return_url: `${origin}/jobs/apply?jobId=${job.id}&order_id=${orderId}`,
            },
          }),
        }
      );
      if (cfRes.ok) {
        orderData = await cfRes.json();
      } else {
        const errText = await cfRes.text();
        console.warn("Direct Cashfree order creation failed, trying edge function:", errText);
      }
    }

    if (!orderData?.payment_session_id) {
      const fnUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-cashfree-order`;
      const fnRes = await fetch(fnUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
        },
        body: JSON.stringify({
          amount: applicationFee,
          order_id: orderId,
          customer_id: email.replace(/[^a-zA-Z0-9]/g, "_"),
          customer_email: email.trim(),
          customer_phone: mobile.trim(),
        }),
      });
      orderData = await fnRes.json();
      if (!fnRes.ok || !orderData?.payment_session_id) {
        return NextResponse.json(
          { error: orderData?.error || "Failed to initialize Cashfree payment session." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      mode: "gateway",
      gateway: "cashfree",
      orderId,
      orderData,
      application: pendingApp,
    });
  } catch (err: any) {
    console.error("Job application submit error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
