import { LockKeyhole } from "lucide-react";
import { useTranslate } from "@refinedev/core";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
};

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center overflow-hidden",
        className
      )}
    >
      <LockKeyhole className="size-5 text-primary" aria-hidden="true" />
    </span>
  );
}

export function BrandWordmark({ className }: BrandLogoProps) {
  const translate = useTranslate();
  return (
    <span
      className={cn(
        "inline-flex h-8 shrink-0 items-center overflow-hidden",
        className
      )}
    >
      <span className="font-heading text-sm font-semibold tracking-tight text-foreground">
        {translate("brand.name", { ns: "starter" }, "Password Manager")}
      </span>
    </span>
  );
}
type BrandProps = {
  className?: string;
  logoClassName?: string;
  showText?: boolean;
};

export function Brand({
  className,
  logoClassName,
  showText = true,
}: BrandProps) {
  return (
    <div className={cn("flex min-w-0 items-center", className)}>
      {showText ? (
        <BrandWordmark className={logoClassName} />
      ) : (
        <BrandLogo className={logoClassName} />
      )}
    </div>
  );
}
