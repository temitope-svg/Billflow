-- RLS policies for the `pdfs` bucket. Run once in Supabase SQL editor.
-- Public read is optional; signed URLs work without public select, but this
-- mirrors the avatars/logos pattern for consistency.

create policy "PDF files are publicly readable"
on storage.objects for select
using (bucket_id = 'pdfs');

create policy "Users can upload their own PDFs"
on storage.objects for insert
with check (
  bucket_id = 'pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can update their own PDFs"
on storage.objects for update
using (
  bucket_id = 'pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete their own PDFs"
on storage.objects for delete
using (
  bucket_id = 'pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
);
