"use client";

import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Check,
  Download,
  Palette,
  RotateCcw,
  Save,
  Upload,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useStudio } from "@/components/providers/studio-provider";
import { AccountSecurityPanel } from "@/components/auth/account-security-panel";
import { FirebaseIntegrationPanel } from "@/components/settings/firebase-integration-panel";
import { TeamAccessPanel } from "@/components/settings/team-access-panel";
import {
  profileSettingsSchema,
  type ProfileSettingsFormValues,
} from "@/lib/schemas";
import type { PastelVariant, PlatformId } from "@/types/socialpilot";
import { PLATFORM_LIST } from "@/lib/platforms";
import { parseHashtagsInput } from "@/lib/formatters";
import { PlatformIcon } from "@/components/shared/platform-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PASTEL_VARIANTS: {
  id: PastelVariant;
  name: string;
  description: string;
  swatches: string[];
}[] = [
  {
    id: "pastel-dream",
    name: "Warm Stone (Default)",
    description: "Warm ivory canvas #F8F7F4, sand sidebar #F3F1EC & charcoal ink",
    swatches: ["#272727", "#EAE5F4", "#F3F1EC", "#F8F7F4"],
  },
  {
    id: "rose-petal",
    name: "Editorial Sand",
    description: "Slightly deeper stone sidebar #F1EEE8 with crisp card contrast",
    swatches: ["#272727", "#F1E8D9", "#F1EEE8", "#F7F5F2"],
  },
  {
    id: "mint-breeze",
    name: "Crisp Divider",
    description: "Defined stone borders #DFDCD4 with soft sage highlights",
    swatches: ["#272727", "#E4EBDD", "#DFDCD4", "#F8F7F4"],
  },
  {
    id: "sky-whisper",
    name: "Light Paper",
    description: "Lighter alabaster background #FAF9F6 with soft berry accents",
    swatches: ["#272727", "#F4E2E6", "#F4F2ED", "#FAF9F6"],
  },
];

export function SettingsView() {
  const { user: authUser } = useAuth();
  const isAdmin = authUser?.role === "Super Admin";
  const {
    preferences,
    updatePreferences,
    buildExportBundle,
    importExportBundle,
    resetAllDemoData,
  } = useStudio();

  const [defaultHashtagsStr, setDefaultHashtagsStr] = useState(
    preferences.posting.defaultHashtags.join(" ")
  );
  const [defaultTime, setDefaultTime] = useState(
    preferences.posting.defaultScheduleTime
  );
  const [importFeedback, setImportFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const importFileRef = useRef<HTMLInputElement | null>(null);

  const profileForm = useForm<ProfileSettingsFormValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: preferences.profile,
  });

  useEffect(() => {
    profileForm.reset(preferences.profile);
    setDefaultHashtagsStr(preferences.posting.defaultHashtags.join(" "));
    setDefaultTime(preferences.posting.defaultScheduleTime);
  }, [preferences, profileForm]);

  const onSaveProfile = (values: ProfileSettingsFormValues) => {
    updatePreferences((prev) => ({
      ...prev,
      profile: values,
    }));
    toast.success("Profile settings saved.");
  };

  const handleSavePostingDefaults = () => {
    const hashtags = parseHashtagsInput(defaultHashtagsStr);
    updatePreferences((prev) => ({
      ...prev,
      posting: {
        ...prev.posting,
        defaultScheduleTime: defaultTime || "10:00",
        defaultHashtags: hashtags,
      },
    }));
    toast.success("Default posting preferences updated.");
  };

  const toggleDefaultPlatform = (pl: PlatformId) => {
    updatePreferences((prev) => {
      const exists = prev.posting.defaultPlatforms.includes(pl);
      const next = exists
        ? prev.posting.defaultPlatforms.filter((p) => p !== pl)
        : [...prev.posting.defaultPlatforms, pl];
      return {
        ...prev,
        posting: {
          ...prev.posting,
          defaultPlatforms: next,
        },
      };
    });
  };

  const handleExportJson = () => {
    const bundle = buildExportBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flowdesk-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported local workspace data as JSON.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const result = importExportBundle(text);
      if (result.ok) {
        setImportFeedback({ type: "success", message: result.message });
        toast.success(result.message);
      } else {
        setImportFeedback({ type: "error", message: result.message });
        toast.error(result.message);
      }
    } catch {
      const msg = "Could not read the selected file.";
      setImportFeedback({ type: "error", message: msg });
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Account, Password & Sign Out */}
      <AccountSecurityPanel />

      {/* Firebase Authentication & Integration Status (Super Admin) */}
      <FirebaseIntegrationPanel />

      {/* Admin Team & Role Access */}
      <TeamAccessPanel />

      {/* Profile Settings */}
      <section className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[#272727]">
            Profile settings
          </h2>
          <p className="text-xs text-[#686761]">
            Personalize your studio name, display identity, and bio used in post
            previews.
          </p>
        </div>

        <form
          onSubmit={profileForm.handleSubmit(onSaveProfile)}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-name" className="text-xs font-semibold">
                Display name
              </Label>
              <Input
                id="prof-name"
                className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF]"
                {...profileForm.register("displayName")}
              />
              {profileForm.formState.errors.displayName && (
                <p className="text-xs text-[#272727]">
                  {profileForm.formState.errors.displayName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-email" className="text-xs font-semibold">
                Email
              </Label>
              <Input
                id="prof-email"
                type="email"
                className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF]"
                {...profileForm.register("email")}
              />
              {profileForm.formState.errors.email && (
                <p className="text-xs text-[#272727]">
                  {profileForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-role" className="text-xs font-semibold">
                Role
              </Label>
              <Input
                id="prof-role"
                className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF]"
                {...profileForm.register("role")}
              />
              {profileForm.formState.errors.role && (
                <p className="text-xs text-[#272727]">
                  {profileForm.formState.errors.role.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-studio" className="text-xs font-semibold">
                Workspace / studio name
              </Label>
              <Input
                id="prof-studio"
                className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF]"
                {...profileForm.register("studioName")}
              />
              {profileForm.formState.errors.studioName && (
                <p className="text-xs text-[#272727]">
                  {profileForm.formState.errors.studioName.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-bio" className="text-xs font-semibold">
              Studio bio
            </Label>
            <Textarea
              id="prof-bio"
              rows={2}
              className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]"
              {...profileForm.register("bio")}
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              className="h-9 gap-1.5 rounded-md bg-[#272727] px-4 text-xs font-medium text-[#FFFFFF] hover:bg-[#3B3B38]"
            >
              <Save className="size-3.5" />
              Save profile
            </Button>
          </div>
        </form>
      </section>

      {/* Appearance & Surface Contrast Preferences */}
      <section className="space-y-5 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-6">
        <div className="flex items-center gap-2">
          <Palette className="size-4 text-[#272727]" />
          <div>
            <h2 className="text-base font-semibold text-[#272727]">
              Appearance &amp; workspace preferences
            </h2>
            <p className="text-xs text-[#686761]">
              Choose your preferred monochrome contrast preset and workspace
              layout density.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {PASTEL_VARIANTS.map((variant) => {
            const active =
              preferences.appearance.pastelVariant === variant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => {
                  updatePreferences((prev) => ({
                    ...prev,
                    appearance: {
                      ...prev.appearance,
                      pastelVariant: variant.id,
                    },
                  }));
                  toast.success(`Switched preset to ${variant.name}.`);
                }}
                className={`rounded-lg border p-4 text-left transition-colors ${
                  active
                    ? "border-[#786494] bg-[#EAE5F4]/35"
                    : "border-[#E8E5DE] bg-[#FFFFFF] hover:bg-[#EFEEE9]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {variant.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="size-4 rounded-sm border border-[#E8E5DE]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {active && (
                    <span className="flex size-5 items-center justify-center rounded-md bg-[#EAE5F4] text-[#786494]">
                      <Check className="size-3" />
                    </span>
                  )}
                </div>
                <p className="mt-3 text-xs font-semibold text-[#272727]">
                  {variant.name}
                </p>
                <p className="mt-1 text-[11px] text-[#686761]">
                  {variant.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
            <div>
              <p className="text-xs font-semibold text-[#272727]">
                Show demo &amp; simulation badges
              </p>
              <p className="text-[11px] text-[#686761]">
                Clearly tag simulated analytics and demo accounts
              </p>
            </div>
            <Switch
              checked={preferences.appearance.showDemoBadges}
              onCheckedChange={(checked) =>
                updatePreferences((prev) => ({
                  ...prev,
                  appearance: { ...prev.appearance, showDemoBadges: checked },
                }))
              }
            />
          </div>

          <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
            <div>
              <p className="text-xs font-semibold text-[#272727]">
                Collapsed desktop sidebar
              </p>
              <p className="text-[11px] text-[#686761]">
                Use icon-only sidebar width by default
              </p>
            </div>
            <Switch
              checked={preferences.appearance.sidebarCollapsed}
              onCheckedChange={(checked) =>
                updatePreferences((prev) => ({
                  ...prev,
                  appearance: {
                    ...prev.appearance,
                    sidebarCollapsed: checked,
                  },
                }))
              }
            />
          </div>
        </div>
      </section>

      {/* Default Posting & Notification Preferences */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-6">
          <div>
            <h2 className="text-base font-semibold text-[#272727]">
              Default posting preferences
            </h2>
            <p className="text-xs text-[#686761]">
              Pre-fill new posts in the composer with your preferred channels
              and tags.
            </p>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold">Default platforms</Label>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_LIST.map((pl) => {
                const selected =
                  preferences.posting.defaultPlatforms.includes(pl.id);
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => toggleDefaultPlatform(pl.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? "border-[#272727] bg-[#272727] text-[#FFFFFF]"
                        : "border-[#E8E5DE] bg-[#FFFFFF] text-[#686761] hover:bg-[#EFEEE9]"
                    }`}
                  >
                    <PlatformIcon platform={pl.id} className="size-3.5" />
                    <span>{pl.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="def-time" className="text-xs font-semibold">
                Default schedule time
              </Label>
              <Input
                id="def-time"
                type="time"
                value={defaultTime}
                onChange={(e) => setDefaultTime(e.target.value)}
                className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF]"
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-3 py-2">
              <span className="text-xs font-medium text-[#272727]">
                Auto-append default hashtags
              </span>
              <Switch
                checked={preferences.posting.autoAppendHashtags}
                onCheckedChange={(checked) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    posting: { ...prev.posting, autoAppendHashtags: checked },
                  }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="def-tags" className="text-xs font-semibold">
              Default hashtags
            </Label>
            <Input
              id="def-tags"
              value={defaultHashtagsStr}
              onChange={(e) => setDefaultHashtagsStr(e.target.value)}
              placeholder="#Flowdesk #CreativeWorkflow"
              className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF]"
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handleSavePostingDefaults}
              className="h-9 rounded-md bg-[#272727] px-4 text-xs font-medium text-[#FFFFFF] hover:bg-[#3B3B38]"
            >
              Save posting defaults
            </Button>
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="space-y-4 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-6">
          <div>
            <h2 className="text-base font-semibold text-[#272727]">
              Notification preferences
            </h2>
            <p className="text-xs text-[#686761]">
              Control in-app studio reminders and queue alerts.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
              <div>
                <p className="text-xs font-semibold text-[#272727]">
                  Schedule reminders
                </p>
                <p className="text-[11px] text-[#686761]">
                  Surface upcoming planned slots in the notification menu
                </p>
              </div>
              <Switch
                checked={preferences.notifications.scheduleReminders}
                onCheckedChange={(checked) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    notifications: {
                      ...prev.notifications,
                      scheduleReminders: checked,
                    },
                  }))
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
              <div>
                <p className="text-xs font-semibold text-[#272727]">
                  Queue &amp; account alerts
                </p>
                <p className="text-[11px] text-[#686761]">
                  Highlight posts or demo accounts needing attention
                </p>
              </div>
              <Switch
                checked={preferences.notifications.queueAlerts}
                onCheckedChange={(checked) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    notifications: {
                      ...prev.notifications,
                      queueAlerts: checked,
                    },
                  }))
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
              <div>
                <p className="text-xs font-semibold text-[#272727]">
                  Weekly studio summary
                </p>
                <p className="text-[11px] text-[#686761]">
                  Show weekly planning recap cues on the Overview dashboard
                </p>
              </div>
              <Switch
                checked={preferences.notifications.weeklySummary}
                onCheckedChange={(checked) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    notifications: {
                      ...prev.notifications,
                      weeklySummary: checked,
                    },
                  }))
                }
              />
            </div>
            <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
              <div>
                <p className="text-xs font-semibold text-[#272727]">
                  Overdue task alerts
                </p>
                <p className="text-[11px] text-[#686761]">
                  Surface smart reminders when client tasks hit or pass due dates
                </p>
              </div>
              <Switch
                checked={preferences.notifications.overdueTaskAlerts ?? true}
                onCheckedChange={(checked) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    notifications: {
                      ...prev.notifications,
                      overdueTaskAlerts: checked,
                    },
                  }))
                }
              />
            </div>
            <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
              <div>
                <p className="text-xs font-semibold text-[#272727]">
                  Approval stall alerts
                </p>
                <p className="text-[11px] text-[#686761]">
                  Highlight posts waiting in Client Approval for over 48 hours
                </p>
              </div>
              <Switch
                checked={preferences.notifications.approvalStallAlerts ?? true}
                onCheckedChange={(checked) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    notifications: {
                      ...prev.notifications,
                      approvalStallAlerts: checked,
                    },
                  }))
                }
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
              <div>
                <p className="text-xs font-semibold text-[#272727]">
                  Upcoming deadline lead time
                </p>
                <p className="text-[11px] text-[#686761]">
                  How early Smart Reminders flag upcoming scheduled posts and due dates
                </p>
              </div>
              <Select
                value={String(preferences.notifications.reminderLeadHours ?? 48)}
                onValueChange={(value) => {
                  if (typeof value !== "string") return;
                  const parsed = Number(value);
                  if (!Number.isFinite(parsed)) return;
                  updatePreferences((prev) => ({
                    ...prev,
                    notifications: {
                      ...prev.notifications,
                      reminderLeadHours: parsed,
                    },
                  }));
                }}
              >
                <SelectTrigger className="h-9 w-36 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  <SelectItem value="12">12 hours before</SelectItem>
                  <SelectItem value="24">24 hours before</SelectItem>
                  <SelectItem value="48">48 hours before</SelectItem>
                  <SelectItem value="72">72 hours before</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Data Management (Admin Only) */}
      {isAdmin && (
      <section className="space-y-4 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-6">
        <div>
          <h2 className="text-base font-semibold text-[#272727]">
            Data management &amp; backups
          </h2>
          <p className="text-xs text-[#686761]">
            Export your local posts, demo accounts, preferences, and AI history
            as JSON, import a validated backup, or restore initial sample data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportJson}
            className="h-9 gap-2 rounded-md border-[#E8E5DE] bg-[#FFFFFF] px-4 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
          >
            <Download className="size-4" />
            Export local data (JSON)
          </Button>

          <input
            ref={importFileRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => importFileRef.current?.click()}
            className="h-9 gap-2 rounded-md border-[#E8E5DE] bg-[#FFFFFF] px-4 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
          >
            <Upload className="size-4" />
            Import JSON backup
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setResetConfirmOpen(true)}
            className="h-9 gap-2 rounded-md border-[#E8CDD3] bg-[#F4E2E6]/60 px-4 text-xs font-medium text-[#A65F75] hover:bg-[#F4E2E6]"
          >
            <RotateCcw className="size-4" />
            Reset demo data
          </Button>
        </div>

        {importFeedback && (
          <div
            className={`rounded-md border p-3.5 text-xs ${
              importFeedback.type === "success"
                ? "border-[#D3DEC8] bg-[#E4EBDD] text-[#53664D]"
                : "border-[#E8CDD3] bg-[#F4E2E6] text-[#A65F75]"
            }`}
          >
            {importFeedback.message}
          </div>
        )}
      </section>
      )}

      {/* Reset Demo Data Confirmation */}
      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset All Demo Data?"
        description="This will replace your current posts, demo accounts, preferences, and local IndexedDB media library with the original sample dataset. Export a JSON backup first if you want to keep your edits."
        confirmLabel="Reset to Sample Data"
        onConfirm={async () => {
          await resetAllDemoData();
          setImportFeedback(null);
          toast.success("Workspace restored to initial sample demo data.");
        }}
      />
    </div>
  );
}
