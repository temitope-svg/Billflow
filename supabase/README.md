# Supabase SQL reference

These scripts are **setup reference** — run each once when bootstrapping a new environment. If you already ran them in your project, you do not need to run them again unless you reset the database.

| File | Purpose |
|------|---------|
| `clients_table.sql` | Clients table + RLS |
| `delete_account.sql` | `delete_user_account()` RPC |
| `seed_templates.sql` | Seed the 9 document templates |
| `fix_template_thumbnails.sql` | Fix template thumbnail URLs |
| `avatars_bucket_policies.sql` | Storage RLS for avatars |
| `pdfs_bucket_policies.sql` | Storage RLS for PDFs |
| `default_templates.sql` | Default template columns on `users_profiles` |

New column migrations (e.g. `default_templates.sql`) only need to be run once per project.
