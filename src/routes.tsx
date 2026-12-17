import {
  ChartNoAxesCombined,
  FolderClosed,
  KeyRound,
  Settings2,
  WandSparkles,
} from "lucide-react";

import { defineAppRoutes } from "@nocobase/portal-sdk/routing";

export const registryRoutesEnabled = false;

export const appRoutes = defineAppRoutes([
  {
    name: "dashboard",
    path: "/dashboard",
    lazy: () =>
      import("@/pages/dashboard").then((module) => ({
        default: module.DashboardPage,
      })),
    resource: {
      meta: {
        label: "Overview",
        i18nKey: "pm.nav.dashboard",
        i18nOptions: { ns: "starter" },
        icon: <ChartNoAxesCombined />,
        priority: 1,
      },
    },
  },
  {
    name: "pass_credentials",
    path: "/vault",
    lazy: () =>
      import("@/pages/vault/list").then((module) => ({
        default: module.VaultListPage,
      })),
    resource: {
      meta: {
        label: "All passwords",
        singularLabel: "Password",
        i18nKey: "pm.nav.vault",
        i18nSingularKey: "pm.nav.vaultSingular",
        i18nOptions: { ns: "starter" },
        icon: <KeyRound />,
        priority: 2,
        canCreate: true,
        canDelete: true,
        acl: { type: "collection" },
      },
    },
    children: [
      {
        name: "pass_credentials.create",
        path: "create",
        resourceAction: "create",
        lazy: () =>
          import("@/pages/vault/credential-form").then((module) => ({
            default: module.CreateCredentialRoute,
          })),
      },
      {
        name: "pass_credentials.edit",
        path: "edit/:id",
        resourceAction: "edit",
        lazy: () =>
          import("@/pages/vault/credential-form").then((module) => ({
            default: module.EditCredentialRoute,
          })),
      },
      {
        name: "pass_credentials.show",
        path: "show/:id",
        resourceAction: "show",
        lazy: () =>
          import("@/pages/vault/credential-detail").then((module) => ({
            default: module.CredentialDetailRoute,
          })),
        children: [
          {
            name: "pass_credentials.show.edit",
            path: "edit",
            lazy: () =>
              import("@/pages/vault/credential-form").then((module) => ({
                default: module.EditCredentialFromDetailRoute,
              })),
          },
        ],
      },
    ],
  },
  {
    name: "pass_folders",
    path: "/folders",
    lazy: () =>
      import("@/pages/folders/list").then((module) => ({
        default: module.FolderListPage,
      })),
    resource: {
      meta: {
        label: "Folders",
        singularLabel: "Folder",
        i18nKey: "pm.nav.folders",
        i18nSingularKey: "pm.nav.folderSingular",
        i18nOptions: { ns: "starter" },
        icon: <FolderClosed />,
        priority: 3,
        canCreate: true,
        canDelete: true,
        acl: { type: "collection" },
      },
    },
    children: [
      {
        name: "pass_folders.create",
        path: "create",
        resourceAction: "create",
        lazy: () =>
          import("@/pages/folders/folder-form").then((module) => ({
            default: module.CreateFolderRoute,
          })),
      },
      {
        name: "pass_folders.edit",
        path: "edit/:id",
        resourceAction: "edit",
        lazy: () =>
          import("@/pages/folders/folder-form").then((module) => ({
            default: module.EditFolderRoute,
          })),
      },
    ],
  },
  {
    name: "password-generator",
    path: "/generator",
    lazy: () =>
      import("@/pages/generator").then((module) => ({
        default: module.PasswordGeneratorPage,
      })),
    resource: {
      meta: {
        label: "Password generator",
        i18nKey: "pm.nav.generator",
        i18nOptions: { ns: "starter" },
        icon: <WandSparkles />,
        priority: 4,
      },
    },
  },
  {
    name: "security-settings",
    path: "/settings",
    lazy: () =>
      import("@/pages/settings").then((module) => ({
        default: module.SettingsPage,
      })),
    resource: {
      meta: {
        label: "Security settings",
        i18nKey: "pm.nav.settings",
        i18nOptions: { ns: "starter" },
        icon: <Settings2 />,
        priority: 5,
      },
    },
  },
]);
