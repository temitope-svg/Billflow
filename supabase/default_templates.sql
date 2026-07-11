-- Default template preferences per document type. Run once in Supabase SQL editor.

alter table public.users_profiles
  add column if not exists default_estimate_template_id uuid references public.templates(id) on delete set null,
  add column if not exists default_invoice_template_id uuid references public.templates(id) on delete set null,
  add column if not exists default_receipt_template_id uuid references public.templates(id) on delete set null;
