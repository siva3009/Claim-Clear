-- ClaimClear tables. api/data.js creates them the first time it runs.
create table if not exists users (
  id bigint generated always as identity primary key,
  name text not null, email text not null unique,
  password_hash text,                       -- null for a sample account, which has no password
  tries smallint not null default 0, locked_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,              -- the cookie holds the token, the table only its hash
  user_id bigint not null references users on delete cascade,
  expires_at timestamptz not null
);
create table if not exists claims (
  user_id bigint not null references users on delete cascade,
  id text not null, treatment text not null, hospital text not null,
  discharged text not null, submitted text not null,
  stage smallint not null check (stage between 0 and 3),
  dates jsonb not null, costs jsonb not null,
  billed integer not null, insurer integer not null, you integer not null,
  added bigint generated always as identity, -- newest claim first
  primary key (user_id, id)
);
create table if not exists claim_lines (
  user_id bigint not null, claim_id text not null, position smallint not null,
  key text not null, name text not null, billed integer not null, paid integer not null, you integer not null,
  clause text, why text not null,
  primary key (user_id, claim_id, position),
  foreign key (user_id, claim_id) references claims on delete cascade
);
create table if not exists documents (
  user_id bigint not null, claim_id text not null, position smallint not null, name text not null, file text not null,
  primary key (user_id, claim_id, position),
  foreign key (user_id, claim_id) references claims on delete cascade
);
create table if not exists letters (
  id bigint generated always as identity primary key,
  user_id bigint not null, claim_id text not null, text text not null, date text not null,
  foreign key (user_id, claim_id) references claims on delete cascade
);
create table if not exists questions (
  user_id bigint not null references users on delete cascade,
  text text not null, clause text, answer text not null, by text not null check (by in ('ai', 'rules')),
  asked_at timestamptz not null default clock_timestamp(),
  primary key (user_id, text)
);
-- The papers themselves. Every query also asks for user_id, so only the account that added a file can open it.
create table if not exists files (
  id text primary key, user_id bigint not null references users on delete cascade,
  name text not null, type text not null, size integer not null, data bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists files_user on files (user_id);
alter table documents add column if not exists file_id text references files on delete set null;
-- One unfinished claim for each person.
create table if not exists drafts (
  user_id bigint primary key references users on delete cascade, data jsonb not null
);
