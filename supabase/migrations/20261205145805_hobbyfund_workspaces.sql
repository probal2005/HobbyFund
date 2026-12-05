create table public.hobbyfund_workspaces (
    user_id uuid primary key references auth.users (id) on delete cascade,
    workspace jsonb not null check (
        jsonb_typeof(workspace) = 'object'
        and pg_column_size(workspace) <= 4194304
    ),
    revision integer not null check (revision > 0)
);

alter table public.hobbyfund_workspaces enable row level security;
revoke all on public.hobbyfund_workspaces from public, anon, authenticated;
grant select, insert on public.hobbyfund_workspaces to authenticated;
grant update (workspace, revision) on public.hobbyfund_workspaces to authenticated;

create policy "Read your HobbyFund workspace"
on public.hobbyfund_workspaces
for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Create your HobbyFund workspace"
on public.hobbyfund_workspaces
for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Update your HobbyFund workspace"
on public.hobbyfund_workspaces
for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
