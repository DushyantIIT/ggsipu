// @ts-nocheck
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "https://ggsipu-rho.vercel.app", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const auth = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });
    const { data: authData, error: authError } = await auth.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Session expired. Sign in again." }, 401);
    const { data: profile } = await admin.from("users").select("role,is_super_admin,status,is_active").eq("supabase_uid", authData.user.id).maybeSingle();
    if (!profile || profile.role !== "admin" || !profile.is_super_admin || profile.status !== "approved" || !profile.is_active) return json({ error: "UITS Super Admin access is required." }, 403);
    const input = await req.json();
    if (input.action === "overview") {
      const [{ data: settings }, { data: templates, error: templateError }, { data: logs, error: logError }] = await Promise.all([
        admin.from("university_email_settings").select("sender_email,display_name").eq("id", true).maybeSingle(),
        admin.from("email_templates").select("id,name,subject,body,category,updated_at").order("updated_at", { ascending: false }).limit(100),
        admin.from("bulk_mail_recipient_logs").select("id,recipient_email,status,error_message,processed_at,campaign_id").order("processed_at", { ascending: false }).limit(50)
      ]);
      if (templateError) throw templateError;
      if (logError) throw logError;
      return json({ provider: "Resend", configured: !!Deno.env.get("RESEND_API_KEY"), sender: settings?.sender_email || "", templates: templates || [], logs: logs || [] });
    }
    if (input.action === "save-template") {
      const t = input.template || {};
      const name = String(t.name || "").trim(), subject = String(t.subject || "").trim(), body = String(t.body || "").trim();
      const category = ["general","academic","admissions","examination","administrative"].includes(t.category) ? t.category : "general";
      if (!name || name.length > 100 || !subject || subject.length > 180 || !body || body.length > 20000) return json({ error: "Check template name, subject and message lengths." }, 400);
      const values = { name, subject, body, category, updated_at: new Date().toISOString() };
      const result = t.id
        ? await admin.from("email_templates").update(values).eq("id", t.id).select("id").single()
        : await admin.from("email_templates").insert({ ...values, created_by: authData.user.id }).select("id").single();
      if (result.error) throw result.error;
      return json({ ok: true, id: result.data.id });
    }
    if (input.action === "delete-template") {
      if (!input.id) return json({ error: "Template ID is required." }, 400);
      const { error } = await admin.from("email_templates").delete().eq("id", input.id);
      if (error) throw error;
      return json({ ok: true });
    }
    if (input.action === "test-send") {
      const to = String(input.to || "").trim().toLowerCase();
      if (!emailOk(to)) return json({ error: "Enter a valid test recipient address." }, 400);
      const key = Deno.env.get("RESEND_API_KEY");
      if (!key) return json({ error: "RESEND_API_KEY is not configured in Supabase Edge Function secrets." }, 503);
      const { data: sender } = await admin.from("university_email_settings").select("sender_email,reply_to_email,display_name").eq("id", true).maybeSingle();
      if (!sender?.sender_email) return json({ error: "Configure a sender address in Super Admin → Student email settings." }, 409);
      const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ from: sender.display_name + " <" + sender.sender_email + ">", to: [to], subject: "GGSIPU email service test", text: "This is a test message from the GGSIPU website email service. No action is required.", ...(sender.reply_to_email ? { reply_to: sender.reply_to_email } : {}) }) });
      const result = await response.json();
      if (!response.ok) return json({ error: result?.message || "Email provider rejected the test message." }, 502);
      await admin.from("email_provider_events").insert({ event_type: "test.accepted", provider_message_id: result.id || null, recipient_email: to, payload: { actor: authData.user.id } });
      return json({ ok: true, provider_message_id: result.id || null });
    }
    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    console.error("email-center error", e);
    return json({ error: e instanceof Error ? e.message : "Email centre request failed." }, 500);
  }
});
