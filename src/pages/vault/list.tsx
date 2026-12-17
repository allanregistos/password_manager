import { useTranslate } from "@refinedev/core";
import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { createRouteSurfaceNavigationState } from "@nocobase/portal-sdk/routing";
import { ArrowUpRight, FolderClosed, Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AccessDenied } from "@/components/access-control/access-denied";
import { CanAccess } from "@/components/access-control/can-access";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VaultGate } from "@/components/vault/vault-gate";
import { VaultPageHeader } from "@/components/vault/page-header";
import type { RecordId, VaultCredential } from "@/lib/vault-types";
import { useVault } from "@/providers/vault-provider";

export function VaultListPage() {
  return (
    <VaultGate>
      <VaultListContent />
    </VaultGate>
  );
}

function VaultListContent() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const location = useLocation();
  const { credentials, folders, deleteCredential } = useVault();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [folder, setFolder] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [deletingId, setDeletingId] = useState<RecordId>();

  const categories = useMemo(
    () =>
      [...new Set(credentials.map((credential) => credential.category).filter(Boolean))]
        .sort((left, right) => left.localeCompare(right)),
    [credentials]
  );
  const visibleCredentials = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return [...credentials]
      .filter((credential) => {
        const matchesQuery =
          !query ||
          [
            credential.title,
            credential.website,
            credential.username,
            credential.category,
            credential.notes,
            ...credential.tags,
          ]
            .join(" ")
            .toLocaleLowerCase()
            .includes(query);
        const matchesCategory =
          category === "all" || credential.category === category;
        const matchesFolder =
          folder === "all" ||
          (folder === "unfiled" && credential.folderId === null) ||
          String(credential.folderId) === folder;
        return (
          matchesQuery &&
          matchesCategory &&
          matchesFolder &&
          (!favoritesOnly || credential.favorite)
        );
      })
      .sort((left, right) => dateValue(right.updatedAt) - dateValue(left.updatedAt));
  }, [category, credentials, favoritesOnly, folder, search]);

  const openCredential = (id: RecordId) =>
    navigate(`show/${id}`, { state: createRouteSurfaceNavigationState(location) });

  const removeCredential = async (credential: VaultCredential) => {
    const confirmed = window.confirm(
      translate(
        "pm.credential.delete.confirm",
        { ns: "starter", title: credential.title },
        "Delete “{{title}}” from your vault? This cannot be undone."
      )
    );
    if (!confirmed) return;
    setDeletingId(credential.id);
    try {
      await deleteCredential(credential.id);
      toast.success(
        translate(
          "pm.credential.delete.success",
          { ns: "starter" },
          "Credential deleted."
        )
      );
    } catch {
      toast.error(
        translate(
          "pm.credential.delete.error",
          { ns: "starter" },
          "Unable to delete this credential. Check your permissions and try again."
        )
      );
    } finally {
      setDeletingId(undefined);
    }
  };

  return (
    <CanAccess resource="pass_credentials" action="list" fallback={<AccessDenied />}>
      <div className="space-y-5">
        <VaultPageHeader
          title={translate("pm.vault.title", { ns: "starter" }, "All passwords")}
          description={translate(
            "pm.vault.description",
            { ns: "starter" },
            "Search and organize credentials stored in your encrypted vault."
          )}
        >
          <CanAccess resource="pass_credentials" action="create">
            <Button
              onClick={() =>
                navigate("create", {
                  state: createRouteSurfaceNavigationState(location),
                })
              }
            >
              <Plus />
              {translate(
                "pm.credential.create",
                { ns: "starter" },
                "Add password"
              )}
            </Button>
          </CanAccess>
        </VaultPageHeader>

        <section className="flex flex-col gap-3 rounded-xl border bg-card p-3 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label={translate(
                "pm.vault.search",
                { ns: "starter" },
                "Search credentials"
              )}
              className="h-10 pl-9"
              placeholder={translate(
                "pm.vault.search.placeholder",
                { ns: "starter" },
                "Search titles, usernames, websites, notes, and tags"
              )}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select value={category} onValueChange={(value) => setCategory(value ?? "all")}>
            <SelectTrigger className="h-10 w-full md:w-44" aria-label={translate(
              "pm.vault.filter.category",
              { ns: "starter" },
              "Filter by category"
            )}>
              <SelectValue>
                {category === "all"
                  ? translate("pm.filters.allCategories", { ns: "starter" }, "All categories")
                  : category}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {translate("pm.filters.allCategories", { ns: "starter" }, "All categories")}
              </SelectItem>
              {categories.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={folder} onValueChange={(value) => setFolder(value ?? "all")}>
            <SelectTrigger className="h-10 w-full md:w-48" aria-label={translate(
              "pm.vault.filter.folder",
              { ns: "starter" },
              "Filter by folder"
            )}>
              <SelectValue>
                {folder === "all"
                  ? translate("pm.filters.allFolders", { ns: "starter" }, "All folders")
                  : folder === "unfiled"
                    ? translate("pm.filters.unfiled", { ns: "starter" }, "Unfiled")
                    : folders.find((item) => String(item.id) === folder)?.name ?? ""}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {translate("pm.filters.allFolders", { ns: "starter" }, "All folders")}
              </SelectItem>
              <SelectItem value="unfiled">
                {translate("pm.filters.unfiled", { ns: "starter" }, "Unfiled")}
              </SelectItem>
              {folders.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant={favoritesOnly ? "secondary" : "outline"}
            className="h-10 shrink-0"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((current) => !current)}
          >
            <Star />
            {translate(
              "pm.vault.filter.favorites",
              { ns: "starter" },
              "Favorites"
            )}
          </Button>
        </section>

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <p>
            {translate(
              "pm.vault.resultCount",
              { ns: "starter", count: visibleCredentials.length },
              "{{count}} credential(s)"
            )}
          </p>
          {search || category !== "all" || folder !== "all" || favoritesOnly ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setCategory("all");
                setFolder("all");
                setFavoritesOnly(false);
              }}
            >
              {translate("pm.actions.clearFilters", { ns: "starter" }, "Clear filters")}
            </Button>
          ) : null}
        </div>

        {visibleCredentials.length === 0 ? (
          <div className="grid min-h-64 place-items-center rounded-xl border border-dashed bg-card/60 p-8 text-center">
            <div className="max-w-sm space-y-3">
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                <FolderClosed />
              </div>
              <h2 className="font-heading text-lg font-semibold">
                {credentials.length === 0
                  ? translate(
                      "pm.vault.empty.title",
                      { ns: "starter" },
                      "Your vault is empty"
                    )
                  : translate(
                      "pm.vault.noResults.title",
                      { ns: "starter" },
                      "No matching credentials"
                    )}
              </h2>
              <p className="text-sm text-muted-foreground">
                {credentials.length === 0
                  ? translate(
                      "pm.vault.empty.description",
                      { ns: "starter" },
                      "Add a credential to start building your private vault."
                    )
                  : translate(
                      "pm.vault.noResults.description",
                      { ns: "starter" },
                      "Try a different search or clear some filters."
                    )}
              </p>
              {credentials.length === 0 ? (
                <CanAccess resource="pass_credentials" action="create">
                  <Button
                    onClick={() =>
                      navigate("create", {
                        state: createRouteSurfaceNavigationState(location),
                      })
                    }
                  >
                    <Plus />
                    {translate(
                      "pm.credential.create",
                      { ns: "starter" },
                      "Add password"
                    )}
                  </Button>
                </CanAccess>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="hidden grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-4 border-b bg-muted/40 px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground md:grid">
              <span>{translate("pm.credential.field.title", { ns: "starter" }, "Name")}</span>
              <span>{translate("pm.credential.field.username", { ns: "starter" }, "Username")}</span>
              <span>{translate("pm.credential.field.folder", { ns: "starter" }, "Folder")}</span>
              <span className="sr-only">{translate("pm.actions.actions", { ns: "starter" }, "Actions")}</span>
            </div>
            <div className="divide-y">
              {visibleCredentials.map((credential) => (
                <div
                  key={credential.id}
                  className="grid gap-3 px-4 py-3 transition-colors hover:bg-muted/30 md:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center md:gap-4"
                >
                  <button
                    type="button"
                    className="min-w-0 text-left"
                    onClick={() => openCredential(credential.id)}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {credential.title}
                      </span>
                      {credential.favorite ? (
                        <Star
                          className="size-3.5 shrink-0 fill-current text-amber-500"
                          aria-label={translate(
                            "pm.credential.favorite",
                            { ns: "starter" },
                            "Favorite"
                          )}
                        />
                      ) : null}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {credential.website ? (
                        <span className="inline-flex items-center gap-1">
                          {getHostname(credential.website)}
                          <ArrowUpRight className="size-3" />
                        </span>
                      ) : null}
                      {credential.category ? (
                        <Badge variant="secondary">{credential.category}</Badge>
                      ) : null}
                    </span>
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-sm">
                      {credential.username ||
                        translate(
                          "pm.credential.noUsername",
                          { ns: "starter" },
                          "No username"
                        )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground md:hidden">
                      {folderName(credential, folders, translate)}
                    </p>
                  </div>
                  <p className="hidden truncate text-sm text-muted-foreground md:block">
                    {folderName(credential, folders, translate)}
                  </p>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={translate(
                        "pm.credential.open",
                        { ns: "starter", title: credential.title },
                        "View {{title}}"
                      )}
                      onClick={() => openCredential(credential.id)}
                    >
                      <ArrowUpRight />
                    </Button>
                    <CanAccess
                      resource="pass_credentials"
                      action="destroy"
                      id={credential.id}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={translate(
                          "pm.credential.delete.action",
                          { ns: "starter", title: credential.title },
                          "Delete {{title}}"
                        )}
                        disabled={String(deletingId) === String(credential.id)}
                        onClick={() => void removeCredential(credential)}
                      >
                        <Trash2 className="text-destructive" />
                      </Button>
                    </CanAccess>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </CanAccess>
  );
}

function folderName(
  credential: VaultCredential,
  folders: ReturnType<typeof useVault>["folders"],
  translate: ReturnType<typeof useTranslate>
) {
  if (credential.folderId === null) {
    return translate("pm.filters.unfiled", { ns: "starter" }, "Unfiled");
  }
  return (
    folders.find((item) => String(item.id) === String(credential.folderId))
      ?.name ?? translate("pm.filters.unknownFolder", { ns: "starter" }, "Unknown folder")
  );
}

function getHostname(value: string) {
  try {
    return new URL(value).hostname;
  } catch {
    return value;
  }
}

function dateValue(value?: string) {
  return value ? new Date(value).getTime() : 0;
}
