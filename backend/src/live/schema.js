// Created automatically on first use, in a schema that Supabase's public REST
// API never exposes. Row Level Security has no policy: only this server reads it.
export const SCHEMA = `
create schema if not exists c_ode;
create table if not exists c_ode.meta (
  id int primary key check (id = 1),
  version bigint not null, epoch bigint not null, due_at bigint
);
insert into c_ode.meta (id, version, epoch) values (1, 1, 1) on conflict do nothing;
create table if not exists c_ode.state (
  key text primary key, value text not null, version bigint not null
);
create table if not exists c_ode.credentials (
  team_id text primary key, password_hash text not null
);
create table if not exists c_ode.sessions (
  token_hash text primary key, account text not null, role text not null, team_id text,
  created_at bigint not null, last_seen bigint not null, expires_at bigint not null, revoked_at bigint
);
create unique index if not exists one_session_per_account
  on c_ode.sessions (account) where revoked_at is null;
create table if not exists c_ode.login_failures (key text not null, at bigint not null);
create index if not exists login_failures_key on c_ode.login_failures (key, at);
create table if not exists c_ode.jobs (
  id text primary key, kind text not null, team_id text not null, challenge_id text not null,
  status text not null, payload text, result text, attempts int not null default 0,
  lease text, lease_until bigint, created_at bigint not null
);
create index if not exists jobs_waiting on c_ode.jobs (status, created_at);
create table if not exists c_ode.sources (
  id text primary key, team_id text not null, code text not null, stderr text not null default ''
);
create table if not exists c_ode.judge (id int primary key, last_seen bigint not null);
create table if not exists c_ode.assets (id text primary key, mime text not null, data text not null);
alter table c_ode.meta enable row level security;
alter table c_ode.state enable row level security;
alter table c_ode.credentials enable row level security;
alter table c_ode.sessions enable row level security;
alter table c_ode.login_failures enable row level security;
alter table c_ode.jobs enable row level security;
alter table c_ode.sources enable row level security;
alter table c_ode.judge enable row level security;
alter table c_ode.assets enable row level security;
`;
