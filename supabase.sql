create table if not exists keys (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  days int not null check (days > 0),
  note text not null default '',
  device_id text,
  activated_at timestamptz,
  expires_at timestamptz,
  locked boolean not null default false,
  created_at timestamptz not null default now()
);
alter table keys enable row level security;
