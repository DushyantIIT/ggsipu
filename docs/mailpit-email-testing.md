# GGSIPU private email test stack

This stack is a **development capture environment**, not an internet mail server. SMTP is delivered only to Mailpit; it cannot send to Gmail, students, faculty, or `ipu.ac.in`.

## Run

1. Copy `.env.example` to `.env` and set `MAIL_GATEWAY_TOKEN` to a long random secret.
2. Run `docker compose up -d --build`.
3. Open Mailpit at `http://127.0.0.1:8025` on the VPS itself or through an authenticated SSH tunnel:
   `ssh -L 8025:127.0.0.1:8025 user@your-vps`
4. Configure the Supabase Edge Function secrets `MAIL_GATEWAY_URL` (the private HTTPS URL of this gateway) and `MAIL_GATEWAY_TOKEN`. Never expose the token to the browser or commit it.
5. Keep this gateway behind HTTPS and firewall its port to the Supabase Edge Function egress path or a private network. Do not expose Mailpit's UI publicly.

## API

- `GET /health`: SMTP readiness only; no secrets returned.
- `POST /send`: one message.
- `POST /send-batch`: up to 100 messages, processed sequentially.
- Both POST routes require `Authorization: Bearer <MAIL_GATEWAY_TOKEN>`.

The gateway fixes the From identity to `no-reply@ggsipu.test`, validates recipients and message lengths, and returns SMTP message IDs. An SMTP acceptance means Mailpit accepted the message; it does **not** mean an external inbox received it.

## Production boundary

Do not switch `MAIL_MODE` to live delivery or point this at `ipu.ac.in` without university authorization, domain ownership/approval, DNS (SPF/DKIM/DMARC/PTR), abuse controls, bounce/complaint processing, unsubscribe/suppression handling, and deliverability testing. Mailpit is intentionally isolated.
