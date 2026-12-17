import {
  useLogout,
  useTranslate,
} from "@refinedev/core";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UserAvatar } from "@/components/app-shell/user-avatar";
import { UserInfo } from "@/components/app-shell/user-info";
import { useSidebar, SidebarTrigger } from "@/components/ui/sidebar";
import { LockKeyhole, LogOutIcon, SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/app-shell/brand";
import { extensionUserMenuItems } from "@/app/extensions";
import { useNavigate } from "react-router";
import { useVault } from "@/providers/vault-provider";

export const Header = () => {
  const { isMobile } = useSidebar();

  return <>{isMobile ? <MobileHeader /> : <DesktopHeader />}</>;
};

function DesktopHeader() {
  const translate = useTranslate();

  return (
    <header
      className={cn(
        "sticky",
        "top-0",
        "flex",
        "h-16",
        "shrink-0",
        "items-center",
        "gap-4",
        "border-b",
        "border-border/70",
        "bg-background/80",
        "px-4",
        "justify-between",
        "backdrop-blur-xl",
        "z-40"
      )}
    >
      <div className="flex items-center gap-3">
        <SidebarTrigger className="size-9 rounded-xl text-muted-foreground hover:text-foreground" />
        <div className="hidden h-5 w-px bg-border sm:block" />
        <span className="hidden text-sm font-medium text-muted-foreground sm:block">
          {translate("shell.workspace", "Password Manager")}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <SettingsLink />
        <VaultLockButton />
        <ThemeToggle />
        <UserDropdown />
      </div>
    </header>
  );
}

function MobileHeader() {
  const { isMobile } = useSidebar();

  return (
    <header
      className={cn(
        "sticky",
        "top-0",
        "flex",
        "h-16",
        "shrink-0",
        "items-center",
        "gap-2",
        "border-b",
        "border-border/70",
        "bg-background/85",
        "px-3",
        "justify-between",
        "backdrop-blur-xl",
        "z-40"
      )}
    >
      <SidebarTrigger
        className={cn(
          "size-9 rounded-xl text-muted-foreground",
          !isMobile && "hidden"
        )}
      />
      <Brand logoClassName="h-6" />
      <div className="flex shrink-0 items-center gap-1">
        <SettingsLink className="size-9" />
        <VaultLockButton className="size-9" />
        <ThemeToggle className="size-9" />
        <UserDropdown />
      </div>
    </header>
  );
}

function SettingsLink({ className }: { className?: string }) {
  const translate = useTranslate();
  const navigate = useNavigate();
  const label = translate("shell.settings", "Settings");

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className={cn(
              "size-10 rounded-xl border-border/70 bg-background/60",
              className
            )}
            aria-label={label}
            onClick={() => navigate("/settings")}
          >
            <SettingsIcon />
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function VaultLockButton({ className }: { className?: string }) {
  const translate = useTranslate();
  const { lock, status } = useVault();
  if (status !== "unlocked") return null;
  const label = translate(
    "pm.settings.lockNow",
    { ns: "starter" },
    "Lock vault now"
  );
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className={cn(
              "size-10 rounded-xl border-border/70 bg-background/60",
              className
            )}
            aria-label={label}
            onClick={lock}
          >
            <LockKeyhole />
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const UserDropdown = () => {
  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const translate = useTranslate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <UserAvatar />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 p-2">
        <div className="px-2 py-2">
          <UserInfo />
        </div>
        {extensionUserMenuItems.map(({ id, Component }) => (
          <Component key={id} />
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="mt-1 min-h-9 cursor-pointer gap-2 px-2 text-muted-foreground focus:text-foreground"
          onClick={() => {
            logout();
          }}
        >
          <LogOutIcon />
          <span>
            {isLoggingOut
              ? translate("auth.signingOut", "Signing out...")
              : translate("auth.signOut", "Sign out")}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

Header.displayName = "Header";
MobileHeader.displayName = "MobileHeader";
DesktopHeader.displayName = "DesktopHeader";
