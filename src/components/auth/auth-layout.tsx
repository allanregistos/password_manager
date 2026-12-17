import type { PropsWithChildren, ReactNode } from "react";
import { useTranslate } from "@refinedev/core";
import { KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";

import { Brand } from "@/components/app-shell/brand";

type AuthLayoutProps = PropsWithChildren<{
  title: string;
  description: string;
  footer?: ReactNode;
}>;

export function AuthLayout({
  title,
  description,
  footer,
  children,
}: AuthLayoutProps) {
  const translate = useTranslate();

  return (
    <div className="grid min-h-svh md:grid-cols-[minmax(420px,44%)_1fr]">
      <main className="grid place-items-center bg-card px-6 py-10 sm:px-12">
        <div className="w-full max-w-sm">
          <Brand className="mb-14" logoClassName="h-10" />
          <h1 className="text-3xl font-semibold tracking-[-0.035em]">
            {title}
          </h1>
          <p className="mb-8 mt-2 text-sm text-muted-foreground">
            {description}
          </p>
          {children}
          {footer && <div className="mt-8 text-sm">{footer}</div>}
        </div>
      </main>

      <section className="relative hidden overflow-hidden bg-neutral-950 p-12 text-white md:grid md:place-items-center">
        <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(currentColor_1px,transparent_1px),linear-gradient(90deg,currentColor_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="relative w-full max-w-xl">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground/60">
            {translate(
              "pm.auth.eyebrow",
              { ns: "starter" },
              "Private access, protected locally"
            )}
          </div>
          <h2 className="mt-3 max-w-lg text-5xl font-semibold leading-[1.08] tracking-[-0.04em]">
            {translate(
              "pm.auth.title",
              { ns: "starter" },
              "Your credentials. Encrypted before they are saved."
            )}
          </h2>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/60">
            {translate(
              "pm.auth.description",
              { ns: "starter" },
              "Use your NocoBase account to reach your personal vault. Your master passphrase stays in your browser."
            )}
          </p>

          <div className="mt-10 max-w-md rounded-xl border border-white/15 bg-white p-5 text-neutral-900 shadow-2xl shadow-black/20">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-lg bg-neutral-100">
                <KeyRound className="size-4" />
              </div>
              <div>
                <div className="font-semibold">
                  {translate(
                    "pm.auth.encryption.title",
                    { ns: "starter" },
                    "Encrypted in your browser"
                  )}
                </div>
                <div className="text-sm text-neutral-500">
                  {translate(
                    "pm.auth.encryption.description",
                    { ns: "starter" },
                    "Vault contents are encrypted before they reach NocoBase."
                  )}
                </div>
              </div>
            </div>
            <div className="my-5 h-px bg-neutral-200" />
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-lg bg-neutral-100">
                <LockKeyhole className="size-4" />
              </div>
              <div>
                <div className="font-semibold">
                  {translate(
                    "pm.auth.ownership.title",
                    { ns: "starter" },
                    "Account-scoped access"
                  )}
                </div>
                <div className="text-sm text-neutral-500">
                  {translate(
                    "pm.auth.ownership.description",
                    { ns: "starter" },
                    "NocoBase permissions restrict each vault to its owner."
                  )}
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-600">
              <ShieldCheck className="size-3.5" />
              {translate(
                "pm.auth.recovery",
                { ns: "starter" },
                "Your master passphrase cannot be recovered by an administrator."
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
