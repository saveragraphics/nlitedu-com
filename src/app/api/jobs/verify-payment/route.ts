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
    const { orderId, razorpay_payment_id, razorpay_order_id, razorpay_signature } = body;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // 1. Check existing application record
    const { data: appRecord, error: fetchErr } = await supabase
      .from("job_applications")
      .select("*")
      .eq("payment_id", orderId)
      .maybeSingle();

    if (fetchErr || !appRecord) {
      return NextResponse.json(
        { error: "Application record not found for this payment ID." },
        { status: 404 }
      );
    }

    let jobData = null;
    if (appRecord.job_id) {
      const { data: j } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", appRecord.job_id)
        .maybeSingle();
      jobData = j;
    }

    // Already paid
    if (appRecord.payment_status === "PAID") {
      let emailSent = Boolean(appRecord.confirmation_email_sent);
      if (!emailSent) {
        const emailRes = await sendJobApplicationConfirmationEmail(appRecord, jobData);
        if (emailRes.sent) {
          emailSent = true;
          await supabase
            .from("job_applications")
            .update({ confirmation_email_sent: true })
            .eq("id", appRecord.id);
        }
      }
      return NextResponse.json({
        status: "PAID",
        application: appRecord,
        emailSent,
      });
    }

    // 2. Verify with Gateway
    const activeGateway =
      razorpay_payment_id || orderId.startsWith("NLIT_JOB_RZP_") ? "razorpay" : "cashfree";

    let isPaid = false;
    let paymentMethod = activeGateway;
    let paymentAmount = appRecord.application_fee || 0;
    let paymentTime = new Date().toISOString();

    if (activeGateway === "razorpay") {
      const fnUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/verify-razorpay-payment`;
      const fnRes = await fetch(fnUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
        },
        body: JSON.stringify({
          orderId,
          razorpay_payment_id,
          razorpay_order_id,
          razorpay_signature,
        }),
      });

      const verifyData = await fnRes.json().catch(() => ({}));
      if (fnRes.ok && verifyData?.status === "PAID") {
        isPaid = true;
        paymentAmount = verifyData.amount || paymentAmount;
      }
    } else {
      // Cashfree verification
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

      if (appId && secretKey) {
        const cfUrl = `${CASHFREE_MODES[cfMode as keyof typeof CASHFREE_MODES] || CASHFREE_MODES.production}/${orderId}`;
        const cfRes = await fetch(cfUrl, {
          method: "GET",
          headers: {
            "x-api-version": "2023-08-01",
            "x-client-id": appId,
            "x-client-secret": secretKey,
          },
        });
        if (cfRes.ok) {
          const orderData = await cfRes.json();
          if (orderData.order_status === "PAID") {
            isPaid = true;
            paymentAmount = orderData.order_amount || paymentAmount;
          }
        }
      }

      if (!isPaid) {
        // Fallback to Supabase verify-cashfree-payment Edge Function
        const fnUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/verify-cashfree-payment`;
        const fnRes = await fetch(fnUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
          },
          body: JSON.stringify({ orderId }),
        });
        const verifyData = await fnRes.json().catch(() => ({}));
        if (fnRes.ok && verifyData?.status === "PAID") {
          isPaid = true;
          paymentAmount = verifyData.amount || paymentAmount;
        }
      }
    }

    if (!isPaid) {
      return NextResponse.json({
        status: "PENDING",
        application: appRecord,
      });
    }

    // 3. Update application as PAID & SUBMITTED
    const { data: updatedApp, error: updateErr } = await supabase
      .from("job_applications")
      .update({
        payment_status: "PAID",
        status: "SUBMITTED",
        payment_amount: paymentAmount,
        payment_method: paymentMethod,
        payment_time: paymentTime,
      })
      .eq("id", appRecord.id)
      .select()
      .single();

    if (updateErr || !updatedApp) {
      return NextResponse.json(
        { error: updateErr?.message || "Failed to update payment status" },
        { status: 500 }
      );
    }

    // 4. Send confirmation email to added form email & registered email
    let emailSent = Boolean(updatedApp.confirmation_email_sent);
    if (!emailSent) {
      const emailRes = await sendJobApplicationConfirmationEmail(updatedApp, jobData);
      if (emailRes.sent) {
        emailSent = true;
        await supabase
          .from("job_applications")
          .update({ confirmation_email_sent: true })
          .eq("id", updatedApp.id);
      }
    }

    return NextResponse.json({
      status: "PAID",
      application: updatedApp,
      emailSent,
    });
  } catch (err: any) {
    console.error("Verify job payment error:", err);
    return NextResponse.json(
      { error: err?.message || "Payment verification failed" },
      { status: 500 }
    );
  }
}
