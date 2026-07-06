-- Replace dummy `templates` rows with the 9 real templates:
-- Slate Minimal / Emerald Panel / Ivory Classic × invoice / estimate / receipt
--
-- No schema changes required — this only touches DATA in the existing
-- `templates` table (see src/types/database.ts for the shape).
--
-- ⚠️ Run this in the Supabase SQL editor yourself. It was not executed
-- automatically — this session only has the app's anon key, not enough
-- privilege (or intent) to run a destructive statement against your
-- live project without you reviewing it first.
--
-- Before running: upload the 9 thumbnail images to a public storage
-- bucket named `template-thumbnails` (see README note at the bottom of
-- this file) using these exact filenames, or edit the thumbnail_url
-- values below to match whatever filenames you actually use:
--   slate-minimal-invoice.png   slate-minimal-estimate.png   slate-minimal-receipt.png
--   emerald-panel-invoice.png   emerald-panel-estimate.png   emerald-panel-receipt.png
--   ivory-classic-invoice.png   ivory-classic-estimate.png   ivory-classic-receipt.png

begin;

-- If any test/dummy documents reference the old dummy template rows via
-- documents.template_id, this delete will fail on the FK constraint.
-- In that case, either delete those test documents first, or comment out
-- this DELETE and instead run:
--   update templates set is_active = false;
-- then just run the inserts below (old dummy rows stay but hidden from pickers).
delete from templates;

insert into templates
  (name, document_type, thumbnail_url, has_signature_block, has_client_signature, style_tag, layout_config, sort_order, is_active)
values
  -- Slate Minimal
  ('Slate Minimal', 'invoice',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/slate-minimal-invoice.png',
   true, true, 'minimal',
   '{"accentColor":"#3652D9","secondaryColor":"#64748B","backgroundColor":"#FFFFFF","fontFamily":"Helvetica, Arial, sans-serif","logoPosition":"left","headerStyle":"minimal","showBorder":false,"borderColor":"#CBD5E1"}'::jsonb,
   1, true),
  ('Slate Minimal', 'estimate',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/slate-minimal-estimate.png',
   true, true, 'minimal',
   '{"accentColor":"#3652D9","secondaryColor":"#64748B","backgroundColor":"#FFFFFF","fontFamily":"Helvetica, Arial, sans-serif","logoPosition":"left","headerStyle":"minimal","showBorder":false,"borderColor":"#CBD5E1"}'::jsonb,
   1, true),
  ('Slate Minimal', 'receipt',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/slate-minimal-receipt.png',
   true, true, 'minimal',
   '{"accentColor":"#3652D9","secondaryColor":"#64748B","backgroundColor":"#FFFFFF","fontFamily":"Helvetica, Arial, sans-serif","logoPosition":"left","headerStyle":"minimal","showBorder":false,"borderColor":"#CBD5E1"}'::jsonb,
   1, true),

  -- Emerald Panel
  ('Emerald Panel', 'invoice',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/emerald-panel-invoice.png',
   true, true, 'bold',
   '{"accentColor":"#0E6E58","secondaryColor":"#D3F4E4","backgroundColor":"#FFFFFF","fontFamily":"Helvetica, Arial, sans-serif","logoPosition":"left","headerStyle":"banner","showBorder":false,"borderColor":"#0E6E58"}'::jsonb,
   2, true),
  ('Emerald Panel', 'estimate',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/emerald-panel-estimate.png',
   true, true, 'bold',
   '{"accentColor":"#0E6E58","secondaryColor":"#D3F4E4","backgroundColor":"#FFFFFF","fontFamily":"Helvetica, Arial, sans-serif","logoPosition":"left","headerStyle":"banner","showBorder":false,"borderColor":"#0E6E58"}'::jsonb,
   2, true),
  ('Emerald Panel', 'receipt',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/emerald-panel-receipt.png',
   true, true, 'bold',
   '{"accentColor":"#0E6E58","secondaryColor":"#D3F4E4","backgroundColor":"#FFFFFF","fontFamily":"Helvetica, Arial, sans-serif","logoPosition":"left","headerStyle":"banner","showBorder":false,"borderColor":"#0E6E58"}'::jsonb,
   2, true),

  -- Ivory Classic
  ('Ivory Classic', 'invoice',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/ivory-classic-invoice.png',
   true, true, 'classic',
   '{"accentColor":"#A67C3D","secondaryColor":"#2B2118","backgroundColor":"#FBF3DF","fontFamily":"Georgia, ''Times New Roman'', Times, serif","logoPosition":"center","headerStyle":"split","showBorder":true,"borderColor":"#A67C3D"}'::jsonb,
   3, true),
  ('Ivory Classic', 'estimate',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/ivory-classic-estimate.png',
   true, true, 'classic',
   '{"accentColor":"#A67C3D","secondaryColor":"#2B2118","backgroundColor":"#FBF3DF","fontFamily":"Georgia, ''Times New Roman'', Times, serif","logoPosition":"center","headerStyle":"split","showBorder":true,"borderColor":"#A67C3D"}'::jsonb,
   3, true),
  ('Ivory Classic', 'receipt',
   'https://dxkdidlitbhujiylvorq.supabase.co/storage/v1/object/public/template-thumbnails/ivory-classic-receipt.png',
   true, true, 'classic',
   '{"accentColor":"#A67C3D","secondaryColor":"#2B2118","backgroundColor":"#FBF3DF","fontFamily":"Georgia, ''Times New Roman'', Times, serif","logoPosition":"center","headerStyle":"split","showBorder":true,"borderColor":"#A67C3D"}'::jsonb,
   3, true);

commit;

-- ── Storage bucket (run once, before the inserts, if it doesn't exist yet) ──
-- Supabase buckets are just rows in storage.buckets, so this can run via SQL too:
--
-- insert into storage.buckets (id, name, public)
-- values ('template-thumbnails', 'template-thumbnails', true)
-- on conflict (id) do nothing;
--
-- Then add a public-read policy:
--
-- create policy "Public read template thumbnails"
-- on storage.objects for select
-- using (bucket_id = 'template-thumbnails');
--
-- The actual 9 PNG files still need to be uploaded via the Supabase Storage
-- dashboard (or CLI) — SQL can create the bucket/policy but can't upload bytes.
-- You already have pixel-accurate source images in the project's design/
-- folder — those are the fastest path to real thumbnails, no need to
-- re-render anything.
