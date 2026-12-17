import { useTranslate } from "@refinedev/core";
import { AlertTriangle, Clock3, LockKeyhole, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VaultGate } from "@/components/vault/vault-gate";
import { VaultPageHeader } from "@/components/vault/page-header";
import { useVault } from "@/providers/vault-provider";

export function SettingsPage() {
  return (
    <VaultGate>
      <SettingsContent />
    </VaultGate>
  );
}

function SettingsContent() {
  const translate = useTranslate();
  const { lock } = useVault();

  return (
    <div className="space-y-6">
      <VaultPageHeader
        title={translate("pm.settings.title", { ns: "starter" }, "Security settings")}
        description={translate(
          "pm.settings.description",
          { ns: "starter" },
          "Review how this vault protects your credentials and session."
        )}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <SecurityCard
          icon={<ShieldCheck />}
          title={translate(
            "pm.settings.encryption.title",
            { ns: "starter" },
            "Encrypted before saving"
          )}
          description={translate(
            "pm.settings.encryption.description",
            { ns: "starter" },
            "Credential and folder contents are encrypted in your browser with AES-256-GCM. The server stores ciphertext and encryption metadata only."
          )}
        />
        <SecurityCard
          icon={<Clock3 />}
          title={translate(
            "pm.settings.autoLock.title",
            { ns: "starter" },
            "Automatic lock"
          )}
          description={translate(
            "pm.settings.autoLock.description",
            { ns: "starter" },
            "The vault locks after 10 minutes without activity. You can lock it immediately below."
          )}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LockKeyhole className="size-5 text-primary" />
            {translate(
              "pm.settings.masterPassphrase.title",
              { ns: "starter" },
              "Master passphrase"
            )}
          </CardTitle>
          <CardDescription>
            {translate(
              "pm.settings.masterPassphrase.description",
              { ns: "starter" },
              "Your passphrase is never sent to the server and is not recoverable. Keep a secure backup outside this application."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center">
            <AlertTriangle className="size-5 shrink-0 text-amber-600" />
            <p className="flex-1 text-sm text-muted-foreground">
              {translate(
                "pm.settings.recoveryWarning",
                { ns: "starter" },
                "If you lose your master passphrase, encrypted vault contents cannot be restored by an administrator."
              )}
            </p>
            <Button variant="outline" onClick={lock}>
              <LockKeyhole />
              {translate("pm.settings.lockNow", { ns: "starter" }, "Lock vault now")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SecurityCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="text-primary">{icon}</span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
