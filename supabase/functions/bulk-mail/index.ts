// @ts-nocheck
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "https://ggsipu-rho.vercel.app", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const BATCH_SIZE = 100;

type Filters = { audience: "student" | "faculty" | "both"; department?: string; programme?: string; semester?: string };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]!));
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const userClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid. Sign in again." }, 401);
    const { data: profile } = await admin.from("users").select("id,role,is_super_admin,status,is_active,department").eq("supabase_uid", authData.user.id).maybeSingle();
    if (!profile || profile.role !== "admin" || profile.status !== "approved" || !profile.is_active) return json({ error: "Approved administrator access is required." }, 403);

    const input = await req.json();
    if (input.action === "preview" || input.action === "start") {
      const filters = input.filters as Filters;
      if (!filters || !["student", "faculty", "both"].includes(filters.audience)) return json({ error: "Choose a valid recipient group." }, 400);
      const requestedDepartment = String(filters.department || "").trim();
      if (!profile.is_super_admin && requestedDepartment && requestedDepartment.toLowerCase() !== String(profile.department || "").toLowerCase()) return json({ error: "Department administrators can send only within their own department." }, 403);
      const effectiveDepartment = profile.is_super_admin ? requestedDepartment : String(profile.department || "");
      const roles = filters.audience === "both" ? ["student", "faculty"] : [filters.audience];
      let query = admin.from("users").select("id,email", { count: "exact" }).in("role", roles).eq("status", "approved").eq("is_active", true).not("email", "is", null);
      if (effectiveDepartment) query = query.eq("department", effectiveDepartment);
      if (filters.audience !== "faculty" && filters.programme?.trim()) query = query.eq("programme", filters.programme.trim());
      if (filters.audience !== "faculty" && filters.semester) query = query.eq("semester", filters.semester);
      const { count, error: countError } = await query;
      if (countError) throw countError;
      if (input.action === "preview") return json({ count: count || 0 });
      const subject = String(input.subject || "").trim();
      const body = String(input.body || "").trim();
      if (!subject || subject.length > 180 || !body || body.length > 20000) return json({ error: "Enter a subject and message within the allowed limits." }, 400);
      if (!Deno.env.get("MAIL_GATEWAY_URL") || !Deno.env.get("MAIL_GATEWAY_TOKEN")) return json({ error: "Private Mailpit gateway is not configured. Set MAIL_GATEWAY_URL and MAIL_GATEWAY_TOKEN in Supabase Edge Function secrets." }, 503);
      const { data: sender } = await admin.from("university_email_settings").select("sender_email,reply_to_email,display_name").eq("id", true).maybeSingle();
      if (!sender) return json({ error: "Sender settings could not be loaded." }, 500);
      const { data: campaign, error: campaignError } = await admin.from("bulk_mail_campaigns").insert({
        created_by: authData.user.id, subject, body, filters: { ...filters, department: effectiveDepartment }, total_count: count || 0, status: "processing"
      }).select("id,total_count,sent_count,failed_count,next_offset").single();
      if (campaignError) throw campaignError;
      return await processBatch(admin, campaign, sender, body, subject);
    }

    if (input.action === "continue") {
      const campaignId = String(input.campaign_id || "");
      const { data: campaign, error: campaignError } = await admin.from("bulk_mail_campaigns").select("*").eq("id", campaignId).eq("created_by", authData.user.id).maybeSingle();
      if (campaignError) throw campaignError;
      if (!campaign) return json({ error: "Campaign not found or access denied." }, 404);
      if (campaign.status === "completed") return json({ campaign: campaignView(campaign), message: "Campaign is already complete." });
      const { data: sender } = await admin.from("university_email_settings").select("sender_email,reply_to_email,display_name").eq("id", true).maybeSingle();
      if (!sender) return json({ error: "Sender settings could not be loaded." }, 500);
      return await processBatch(admin, campaign, sender, campaign.body, campaign.subject);
    }
    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("bulk-mail error", error);
    return json({ error: error instanceof Error ? error.message : "Bulk mail request failed." }, 500);
  }
});

function campaignView(c: any) {
  return { id: c.id, total_count: c.total_count, sent_count: c.sent_count, failed_count: c.failed_count, next_offset: c.next_offset, has_more: c.next_offset < c.total_count };
}

async function processBatch(admin: any, campaign: any, sender: any, body: string, subject: string) {
  const filters = campaign.filters as Filters;
  const roles = filters.audience === "both" ? ["student", "faculty"] : [filters.audience];
  let query = admin.from("users").select("id,email").in("role", roles).eq("status", "approved").eq("is_active", true).not("email", "is", null);
  if (filters.department) query = query.eq("department", filters.department);
  if (filters.audience !== "faculty" && filters.programme?.trim()) query = query.eq("programme", filters.programme.trim());
  if (filters.audience !== "faculty" && filters.semester) query = query.eq("semester", filters.semester);
  const { data: recipients, error: recipientError } = await query.order("id").range(campaign.next_offset, campaign.next_offset + BATCH_SIZE - 1);
  if (recipientError) throw recipientError;
  const valid = (recipients || []).filter((r: any) => typeof r.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email));
  const messages = valid.map((r: any) => ({
    from: `${sender.display_name} <${sender.sender_email}>`,
    to: [r.email],
    subject,
    text: body,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.65;white-space:pre-wrap">${escapeHtml(body)}</div>`,
    ...(sender.reply_to_email ? { reply_to: sender.reply_to_email } : {})
  }));
  let sentIds: string[] = [];
  let batchError = "";
  const gateway = Deno.env.get("MAIL_GATEWAY_URL");
  const gatewayToken = Deno.env.get("MAIL_GATEWAY_TOKEN");
  if (messages.length && (!gateway || !gatewayToken)) batchError = "Private Mailpit gateway is not configured.";
  const acceptedByEmail = new Map<string, string>();
  if (!batchError && gateway && gatewayToken && messages.length) {
    // The gateway response is ordered exactly like the valid message batch.
    // Match by recipient to avoid misattributing results when a profile has an invalid email.
    try {
      const response = await fetch(new URL("/send-batch", gateway), {
        method: "POST",
        headers: { Authorization: `Bearer ${gatewayToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messages })
      });
      const payload = await response.json();
      for (const item of payload.results || []) {
        if (item.ok && item.recipient && item.message_id) acceptedByEmail.set(String(item.recipient).toLowerCase(), String(item.message_id));
      }
      if (!response.ok) batchError = String(payload?.error || "Private SMTP gateway rejected this batch.");
    } catch { batchError = "Could not reach the private SMTP gateway."; }
  }
  const logs = (recipients || []).map((r: any) => {
    const email = String(r.email || "").toLowerCase();
    const messageId = acceptedByEmail.get(email) || null;
    const accepted = !!messageId && !batchError;
    return {
      campaign_id: campaign.id, recipient_email: email, recipient_user_id: r.id,
      status: accepted ? "sent" : "failed",
      provider_message_id: messageId,
      error_message: accepted ? null : (batchError || "Invalid email address or private SMTP gateway did not accept the message.")
    };
  });
  if (logs.length) {
    const { error: logError } = await admin.from("bulk_mail_recipient_logs").insert(logs);
    if (logError) throw logError;
  }
  const sent = logs.filter((l: any) => l.status === "sent").length;
  const failed = logs.length - sent;
  const nextOffset = campaign.next_offset + (recipients || []).length;
  const hasMore = nextOffset < campaign.total_count;
  const { data: updated, error: updateError } = await admin.from("bulk_mail_campaigns").update({
    sent_count: campaign.sent_count + sent, failed_count: campaign.failed_count + failed,
    next_offset: nextOffset, status: hasMore ? "processing" : "completed",
    completed_at: hasMore ? null : new Date().toISOString()
  }).eq("id", campaign.id).select("*").single();
  if (updateError) throw updateError;
  return json({ campaign: campaignView(updated), message: `Batch processed: ${sent} sent, ${failed} failed.` });
}
