import {
  useState,
  type FormEvent,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { useTranslate } from "@refinedev/core";
import { Eye, EyeOff, KeyRound, LockKeyhole } from "lucide-react";

import { LoadingState } from "@/components/app-shell/loading-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVault } from "@/providers/vault-provider";

export function VaultGate({ children }: PropsWithChildren) {
  const translate = useTranslate();
  const { status, corruptedRecordCount, reload } = useVault();

  if (status === "loading") return <LoadingState className="min-h-80" />;

  if (status === "error") {
    return (
      <VaultGateCard
        title={translate(
          "pm.vault.loadError.title",
          { ns: "starter" },
          "Unable to load your vault"
        )}
        description={translate(
          "pm.vault.loadError.description",
          { ns: "starter" },
          "Check your connection and permissions, then try again."
        )}
        icon={<LockKeyhole />}
      >
        <Button onClick={reload}>
          {translate("pm.actions.retry", { ns: "starter" }, "Try again")}
        </Button>
      </VaultGateCard>
    );
  }

  if (status === "setup" || status === "locked") {
    return <VaultLockScreen setup={status === "setup"} />;
  }

  return (
    <>
      {corruptedRecordCount > 0 ? (
        <Alert variant="destructive" className="mb-5">
          <AlertTitle>
            {translate(
              "pm.vault.corrupted.title",
              { ns: "starter" },
              "Some records could not be decrypted"
            )}
          </AlertTitle>
          <AlertDescription>
            {translate(
              "pm.vault.corrupted.description",
              { ns: "starter", count: corruptedRecordCount },
              "{{count}} encrypted record(s) were left unchanged. Contact your administrator before deleting or resetting the vault."
            )}
          </AlertDescription>
        </Alert>
      ) : null}
      {children}
    </>
  );
}

function VaultLockScreen({ setup }: { setup: boolean }) {
  const translate = useTranslate();
  const { error, initialize, unlock } = useVault();
  const [passphrase, setPassphrase] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    if (setup && passphrase.length < 14) {
      setFormError(
        translate(
          "pm.vault.passphrase.minimum",
          { ns: "starter" },
          "Use at least 14 characters for your master passphrase."
        )
      );
      return;
    }
    if (setup && passphrase !== confirmation) {
      setFormError(
        translate(
          "pm.vault.passphrase.mismatch",
          { ns: "starter" },
          "The passphrases do not match."
        )
      );
      return;
    }
    if (!passphrase) {
      setFormError(
        translate(
          "pm.vault.passphrase.required",
          { ns: "starter" },
          "Enter your master passphrase."
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      if (setup) {
        await initialize(passphrase);
      } else {
        await unlock(passphrase);
      }
    } catch {
      setFormError(
        translate(
          setup ? "pm.vault.setupError" : "pm.vault.unlockError",
          { ns: "starter" },
          setup
            ? "The encrypted vault could not be initialized. Try again."
            : "Unable to unlock the vault. Check the passphrase and try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const title = setup
    ? translate(
        "pm.vault.setup.title",
        { ns: "starter" },
        "Create your encrypted vault"
      )
    : translate("pm.vault.lock.title", { ns: "starter" }, "Unlock your vault");
  const description = setup
    ? translate(
        "pm.vault.setup.description",
        { ns: "starter" },
        "Create a strong master passphrase. It encrypts your vault in this browser and cannot be recovered if lost."
      )
    : translate(
        "pm.vault.lock.description",
        { ns: "starter" },
        "Your vault is encrypted. Enter your master passphrase to access it."
      );

  return (
    <VaultGateCard title={title} description={description} icon={<KeyRound />}>
      <form className="space-y-4" onSubmit={submit}>
        <div className="space-y-2">
          <Label htmlFor="vault-passphrase">
            {translate(
              "pm.vault.passphrase.label",
              { ns: "starter" },
              "Master passphrase"
            )}
          </Label>
          <div className="relative">
            <Input
              id="vault-passphrase"
              type={visible ? "text" : "password"}
              autoComplete={setup ? "new-password" : "current-password"}
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              autoFocus
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1 right-1"
              aria-label={translate(
                visible ? "pm.actions.hide" : "pm.actions.reveal",
                { ns: "starter" },
                visible ? "Hide passphrase" : "Show passphrase"
              )}
              onClick={() => setVisible((current) => !current)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </Button>
          </div>
        </div>
        {setup ? (
          <div className="space-y-2">
            <Label htmlFor="vault-passphrase-confirm">
              {translate(
                "pm.vault.passphrase.confirm",
                { ns: "starter" },
                "Confirm master passphrase"
              )}
            </Label>
            <Input
              id="vault-passphrase-confirm"
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </div>
        ) : null}
        {error === "unlock" && !formError ? (
          <p role="alert" className="text-sm text-destructive">
            {translate(
              "pm.vault.unlockError",
              { ns: "starter" },
              "Unable to unlock the vault. Check the passphrase and try again."
            )}
          </p>
        ) : null}
        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}
        <Button className="w-full" type="submit" disabled={submitting}>
          {submitting
            ? translate(
                "pm.actions.working",
                { ns: "starter" },
                "Please wait..."
              )
            : setup
              ? translate(
                  "pm.vault.setup.submit",
                  { ns: "starter" },
                  "Create vault"
                )
              : translate(
                  "pm.vault.lock.submit",
                  { ns: "starter" },
                  "Unlock vault"
                )}
        </Button>
      </form>
    </VaultGateCard>
  );
}

function VaultGateCard({
  title,
  description,
  icon,
  children,
}: PropsWithChildren<{
  title: string;
  description: string;
  icon: ReactNode;
}>) {
  return (
    <div className="grid min-h-[65vh] place-items-center">
      <Card className="w-full max-w-lg">
        <CardHeader className="items-center text-center">
          <div className="mb-1 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
            {icon}
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="max-w-sm">{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
