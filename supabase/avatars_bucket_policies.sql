-- The `avatars` bucket exists and is public, but has no RLS policies on
-- storage.objects, so every upload is rejected with:
--   "new row violates row-level security policy"
-- Public only governs read access via the /object/public/ URL — writes still
-- go through storage.objects RLS. This mirrors the 4 policies already set up
-- for the `logos` bucket, scoped to each user's own {userId}/... folder
-- (see buildPath in src/services/storage.ts).

create policy "Avatar images are publicly readable"
on storage.objects for select
using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
on storage.objects for insert
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can update their own avatar"
on storage.objects for update
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete their own avatar"
on storage.objects for delete
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
