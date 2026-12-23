-- owner_files.sql: private file storage for the site owner.
-- The bucket is private and storage.objects gets no policy for it, so nobody can list or download
-- from it with a browser key. The owner-files function (service role) is the only way in.
insert into storage.buckets (id, name, public, file_size_limit)
values ('owner-files', 'owner-files', false, 31457280)
on conflict (id) do update set public = false;

-- Short-lived keys for putting new files in. Only the SHA-256 of a key is kept, and only somebody
-- with database access can add one.
create table if not exists public.owner_file_keys (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  constraint short_lived check (expires_at < 'infinity')
);
alter table public.owner_file_keys enable row level security;
revoke all on public.owner_file_keys from anon, authenticated;
