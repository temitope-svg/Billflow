-- Fixes thumbnail_url on the 9 templates rows to match the files actually
-- uploaded to the `template-thumbnails` bucket (uploaded with their original
-- "Name Type.png" filenames, not the slugified names seed_templates.sql
-- assumed). Run this once, after seed_templates.sql, in the Supabase SQL editor.

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Slate%20Minimal%20invoice.png'
  where name = 'Slate Minimal' and document_type = 'invoice';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Slate%20Minimal%20estimate.png'
  where name = 'Slate Minimal' and document_type = 'estimate';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Slate%20Minimal%20receipt.png'
  where name = 'Slate Minimal' and document_type = 'receipt';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Emerald%20Panel%20invoice.png'
  where name = 'Emerald Panel' and document_type = 'invoice';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Emerald%20Panel%20estimate.png'
  where name = 'Emerald Panel' and document_type = 'estimate';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Emerald%20Panel%20receipt.png'
  where name = 'Emerald Panel' and document_type = 'receipt';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Ivory%20Classic%20invoice.png'
  where name = 'Ivory Classic' and document_type = 'invoice';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Ivory%20Classic%20estimate.png'
  where name = 'Ivory Classic' and document_type = 'estimate';

update templates set thumbnail_url =
  'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/Ivory%20Classic%20receipt.png'
  where name = 'Ivory Classic' and document_type = 'receipt';

-- Sanity check: every row's thumbnail_url should now return 9 rows.
select name, document_type, thumbnail_url from templates order by sort_order, document_type;
