import http from "node:http";
import crypto from "node:crypto";
import nodemailer from "nodemailer";

const port = Number(process.env.PORT || 8787);
const token = process.env.MAIL_GATEWAY_TOKEN || "";
const maxBatch = Math.min(Number(process.env.MAX_BATCH_SIZE || 100), 100);
const smtpHost = process.env.SMTP_HOST || "mailpit";
const smtpPort = Number(process.env.SMTP_PORT || 1025);
const fromAddress = process.env.MAIL_FROM || "GGSIPU Website <no-reply@ggsipu.test>";
const transport = nodemailer.createTransport({ host: smtpHost, port: smtpPort, secure: false, connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000 });

const emailOk = value => typeof value === "string" && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value);
const sameSecret = candidate => {
  if (!token || !candidate) return false;
  const a = Buffer.from(token), b = Buffer.from(candidate);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const readBody = req => new Promise((resolve, reject) => {
  let body = "";
  req.on("data", chunk => { body += chunk; if (body.length > 256_000) reject(new Error("Request too large")); });
  req.on("end", () => { try { resolve(JSON.parse(body || "{}")); } catch { reject(new Error("Invalid JSON")); } });
  req.on("error", reject);
});
const respond = (res, status, data) => { res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(data)); };

http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    try { await transport.verify(); return respond(res, 200, { ok: true, smtp: "reachable", mode: process.env.MAIL_MODE || "mailpit" }); }
    catch { return respond(res, 503, { ok: false, smtp: "unavailable" }); }
  }
  if (req.method !== "POST" || !["/send", "/send-batch"].includes(req.url)) return respond(res, 404, { error: "Not found" });
  if (!sameSecret((req.headers.authorization || "").replace(/^Bearer\\s+/i, ""))) return respond(res, 401, { error: "Unauthorized" });
  try {
    const input = await readBody(req);
    const messages = req.url === "/send" ? [input] : input.messages;
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > maxBatch) return respond(res, 400, { error: "Message batch size is invalid." });
    const results = [];
    for (const item of messages) {
      const to = Array.isArray(item.to) ? item.to : [item.to];
      if (!to.length || to.length > 1 || !emailOk(to[0]) || typeof item.subject !== "string" || !item.subject.trim() || item.subject.length > 180 || typeof item.text !== "string" || item.text.length > 20000) {
        results.push({ ok: false, error: "Invalid recipient, subject, or message body." });
        continue;
      }
      try {
        const sent = await transport.sendMail({
          from: fromAddress,
          to: to[0],
          subject: item.subject,
          text: item.text,
          ...(typeof item.html === "string" ? { html: item.html } : {}),
          ...(emailOk(item.reply_to) ? { replyTo: item.reply_to } : {})
        });
        results.push({ ok: true, recipient: to[0], message_id: sent.messageId, accepted: sent.accepted || [] });
      } catch (error) {
        results.push({ ok: false, error: error instanceof Error ? error.message.slice(0, 300) : "SMTP send failed." });
      }
    }
    const accepted = results.filter(item => item.ok).length;
    return respond(res, 200, { accepted, failed: results.length - accepted, results });
  } catch (error) {
    return respond(res, 400, { error: error instanceof Error ? error.message : "Request failed." });
  }
}).listen(port, "0.0.0.0", () => console.log("GGSIPU mail gateway listening on", port));
