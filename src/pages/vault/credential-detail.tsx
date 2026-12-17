import { useGetLocale, useTranslate } from "@refinedev/core";
import {
  createRouteSurfaceNavigationState,
  resolveRouteSurfaceCloseTo,
  useRouteSurfaceClose,
} from "@nocobase/portal-sdk/routing";
import { RouteDrawer } from "@/extensions/nocobase-route-surfaces";
import {
  ArrowUpRight,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  useLocation,
  useNavigate,
  useOutlet,
  useParams,
  useResolvedPath,
} from "react-router";
import { toast } from "sonner";

import { AccessDenied } from "@/components/access-control/access-denied";
import { CanAccess } from "@/components/access-control/can-access";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { VaultGate } from "@/components/vault/vault-gate";
import type { VaultCredential } from "@/lib/vault-types";
import { useVault } from "@/providers/vault-provider";

export function CredentialDetailRoute() {
  const { id } = useParams<{ id: string }>();
  return (
    <VaultGate>
      <CanAccess
        resource="pass_credentials"
        action="show"
        id={id}
        fallback={<AccessDenied />}
      >
        <CredentialDetail />
      </CanAccess>
    </VaultGate>
  );
}

function CredentialDetail() {
  const translate = useTranslate();
  const getLocale = useGetLocale();
  const locale = getLocale();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const parent = useResolvedPath("..");
  const nested = useOutlet();
  const { credentials, folders } = useVault();
  const [showPassword, setShowPassword] = useState(false);
  const credential = credentials.find(
    (item) => String(item.id) === String(id)
  );
  const returnTo = resolveRouteSurfaceCloseTo(location.state, parent);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(
        translate(
          "pm.credential.copy.success",
          { ns: "starter", label },
          "{{label}} copied to clipboard."
        )
      );
    } catch {
      toast.error(
        translate(
          "pm.credential.copy.error",
          { ns: "starter" },
          "Clipboard access is unavailable in this browser."
        )
      );
    }
  };

  const folderName = folders.find(
    (folder) => String(folder.id) === String(credential?.folderId)
  )?.name;
  const formatDate = (value?: string) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(value))
      : "—";

  return (
    <RouteDrawer
      title={
        credential?.title ??
        translate("pm.credential.detail.title", { ns: "starter" }, "Credential")
      }
      description={translate(
        "pm.credential.detail.description",
        { ns: "starter" },
        "Sensitive values remain encrypted on the server and hidden until you reveal them."
      )}
      closeLabel={translate("buttons.close", "Close")}
      closeTo={returnTo}
      nested={nested}
      actions={
        <CredentialDetailActions
          id={id}
          onEdit={() => setShowPassword(false)}
        />
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {!credential ? (
          <Alert variant="destructive">
            <AlertTitle>
              {translate(
                "pm.credential.notFound.title",
                { ns: "starter" },
                "Credential unavailable"
              )}
            </AlertTitle>
            <AlertDescription>
              {translate(
                "pm.credential.notFound.description",
                { ns: "starter" },
                "This credential could not be decrypted or is no longer available."
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {credential.category ? (
                <Badge variant="secondary">{credential.category}</Badge>
              ) : null}
              {folderName ? <Badge variant="outline">{folderName}</Badge> : null}
              {credential.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
            {credential.website ? (
              <a
                href={safeWebsiteUrl(credential.website)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
              >
                {credential.website}
                <ArrowUpRight className="size-4" />
              </a>
            ) : null}
            <Separator />
            <CredentialValue
              label={translate(
                "pm.credential.field.username",
                { ns: "starter" },
                "Username"
              )}
              value={credential.username}
              empty={translate(
                "pm.credential.empty.username",
                { ns: "starter" },
                "No username saved"
              )}
              copyLabel={translate(
                "pm.credential.copy.username",
                { ns: "starter" },
                "Copy username"
              )}
              onCopy={() =>
                void copy(
                  credential.username,
                  translate(
                    "pm.credential.field.username",
                    { ns: "starter" },
                    "Username"
                  )
                )
              }
            />
            <div className="space-y-2">
              <p className="text-sm font-medium">
                {translate(
                  "pm.credential.field.password",
                  { ns: "starter" },
                  "Password"
                )}
              </p>
              <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-2">
                <code className="min-w-0 flex-1 truncate px-1 text-sm">
                  {showPassword
                    ? credential.password ||
                      translate(
                        "pm.credential.empty.password",
                        { ns: "starter" },
                        "No password saved"
                      )
                    : "••••••••••••"}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={translate(
                    showPassword ? "pm.actions.hide" : "pm.actions.reveal",
                    { ns: "starter" },
                    showPassword ? "Hide password" : "Reveal password"
                  )}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
                {credential.password ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={translate(
                      "pm.credential.copy.password",
                      { ns: "starter" },
                      "Copy password"
                    )}
                    onClick={() =>
                      void copy(
                        credential.password,
                        translate(
                          "pm.credential.field.password",
                          { ns: "starter" },
                          "Password"
                        )
                      )
                    }
                  >
                    <Copy />
                  </Button>
                ) : null}
              </div>
            </div>
            {credential.notes ? (
              <section className="space-y-2">
                <p className="text-sm font-medium">
                  {translate(
                    "pm.credential.field.notes",
                    { ns: "starter" },
                    "Notes"
                  )}
                </p>
                <p className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 text-sm">
                  {credential.notes}
                </p>
              </section>
            ) : null}
            <Separator />
            <dl className="grid gap-3 text-xs text-muted-foreground sm:grid-cols-2">
              <div>
                <dt>
                  {translate(
                    "pm.credential.createdAt",
                    { ns: "starter" },
                    "Created"
                  )}
                </dt>
                <dd className="mt-1 text-foreground">
                  {formatDate(credential.createdAt)}
                </dd>
              </div>
              <div>
                <dt>
                  {translate(
                    "pm.credential.updatedAt",
                    { ns: "starter" },
                    "Last updated"
                  )}
                </dt>
                <dd className="mt-1 text-foreground">
                  {formatDate(credential.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </RouteDrawer>
  );
}

function CredentialDetailActions({
  id,
  onEdit,
}: {
  id?: string;
  onEdit(): void;
}) {
  const translate = useTranslate();
  const navigate = useNavigate();
  const location = useLocation();
  const close = useRouteSurfaceClose();
  const { credentials, saveCredential, deleteCredential } = useVault();
  const [working, setWorking] = useState(false);
  const credential = credentials.find(
    (item) => String(item.id) === String(id)
  );

  if (!credential) return null;

  const edit = () => {
    onEdit();
    navigate("edit", {
      state: createRouteSurfaceNavigationState(location),
    });
  };

  const toggleFavorite = async () => {
    setWorking(true);
    try {
      await saveCredential(
        { ...credential, favorite: !credential.favorite },
        credential.folderId,
        credential.id
      );
    } catch {
      toast.error(
        translate(
          "pm.credential.save.error",
          { ns: "starter" },
          "Unable to save this credential. Check your permissions and try again."
        )
      );
    } finally {
      setWorking(false);
    }
  };

  const remove = async () => {
    const confirmed = window.confirm(
      translate(
        "pm.credential.delete.confirm",
        { ns: "starter", title: credential.title },
        "Delete “{{title}}” from your vault? This cannot be undone."
      )
    );
    if (!confirmed) return;
    setWorking(true);
    try {
      await deleteCredential(credential.id);
      toast.success(
        translate(
          "pm.credential.delete.success",
          { ns: "starter" },
          "Credential deleted."
        )
      );
      close({ skipBeforeClose: true });
    } catch {
      toast.error(
        translate(
          "pm.credential.delete.error",
          { ns: "starter" },
          "Unable to delete this credential. Check your permissions and try again."
        )
      );
      setWorking(false);
    }
  };

  return (
    <>
      <CanAccess
        resource="pass_credentials"
        action="edit"
        id={credential.id}
      >
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={translate(
            "pm.credential.favorite.toggle",
            { ns: "starter" },
            "Toggle favorite"
          )}
          disabled={working}
          onClick={() => void toggleFavorite()}
        >
          <Star
            className={
              credential.favorite ? "fill-current text-amber-500" : undefined
            }
          />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={translate(
            "pm.actions.edit",
            { ns: "starter" },
            "Edit credential"
          )}
          onClick={edit}
        >
          <Pencil />
        </Button>
      </CanAccess>
      <CanAccess
        resource="pass_credentials"
        action="destroy"
        id={credential.id}
      >
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          aria-label={translate(
            "pm.credential.delete.action",
            { ns: "starter", title: credential.title },
            "Delete {{title}}"
          )}
          disabled={working}
          onClick={() => void remove()}
        >
          <Trash2 />
        </Button>
      </CanAccess>
    </>
  );
}

function CredentialValue({
  label,
  value,
  empty,
  copyLabel,
  onCopy,
}: {
  label: string;
  value: string;
  empty: string;
  copyLabel: string;
  onCopy(): void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-2">
        <span className="min-w-0 flex-1 truncate px-1 text-sm">
          {value || <span className="text-muted-foreground">{empty}</span>}
        </span>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={copyLabel}
            onClick={onCopy}
          >
            <Copy />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function safeWebsiteUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
