import { useTranslate } from "@refinedev/core";
import { Copy, RefreshCw, ShieldCheck, WandSparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VaultPageHeader } from "@/components/vault/page-header";
import { generatePassword, type PasswordGeneratorOptions } from "@/lib/password-generator";

const INITIAL_OPTIONS: PasswordGeneratorOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: true,
};

export function PasswordGeneratorPage() {
  const translate = useTranslate();
  const [options, setOptions] = useState(INITIAL_OPTIONS);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  const update = <Key extends keyof PasswordGeneratorOptions>(
    key: Key,
    value: PasswordGeneratorOptions[Key]
  ) => setOptions((current) => ({ ...current, [key]: value }));

  const generate = () => {
    try {
      setPassword(generatePassword(options));
      setError(false);
    } catch {
      setError(true);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      toast.success(
        translate(
          "pm.generator.copy.success",
          { ns: "starter" },
          "Generated password copied."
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

  return (
    <div className="space-y-6">
      <VaultPageHeader
        title={translate(
          "pm.generator.title",
          { ns: "starter" },
          "Password generator"
        )}
        description={translate(
          "pm.generator.description",
          { ns: "starter" },
          "Generate strong passwords locally with your browser’s cryptographic random-number generator."
        )}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <WandSparkles className="size-5 text-primary" />
              {translate(
                "pm.generator.options.title",
                { ns: "starter" },
                "Password options"
              )}
            </CardTitle>
            <CardDescription>
              {translate(
                "pm.generator.options.description",
                { ns: "starter" },
                "Choose the length and character types to include."
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="generator-length">
                {translate(
                  "pm.generator.length",
                  { ns: "starter" },
                  "Length"
                )}
              </Label>
              <div className="flex items-center gap-3">
                <input
                  id="generator-length"
                  type="range"
                  min={8}
                  max={128}
                  value={options.length}
                  onChange={(event) => update("length", Number(event.target.value))}
                  className="w-full accent-primary"
                />
                <Input
                  type="number"
                  min={8}
                  max={128}
                  value={options.length}
                  onChange={(event) => update("length", Number(event.target.value))}
                  className="w-24"
                  aria-label={translate(
                    "pm.generator.length",
                    { ns: "starter" },
                    "Length"
                  )}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Option
                checked={options.uppercase}
                label={translate(
                  "pm.generator.uppercase",
                  { ns: "starter" },
                  "Uppercase letters (A–Z)"
                )}
                onChange={(checked) => update("uppercase", checked)}
              />
              <Option
                checked={options.lowercase}
                label={translate(
                  "pm.generator.lowercase",
                  { ns: "starter" },
                  "Lowercase letters (a–z)"
                )}
                onChange={(checked) => update("lowercase", checked)}
              />
              <Option
                checked={options.numbers}
                label={translate(
                  "pm.generator.numbers",
                  { ns: "starter" },
                  "Numbers (0–9)"
                )}
                onChange={(checked) => update("numbers", checked)}
              />
              <Option
                checked={options.symbols}
                label={translate(
                  "pm.generator.symbols",
                  { ns: "starter" },
                  "Symbols"
                )}
                onChange={(checked) => update("symbols", checked)}
              />
              <Option
                checked={options.excludeAmbiguous}
                label={translate(
                  "pm.generator.excludeAmbiguous",
                  { ns: "starter" },
                  "Exclude ambiguous characters (I, l, 1, O, 0)"
                )}
                onChange={(checked) => update("excludeAmbiguous", checked)}
              />
            </div>
            {error ? (
              <Alert variant="destructive">
                <AlertTitle>
                  {translate(
                    "pm.generator.invalid.title",
                    { ns: "starter" },
                    "Choose at least one character type"
                  )}
                </AlertTitle>
                <AlertDescription>
                  {translate(
                    "pm.generator.invalid.description",
                    { ns: "starter" },
                    "The length must be between 8 and 128 and cover each selected type."
                  )}
                </AlertDescription>
              </Alert>
            ) : null}
            <Button className="w-full sm:w-auto" onClick={generate}>
              <RefreshCw />
              {translate(
                "pm.generator.generate",
                { ns: "starter" },
                "Generate password"
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>
              {translate(
                "pm.generator.result.title",
                { ns: "starter" },
                "Generated password"
              )}
            </CardTitle>
            <CardDescription>
              {translate(
                "pm.generator.result.description",
                { ns: "starter" },
                "This password is generated in your browser and is not saved."
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              aria-live="polite"
              className="min-h-24 break-all rounded-lg border bg-muted/40 p-4 font-mono text-lg leading-relaxed"
            >
              {password ||
                translate(
                  "pm.generator.result.placeholder",
                  { ns: "starter" },
                  "Your password will appear here."
                )}
            </div>
            <Button
              variant="outline"
              className="w-full"
              disabled={!password}
              onClick={() => void copy()}
            >
              <Copy />
              {translate(
                "pm.generator.copy",
                { ns: "starter" },
                "Copy password"
              )}
            </Button>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0" />
              {translate(
                "pm.generator.local",
                { ns: "starter" },
                "Cryptographic randomness is provided by your browser."
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Option({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange(checked: boolean): void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm hover:bg-muted/30">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-4 accent-primary"
      />
      <span>{label}</span>
    </label>
  );
}
