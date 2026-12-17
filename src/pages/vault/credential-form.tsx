import { useTranslate, useWarnAboutChange } from "@refinedev/core";
import {
  resolveRouteSurfaceCloseTo,
  useRouteSurfaceClose,
} from "@nocobase/portal-sdk/routing";
import {
  RouteDrawer,
  RouteDrawerFooter,
  useRefineUnsavedChangesGuard,
} from "@/extensions/nocobase-route-surfaces";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useParams, useResolvedPath } from "react-router";
import { toast } from "sonner";

import { AccessDenied } from "@/components/access-control/access-denied";
import { CanAccess } from "@/components/access-control/can-access";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VaultGate } from "@/components/vault/vault-gate";
import type { CredentialPayload, RecordId } from "@/lib/vault-types";
import { findDuplicateCredential } from "@/lib/vault-validation";
import { useVault } from "@/providers/vault-provider";

const EMPTY_CREDENTIAL: CredentialPayload = {
  title: "",
  website: "",
  username: "",
  password: "",
  category: "",
  notes: "",
  tags: [],
  favorite: false,
};

export function CreateCredentialRoute() {
  return (
    <VaultGate>
      <CanAccess resource="pass_credentials" action="create" fallback={<AccessDenied />}>
        <CredentialForm />
      </CanAccess>
    </VaultGate>
  );
}

export function EditCredentialRoute() {
  const { id } = useParams<{ id: string }>();
  return (
    <VaultGate>
      <CanAccess
        resource="pass_credentials"
        action="edit"
        id={id}
        fallback={<AccessDenied />}
      >
        <CredentialForm id={id} />
      </CanAccess>
    </VaultGate>
  );
}

export function EditCredentialFromDetailRoute() {
  const { id } = useParams<{ id: string }>();
  return (
    <VaultGate>
      <CanAccess
        resource="pass_credentials"
        action="edit"
        id={id}
        fallback={<AccessDenied />}
      >
        <CredentialForm id={id} />
      </CanAccess>
    </VaultGate>
  );
}

function CredentialForm({ id }: { id?: string }) {
  const translate = useTranslate();
  const location = useLocation();
  const parent = useResolvedPath("..");
  const { beforeClose, confirmation } = useRefineUnsavedChangesGuard();
  const closeTo = resolveRouteSurfaceCloseTo(location.state, parent);

  return (
    <>
      <RouteDrawer
        title={
          id
            ? translate("pm.credential.edit.title", { ns: "starter" }, "Edit credential")
            : translate("pm.credential.create.title", { ns: "starter" }, "Add credential")
        }
        description={translate(
          "pm.credential.form.description",
          { ns: "starter" },
          "Credential details are encrypted in your browser before they are saved."
        )}
        closeLabel={translate("buttons.close", "Close")}
        closeTo={closeTo}
        beforeClose={beforeClose}
      >
        <CredentialFormContent id={id} />
      </RouteDrawer>
      {confirmation}
    </>
  );
}

function CredentialFormContent({ id }: { id?: string }) {
  const translate = useTranslate();
  const close = useRouteSurfaceClose();
  const { credentials, folders, saveCredential } = useVault();
  const existing = credentials.find(
    (credential) => String(credential.id) === String(id)
  );
  const [values, setValues] = useState<CredentialPayload>(
    existing ?? EMPTY_CREDENTIAL
  );
  const [folderId, setFolderId] = useState<string>(
    existing?.folderId === null || existing?.folderId === undefined
      ? "none"
      : String(existing.folderId)
  );
  const [tagsText, setTagsText] = useState(existing?.tags.join(", ") ?? "");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const { setWarnWhen } = useWarnAboutChange();
  const normalizedTags = tagsText
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const originalValues: CredentialPayload = existing
    ? {
        title: existing.title,
        website: existing.website,
        username: existing.username,
        password: existing.password,
        category: existing.category,
        notes: existing.notes,
        tags: existing.tags,
        favorite: existing.favorite,
      }
    : EMPTY_CREDENTIAL;
  const isDirty =
    JSON.stringify({ ...values, tags: normalizedTags }) !==
      JSON.stringify(originalValues) ||
    folderId !== String(existing?.folderId ?? "none");

  useEffect(() => {
    setWarnWhen(isDirty);
    return () => setWarnWhen(false);
  }, [isDirty, setWarnWhen]);

  const update = <Key extends keyof CredentialPayload>(
    field: Key,
    value: CredentialPayload[Key]
  ) => setValues((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);
    const title = values.title.trim();
    if (!title) {
      setError(
        translate(
          "pm.credential.validation.title",
          { ns: "starter" },
          "Enter a name for this credential."
        )
      );
      return;
    }
    if (values.password.length === 0) {
      setError(
        translate(
          "pm.credential.validation.password",
          { ns: "starter" },
          "Enter a password."
        )
      );
      return;
    }
    if (values.website.trim() && !isWebUrl(values.website.trim())) {
      setError(
        translate(
          "pm.credential.validation.website",
          { ns: "starter" },
          "Enter a valid website URL beginning with http:// or https://."
        )
      );
      return;
    }

    const normalizedValues: CredentialPayload = {
      ...values,
      title,
      website: values.website.trim(),
      username: values.username.trim(),
      category: values.category.trim(),
      tags: [...new Set(tagsText.split(",").map((tag) => tag.trim()).filter(Boolean))],
    };
    const duplicate = findDuplicateCredential(
      normalizedValues,
      credentials,
      id
    );
    if (duplicate) {
      setError(
        translate(
          "pm.credential.validation.duplicate",
          { ns: "starter" },
          "A credential with the same website and username already exists."
        )
      );
      return;
    }
    const selectedFolderId: RecordId | null =
      folderId === "none" ? null : folderId;

    setSubmitting(true);
    try {
      await saveCredential(normalizedValues, selectedFolderId, id);
      toast.success(
        translate(
          id ? "pm.credential.save.success" : "pm.credential.create.success",
          { ns: "starter" },
          id ? "Credential updated." : "Credential added."
        )
      );
      close({ skipBeforeClose: true });
    } catch {
      setError(
        translate(
          "pm.credential.save.error",
          { ns: "starter" },
          "Unable to save this credential. Check your permissions and try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return id && !existing ? (
          <div className="p-5">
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
          </div>
        ) : (
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={submit}
          >
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <div className="space-y-2">
                <Label htmlFor="credential-title">
                  {translate("pm.credential.field.title", { ns: "starter" }, "Name")}
                </Label>
                <Input
                  id="credential-title"
                  autoFocus
                  maxLength={120}
                  required
                  value={values.title}
                  onChange={(event) => update("title", event.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="credential-website">
                    {translate("pm.credential.field.website", { ns: "starter" }, "Website")}
                  </Label>
                  <Input
                    id="credential-website"
                    type="url"
                    placeholder="https://example.com"
                    value={values.website}
                    onChange={(event) => update("website", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="credential-category">
                    {translate("pm.credential.field.category", { ns: "starter" }, "Category")}
                  </Label>
                  <Input
                    id="credential-category"
                    maxLength={60}
                    value={values.category}
                    onChange={(event) => update("category", event.target.value)}
                    placeholder={translate(
                      "pm.credential.category.placeholder",
                      { ns: "starter" },
                      "Work, finance, social..."
                    )}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="credential-username">
                    {translate("pm.credential.field.username", { ns: "starter" }, "Username")}
                  </Label>
                  <Input
                    id="credential-username"
                    autoComplete="off"
                    value={values.username}
                    onChange={(event) => update("username", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="credential-password">
                    {translate("pm.credential.field.password", { ns: "starter" }, "Password")}
                  </Label>
                  <div className="relative">
                    <Input
                      id="credential-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      aria-required="true"
                      value={values.password}
                      onChange={(event) => update("password", event.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-1 right-1"
                      aria-label={translate(
                        showPassword ? "pm.actions.hide" : "pm.actions.reveal",
                        { ns: "starter" },
                        showPassword ? "Hide password" : "Show password"
                      )}
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="credential-folder">
                  {translate("pm.credential.field.folder", { ns: "starter" }, "Folder")}
                </Label>
                <select
                  id="credential-folder"
                  value={folderId}
                  onChange={(event) => setFolderId(event.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none [color-scheme:light] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-popover dark:[color-scheme:dark]"
                >
                  <option value="none" className="bg-popover text-popover-foreground">
                    {translate("pm.filters.unfiled", { ns: "starter" }, "Unfiled")}
                  </option>
                  {folders.map((folder) => (
                    <option
                      key={folder.id}
                      value={String(folder.id)}
                      className="bg-popover text-popover-foreground"
                    >
                      {folder.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="credential-tags">
                  {translate("pm.credential.field.tags", { ns: "starter" }, "Tags")}
                </Label>
                <Input
                  id="credential-tags"
                  value={tagsText}
                  onChange={(event) => setTagsText(event.target.value)}
                  placeholder={translate(
                    "pm.credential.tags.placeholder",
                    { ns: "starter" },
                    "Separate tags with commas"
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="credential-notes">
                  {translate("pm.credential.field.notes", { ns: "starter" }, "Notes")}
                </Label>
                <Textarea
                  id="credential-notes"
                  rows={5}
                  value={values.notes}
                  onChange={(event) => update("notes", event.target.value)}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={values.favorite}
                  onChange={(event) => update("favorite", event.target.checked)}
                  className="size-4 accent-primary"
                />
                {translate(
                  "pm.credential.field.favorite",
                  { ns: "starter" },
                  "Add to quick access"
                )}
              </label>
              {error ? (
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
            <RouteDrawerFooter className="flex-row justify-end">
              <Button type="button" variant="outline" onClick={() => close()}>
                {translate("buttons.cancel", "Cancel")}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? translate("pm.actions.working", { ns: "starter" }, "Please wait...")
                  : translate("pm.actions.save", { ns: "starter" }, "Save credential")}
              </Button>
            </RouteDrawerFooter>
          </form>
        );
}

function isWebUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
