# Copilot Instructions

- Keep all lead data real-source only (no fake/demo leads).
- Require `source_url`, `detected_at`, confidence threshold, relevance threshold, and dedupe before insert.
- Preserve Supabase RLS compatibility for all API changes.
- Keep scanners modular under `workers/` and `src/lib/workers/`.
- Maintain App Router + TypeScript strict mode.
