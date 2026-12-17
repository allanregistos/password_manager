import { useTranslate, useWarnAboutChange } from "@refinedev/core";
import {
  resolveRouteSurfaceCloseTo,
  useRouteSurfaceClose,
} from "@nocobase/portal-sdk/routing";
import { useRefineUnsavedChangesGuard, RouteDrawer, RouteDrawerFooter } from "@/extensions/nocobase-route-surfaces";
import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useParams, useResolvedPath } from "react-router";
import { toast } from "sonner";

import { AccessDenied } from "@/components/access-control/access-denied";
import { CanAccess } from "@/components/access-control/can-access";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VaultGate } from "@/components/vault/vault-gate";
import { useVault } from "@/providers/vault-provider";

export function CreateFolderRoute() {
  return (
    <VaultGate>
      <CanAccess resource="pass_folders" action="create" fallback={<AccessDenied />}>
        <FolderForm />
      </CanAccess>
    </VaultGate>
  );
}

export function EditFolderRoute() {
  const { id } = useParams<{ id: string }>();
  return (
    <VaultGate>
      <CanAccess
        resource="pass_folders"
        action="edit"
        id={id}
        fallback={<AccessDenied />}
      >
        <FolderForm id={id} />
      </CanAccess>
    </VaultGate>
  );
}

function FolderForm({ id }: { id?: string }) {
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
            ? translate("pm.folder.edit.title", { ns: "starter" }, "Rename folder")
            : translate("pm.folder.create.title", { ns: "starter" }, "Create folder")
        }
        description={translate(
          "pm.folder.form.description",
          { ns: "starter" },
          "Folder names are encrypted and visible only after you unlock your vault."
        )}
        closeLabel={translate("buttons.close", "Close")}
        closeTo={closeTo}
        beforeClose={beforeClose}
      >
        <FolderFormContent id={id} />
      </RouteDrawer>
      {confirmation}
    </>
  );
}

function FolderFormContent({ id }: { id?: string }) {
  const translate = useTranslate();
  const close = useRouteSurfaceClose();
  const { folders, saveFolder } = useVault();
  const existing = folders.find((folder) => String(folder.id) === String(id));
  const [name, setName] = useState(existing?.name ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const { setWarnWhen } = useWarnAboutChange();
  const isDirty = name !== (existing?.name ?? "");

  useEffect(() => {
    setWarnWhen(isDirty);
    return () => setWarnWhen(false);
  }, [isDirty, setWarnWhen]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      setError(
        translate("pm.folder.name.required", { ns: "starter" }, "Enter a folder name.")
      );
      return;
    }
    if (
      folders.some(
        (folder) =>
          folder.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase() &&
          String(folder.id) !== String(id)
      )
    ) {
      setError(
        translate("pm.folder.name.duplicate", { ns: "starter" }, "A folder with this name already exists.")
      );
      return;
    }

    setSubmitting(true);
    setError(undefined);
    try {
      await saveFolder({ name: normalizedName }, id);
      toast.success(
        translate(
          id ? "pm.folder.save.success" : "pm.folder.create.success",
          { ns: "starter" },
          id ? "Folder updated." : "Folder created."
        )
      );
      close({ skipBeforeClose: true });
    } catch {
      setError(
        translate(
          "pm.folder.save.error",
          { ns: "starter" },
          "Unable to save this folder. Check your permissions and try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return id && !existing ? (
          <div className="p-5">
            <p className="text-sm text-destructive" role="alert">
              {translate(
                "pm.folder.notFound",
                { ns: "starter" },
                "This folder is unavailable."
              )}
            </p>
          </div>
        ) : (
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="space-y-2">
              <Label htmlFor="folder-name">
                {translate("pm.folder.field.name", { ns: "starter" }, "Folder name")}
              </Label>
              <Input
                id="folder-name"
                autoFocus
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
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
                : translate("pm.actions.save", { ns: "starter" }, "Save folder")}
            </Button>
          </RouteDrawerFooter>
        </form>
        );
}
