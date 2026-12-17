import { useTranslate } from "@refinedev/core";
import { FolderClosed, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { createRouteSurfaceNavigationState } from "@nocobase/portal-sdk/routing";
import { toast } from "sonner";

import { AccessDenied } from "@/components/access-control/access-denied";
import { CanAccess } from "@/components/access-control/can-access";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VaultGate } from "@/components/vault/vault-gate";
import { VaultPageHeader } from "@/components/vault/page-header";
import type { RecordId } from "@/lib/vault-types";
import { useVault } from "@/providers/vault-provider";

export function FolderListPage() {
  return (
    <VaultGate>
      <FolderListContent />
    </VaultGate>
  );
}

function FolderListContent() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const location = useLocation();
  const { credentials, folders, deleteFolder } = useVault();
  const [deletingId, setDeletingId] = useState<RecordId>();

  const removeFolder = async (id: RecordId, name: string) => {
    const assignedCount = credentials.filter(
      (credential) => String(credential.folderId) === String(id)
    ).length;
    const confirmed = window.confirm(
      translate(
        "pm.folder.delete.confirm",
        { ns: "starter", name, count: assignedCount },
        "Delete “{{name}}”? {{count}} credential(s) will be moved to Unfiled."
      )
    );
    if (!confirmed) return;
    setDeletingId(id);
    try {
      await deleteFolder(id);
      toast.success(
        translate("pm.folder.delete.success", { ns: "starter" }, "Folder deleted.")
      );
    } catch {
      toast.error(
        translate(
          "pm.folder.delete.error",
          { ns: "starter" },
          "Unable to delete this folder. Any credentials already detached remain in Unfiled."
        )
      );
    } finally {
      setDeletingId(undefined);
    }
  };

  return (
    <CanAccess resource="pass_folders" action="list" fallback={<AccessDenied />}>
      <div className="space-y-5">
        <VaultPageHeader
          title={translate("pm.folders.title", { ns: "starter" }, "Folders")}
          description={translate(
            "pm.folders.description",
            { ns: "starter" },
            "Group your encrypted credentials into useful collections."
          )}
        >
          <CanAccess resource="pass_folders" action="create">
            <Button
              onClick={() =>
                navigate("create", {
                  state: createRouteSurfaceNavigationState(location),
                })
              }
            >
              <Plus />
              {translate("pm.folder.create", { ns: "starter" }, "New folder")}
            </Button>
          </CanAccess>
        </VaultPageHeader>

        {folders.length === 0 ? (
          <div className="grid min-h-56 place-items-center rounded-xl border border-dashed bg-card/60 p-8 text-center">
            <div className="max-w-sm space-y-3">
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                <FolderClosed />
              </div>
              <h2 className="font-heading text-lg font-semibold">
                {translate("pm.folders.empty.title", { ns: "starter" }, "No folders yet")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {translate(
                  "pm.folders.empty.description",
                  { ns: "starter" },
                  "Create folders to keep related credentials together."
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {folders.map((folder) => {
              const count = credentials.filter(
                (credential) =>
                  String(credential.folderId) === String(folder.id)
              ).length;
              return (
                <Card key={folder.id}>
                  <CardHeader className="flex-row items-start justify-between gap-3">
                    <CardTitle className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <FolderClosed />
                      </span>
                      <span className="truncate">{folder.name}</span>
                    </CardTitle>
                    <Badge variant="secondary">
                      {translate(
                        "pm.folder.credentialCount",
                        { ns: "starter", count },
                        "{{count}}"
                      )}
                    </Badge>
                  </CardHeader>
                  <CardContent className="flex justify-end gap-2">
                    <CanAccess
                      resource="pass_folders"
                      action="edit"
                      id={folder.id}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          navigate(`edit/${folder.id}`, {
                            state: createRouteSurfaceNavigationState(location),
                          })
                        }
                      >
                        <Pencil />
                        {translate("pm.actions.rename", { ns: "starter" }, "Rename")}
                      </Button>
                    </CanAccess>
                    <CanAccess
                      resource="pass_folders"
                      action="destroy"
                      id={folder.id}
                    >
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={translate(
                          "pm.folder.delete.action",
                          { ns: "starter", name: folder.name },
                          "Delete {{name}}"
                        )}
                        disabled={String(deletingId) === String(folder.id)}
                        onClick={() => void removeFolder(folder.id, folder.name)}
                      >
                        <Trash2 className="text-destructive" />
                      </Button>
                    </CanAccess>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </CanAccess>
  );
}
