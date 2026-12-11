-- Email operations: reusable templates and provider event history.
create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  subject text not null check (char_length(subject) between 1 and 180),
  body text not null check (char_length(body) between 1 and 20000),
  category text not null default 'general' check (category in ('general','academic','admissions','examination','administrative')),
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now()
);
create index if not exists email_templates_updated_idx on public.email_templates(updated_at desc);
alter table public.email_templates enable row level security;
revoke all on public.email_templates from anon, authenticated;

create table if not exists public.email_provider_events (
  id bigint generated always as identity primary key,
  provider text not null default 'resend',
  event_type text not null,
  provider_message_id text,
  recipient_email text,
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
create index if not exists email_provider_events_message_idx on public.email_provider_events(provider_message_id);
create index if not exists email_provider_events_occurred_idx on public.email_provider_events(occurred_at desc);
alter table public.email_provider_events enable row level security;
revoke all on public.email_provider_events from anon, authenticated;

-- Expand recipient states so provider webhooks can record delivery outcomes.
alter table public.bulk_mail_recipient_logs drop constraint if exists bulk_mail_recipient_logs_status_check;
alter table public.bulk_mail_recipient_logs
  add constraint bulk_mail_recipient_logs_status_check
  check (status in ('sent','failed','delivered','bounced','complained'));
