// @ts-nocheck
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Webhook } from "npm:svix@1.76.1";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
Deno.serve(async req => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("RESEND_WEBHOOK_SECRET");
  if (!secret) return new Response("Webhook secret is not configured", { status: 503 });
  const raw = await req.text();
  let event: any;
  try {
    event = new Webhook(secret).verify(raw, {
      "svix-id": req.headers.get("svix-id") || "",
      "svix-timestamp": req.headers.get("svix-timestamp") || "",
      "svix-signature": req.headers.get("svix-signature") || ""
    });
  } catch { return new Response("Invalid webhook signature", { status: 401 }); }
  const eventType = String(event.type || "");
  const statusMap: Record<string,string> = { "email.delivered":"delivered", "email.bounced":"bounced", "email.complained":"complained" };
  const status = statusMap[eventType], data = event.data || {};
  const messageId = String(data.email_id || data.id || "");
  const recipients = Array.isArray(data.to) ? data.to : (data.to ? [data.to] : []);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { error: eventError } = await admin.from("email_provider_events").insert({ provider:"resend", event_type:eventType, provider_message_id:messageId || null, recipient_email:recipients[0] || null, payload:event });
  if (eventError) return new Response("Could not store provider event", { status:500 });
  if (status && messageId) {
    const { error } = await admin.from("bulk_mail_recipient_logs").update({ status, error_message: status==="bounced" ? "Provider reported a bounce." : status==="complained" ? "Recipient marked this email as spam." : null }).eq("provider_message_id", messageId);
    if (error) return new Response("Could not update delivery record", { status:500 });
  }
  return new Response(JSON.stringify({ received:true }), { headers:{"Content-Type":"application/json"} });
});
