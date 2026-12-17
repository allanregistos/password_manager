import { useGetLocale, useTranslate } from "@refinedev/core";
import { createRouteSurfaceNavigationState } from "@nocobase/portal-sdk/routing";
import { ArrowRight, Clock3, FolderClosed, KeyRound, Star } from "lucide-react";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VaultGate } from "@/components/vault/vault-gate";
import { VaultPageHeader } from "@/components/vault/page-header";
import type { VaultCredential } from "@/lib/vault-types";
import { useVault } from "@/providers/vault-provider";

export function DashboardPage() {
  return (
    <VaultGate>
      <DashboardContent />
    </VaultGate>
  );
}

function DashboardContent() {
  const translate = useTranslate();
  const getLocale = useGetLocale();
  const locale = getLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const { credentials, folders } = useVault();
  const favoriteCredentials = useMemo(
    () => credentials.filter((credential) => credential.favorite).slice(0, 5),
    [credentials]
  );
  const recentAdded = useMemo(
    () =>
      [...credentials]
        .sort(
          (left, right) =>
            dateValue(right.createdAt) - dateValue(left.createdAt)
        )
        .slice(0, 5),
    [credentials]
  );
  const recentUpdated = useMemo(
    () =>
      [...credentials]
        .sort(
          (left, right) =>
            dateValue(right.updatedAt) - dateValue(left.updatedAt)
        )
        .slice(0, 5),
    [credentials]
  );
  const openCredential = (credential: VaultCredential) =>
    navigate(`/vault/show/${credential.id}`, {
      state: createRouteSurfaceNavigationState(location),
    });

  const stats = [
    {
      label: translate(
        "pm.dashboard.totalCredentials",
        { ns: "starter" },
        "Saved credentials"
      ),
      value: credentials.length,
      icon: <KeyRound />,
    },
    {
      label: translate(
        "pm.dashboard.totalFolders",
        { ns: "starter" },
        "Folders"
      ),
      value: folders.length,
      icon: <FolderClosed />,
    },
    {
      label: translate(
        "pm.dashboard.favoriteCount",
        { ns: "starter" },
        "Quick access"
      ),
      value: credentials.filter((credential) => credential.favorite).length,
      icon: <Star />,
    },
  ];

  return (
    <div className="space-y-7">
      <VaultPageHeader
        title={translate(
          "pm.dashboard.title",
          { ns: "starter" },
          "Your password vault"
        )}
        description={translate(
          "pm.dashboard.description",
          { ns: "starter" },
          "A private, encrypted workspace for your team's shared access details."
        )}
      >
        <Button onClick={() => navigate("/vault")}>
          {translate(
            "pm.dashboard.openVault",
            { ns: "starter" },
            "Open vault"
          )}
          <ArrowRight />
        </Button>
      </VaultPageHeader>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardDescription>{stat.label}</CardDescription>
              <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                {stat.icon}
              </span>
            </CardHeader>
            <CardContent>
              <p className="font-heading text-3xl font-semibold tabular-nums">
                {stat.value.toLocaleString(locale)}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <CredentialCollection
          title={translate(
            "pm.dashboard.quickAccess",
            { ns: "starter" },
            "Quick access"
          )}
          description={translate(
            "pm.dashboard.quickAccessDescription",
            { ns: "starter" },
            "Your favorite credentials, ready when you need them."
          )}
          empty={translate(
            "pm.dashboard.favoritesEmpty",
            { ns: "starter" },
            "Mark a credential as a favorite to keep it here."
          )}
          records={favoriteCredentials}
          locale={locale}
          icon={<Star />}
          openCredential={openCredential}
          translate={translate}
        />
        <CredentialCollection
          title={translate(
            "pm.dashboard.recentlyAdded",
            { ns: "starter" },
            "Recently added"
          )}
          description={translate(
            "pm.dashboard.recentlyAddedDescription",
            { ns: "starter" },
            "The latest credentials added to your vault."
          )}
          empty={translate(
            "pm.dashboard.credentialsEmpty",
            { ns: "starter" },
            "Your vault is ready for its first credential."
          )}
          records={recentAdded}
          locale={locale}
          icon={<Clock3 />}
          openCredential={openCredential}
          translate={translate}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>
            {translate(
              "pm.dashboard.recentlyUpdated",
              { ns: "starter" },
              "Recently updated"
            )}
          </CardTitle>
          <CardDescription>
            {translate(
              "pm.dashboard.recentlyUpdatedDescription",
              { ns: "starter" },
              "Entries changed most recently."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentUpdated.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              {translate(
                "pm.dashboard.credentialsEmpty",
                { ns: "starter" },
                "Your vault is ready for its first credential."
              )}
            </p>
          ) : (
            <div className="divide-y">
              {recentUpdated.map((credential) => (
                <CredentialRow
                  key={credential.id}
                  credential={credential}
                  locale={locale}
                  openCredential={openCredential}
                  translate={translate}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CredentialCollection({
  title,
  description,
  empty,
  records,
  locale,
  icon,
  openCredential,
  translate,
}: {
  title: string;
  description: string;
  empty: string;
  records: VaultCredential[];
  locale: string;
  icon: React.ReactNode;
  openCredential(credential: VaultCredential): void;
  translate: ReturnType<typeof useTranslate>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="text-muted-foreground">{icon}</span>
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {records.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{empty}</p>
        ) : (
          <div className="divide-y">
            {records.map((credential) => (
              <CredentialRow
                key={credential.id}
                credential={credential}
                locale={locale}
                openCredential={openCredential}
                translate={translate}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CredentialRow({
  credential,
  locale,
  openCredential,
  translate,
}: {
  credential: VaultCredential;
  locale: string;
  openCredential(credential: VaultCredential): void;
  translate: ReturnType<typeof useTranslate>;
}) {
  return (
    <button
      type="button"
      className="flex w-full items-center justify-between gap-4 py-3 text-left hover:bg-muted/40"
      onClick={() => openCredential(credential)}
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">
          {credential.title}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {credential.username ||
            translate(
              "pm.credential.noUsername",
              { ns: "starter" },
              "No username"
            )}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {credential.category ? (
          <Badge variant="secondary">{credential.category}</Badge>
        ) : null}
        <span className="hidden text-xs text-muted-foreground sm:inline">
          {formatDate(credential.updatedAt ?? credential.createdAt, locale)}
        </span>
      </span>
    </button>
  );
}

function dateValue(value?: string) {
  return value ? new Date(value).getTime() : 0;
}

function formatDate(value: string | undefined, locale: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    new Date(value)
  );
}
