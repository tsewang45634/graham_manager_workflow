/**
 * Runs in order, once each. Never change one that has already run on a real database. Add a new one.
 *
 * Every row that belongs to a business has its business_id. The app reads and writes those rows as the
 * role grahak_app, and the policies below only show that role the one business it asked for.
 */
export const MIGRATIONS: { id: string; sql: string }[] = [{
  id: "001_accounts_and_businesses",
  sql: `
create table "user" (
  id text primary key, name text not null, email text not null unique, email_verified boolean not null default false,
  image text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table session (
  id text primary key, token text not null unique, user_id text not null references "user"(id) on delete cascade, expires_at timestamptz not null,
  ip_address text, user_agent text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index session_by_user on session(user_id);
create table account (
  id text primary key, account_id text not null, provider_id text not null, user_id text not null references "user"(id) on delete cascade,
  access_token text, refresh_token text, id_token text, access_token_expires_at timestamptz, refresh_token_expires_at timestamptz,
  scope text, password text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index account_by_user on account(user_id);
create table verification (
  id text primary key, identifier text not null, value text not null, expires_at timestamptz not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index verification_identifier on verification(identifier);
create table rate_limit (id text primary key, key text not null unique, count integer not null, last_request bigint not null);

create table business (
  id uuid primary key, slug text not null unique, settings jsonb not null, version integer not null default 1, created_at timestamptz not null default now()
);
create table member (
  business_id uuid not null references business(id) on delete cascade, user_id text not null references "user"(id) on delete cascade,
  role text not null default 'owner', created_at timestamptz not null default now(), primary key (business_id, user_id)
);
create index member_by_user on member(user_id);
create table lead (
  id uuid primary key, business_id uuid not null references business(id) on delete cascade, phone text not null, data jsonb not null,
  version integer not null default 1, ticket text, created_at timestamptz not null default now(), unique (business_id, phone)
);
create table hit (key text not null, at timestamptz not null default now());
create index hit_key on hit(key, at);

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'grahak_app') then create role grahak_app nologin; end if;
  execute format('grant grahak_app to %I', current_user);
end $$;
grant usage on schema public to grahak_app;
grant select, update on business to grahak_app;
grant select, insert, update, delete on lead to grahak_app;
alter table business enable row level security;
alter table lead enable row level security;
create policy one_business on business to grahak_app
  using (id = nullif(current_setting('app.business_id', true), '')::uuid) with check (id = nullif(current_setting('app.business_id', true), '')::uuid);
create policy one_business on lead to grahak_app
  using (business_id = nullif(current_setting('app.business_id', true), '')::uuid) with check (business_id = nullif(current_setting('app.business_id', true), '')::uuid);
`,
}, {
  // The role grahak_app gets no right to read this one.
  id: "002_app_secret",
  sql: `create table app_secret (name text primary key, value text not null)`,
}];
