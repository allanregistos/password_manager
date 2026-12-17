# Developing Portal `main`

The editable source is `/home/allanregistos/apps/password_manager/main`.

## Small changes

1. Open the source directory in VS Code.
2. Edit application-owned files under `src/`.
3. From `main/`, run:

   ```bash
   pnpm typecheck
   pnpm exec vitest run
   pnpm build
   nb portal deploy main
   ```

Use `nb portal dev main` for local development mode when needed. Keep
`dist/`, deployment/storage directories, and `src/extensions/` as build or
Registry-managed surfaces unless the change specifically requires one of them.

Business pages and application routes belong in `src/pages/`, `src/routes.tsx`,
and other application-owned `src/` directories. Changes to copy can usually be
made in `src/locales/`; reusable application components belong under
`src/components/` outside `src/components/ui/`.

## Typical file locations

- Credential form: `src/pages/vault/credential-form.tsx`
- Credential detail: `src/pages/vault/credential-detail.tsx`
- Vault and save behavior: `src/providers/vault-provider.tsx`
- NocoBase repository calls: `src/lib/vault-repository.ts`
- English and Chinese copy: `src/locales/en-US.ts`, `src/locales/zh-CN.ts`
- Application routes/navigation: `src/routes.tsx`

## Before deploying

- Run typecheck and relevant tests.
- Review `git diff`.
- Do not commit `.env`, API keys, administrator credentials, or master
  passphrases.
- Deploy only after the source build passes.

## Source backup

Initialize and use Git in the project root if one is not already configured.
The `main/` directory is the Portal React source and should be backed up;
`dist/`, `node_modules/`, and deployment/storage output should normally not be
committed.

`nb portal push main` synchronizes Portal source to its configured source
storage; it is separate from `git push`, which publishes a Git repository.
