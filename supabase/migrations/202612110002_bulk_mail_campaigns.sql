-- Bulk mail campaign metadata and per-recipient delivery audit.
create table if not exists public.bulk_mail_campaigns (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete restrict,
  subject text not null check (char_length(subject) between 1 and 180),
  body text not null check (char_length(body) between 1 and 20000),
  filters jsonb not null default '{}'::jsonb,
  total_count integer not null default 0 check (total_count >= 0),
  sent_count integer not null default 0 check (sent_count >= 0),
  failed_count integer not null default 0 check (failed_count >= 0),
  next_offset integer not null default 0 check (next_offset >= 0),
  status text not null default 'queued' check (status in ('queued','processing','completed','failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.bulk_mail_recipient_logs (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.bulk_mail_campaigns(id) on delete cascade,
  recipient_email text not null,
  recipient_user_id bigint,
  status text not null check (status in ('sent','failed')),
  provider_message_id text,
  error_message text,
  processed_at timestamptz not null default now()
);

create index if not exists bulk_mail_campaigns_created_by_idx on public.bulk_mail_campaigns(created_by, created_at desc);
create index if not exists bulk_mail_recipient_logs_campaign_idx on public.bulk_mail_recipient_logs(campaign_id);

alter table public.bulk_mail_campaigns enable row level security;
alter table public.bulk_mail_recipient_logs enable row level security;
revoke all on public.bulk_mail_campaigns, public.bulk_mail_recipient_logs from anon, authenticated;
