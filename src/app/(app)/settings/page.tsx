"use client";

import { ReadyGate } from "@/components/app-shell";

import * as React from "react";
import { format } from "date-fns";
import { Download, LogOut, RotateCcw, Trash2, Upload } from "lucide-react";
import { logout } from "@/server/auth-actions";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { setThemePref, useThemePref, type ThemePref } from "@/lib/theme";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import * as repo from "@/lib/repo";
import type { DateFormat, Settings, TimeFormat } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, Field, PageHeader, SimpleSelect } from "@/components/kit";
import { FormPendingIcon, Spinner } from "@/components/spinner";
import { cn } from "@/lib/utils";

function SettingsPageContent() {
  const store = useStore();
  const { settings, mutate } = store;
  const save = (patch: Partial<Settings>, msg = "Preferences saved") =>
    mutate(() => repo.saveSettings({ ...settings, ...patch }), msg);

  const sample = {
    goals: store.mainGoals.filter((g) => g.is_sample).length + store.monthlyGoals.filter((g) => g.is_sample).length + store.weeklyGoals.filter((g) => g.is_sample).length,
    tasks: store.tasks.filter((t) => t.is_sample).length,
    resources: store.resources.filter((r) => r.is_sample).length,
  };
  const sampleTotal = sample.goals + sample.tasks + sample.resources;
  const sampleDate = new Date(2026, 0, 15);

  return (
    <div className="grid gap-6">
      <PageHeader title="Settings" />

      <Section title="Profile">
        <ProfileForm key={settings.name} />
      </Section>

      <Section title="Appearance">
        <AppearanceField />
      </Section>

      <Section title="Preferences">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Week starts on">
            <SimpleSelect
              value={String(settings.week_starts_on)}
              onChange={(v) => save({ week_starts_on: v === "0" ? 0 : 1 })}
              options={[
                { value: "1", label: "Monday" },
                { value: "0", label: "Sunday" },
              ]}
            />
          </Field>
          <Field label="Date format">
            <SimpleSelect
              value={settings.date_format}
              onChange={(v) => save({ date_format: v as DateFormat })}
              options={(["MMM d, yyyy", "d MMM yyyy", "yyyy-MM-dd"] as DateFormat[]).map((f) => ({
                value: f,
                label: format(sampleDate, f),
              }))}
            />
          </Field>
          <Field label="Time format">
            <SimpleSelect
              value={settings.time_format}
              onChange={(v) => save({ time_format: v as TimeFormat })}
              options={[
                { value: "12h", label: "12-hour (7:30 PM)" },
                { value: "24h", label: "24-hour (19:30)" },
              ]}
            />
          </Field>
          <Field label="Task priority">
            <SimpleSelect
              value={settings.show_priority ? "on" : "off"}
              onChange={(v) => save({ show_priority: v === "on" })}
              options={[
                { value: "on", label: "Show priority" },
                { value: "off", label: "Hide priority" },
              ]}
            />
          </Field>
        </div>
      </Section>

      <DataSection />

      {/* <Section title="Sample data">
        <p className="text-sm text-muted-foreground">
          {sampleTotal === 0
            ? "No sample data."
            : `${sample.goals} goals, ${sample.tasks} tasks, ${sample.resources} resources. Edit one to make it yours.`}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ConfirmButton
            icon={<Trash2 />}
            label="Remove sample data"
            disabled={sampleTotal === 0}
            title="Remove all sample data?"
            description="Your own items are kept."
            confirmLabel="Remove sample data"
            run={() => mutate(() => repo.removeSampleData(), "Sample data removed")}
          />
          <ConfirmButton
            icon={<RotateCcw />}
            label={sampleTotal === 0 ? "Restore sample data" : "Reset sample data"}
            title={sampleTotal === 0 ? "Restore sample data?" : "Reset sample data?"}
            description="Your own items are kept."
            confirmLabel={sampleTotal === 0 ? "Restore" : "Reset"}
            destructive={false}
            run={() => mutate(() => repo.resetSampleData(), "Sample data refreshed")}
          />
        </div>
      </Section> */}

      <Section title="Account">
        <form action={logout}>
          <Button type="submit" variant="outline">
            <FormPendingIcon>
              <LogOut />
            </FormPendingIcon>{" "}
            Sign out
          </Button>
        </form>
      </Section>

      <Section title="How progress works">
        <ul className="grid gap-2 text-sm text-muted-foreground">
          <li>Progress = tasks done ÷ tasks planned.</li>
          <li>Each task counts once toward its goal.</li>
          <li>Weekly tasks count toward the week and their goals, not toward a single day.</li>
          <li>A weekly goal is done when all of its tasks are done. It can&apos;t be ticked off by hand.</li>
          <li>Marking a monthly goal done doesn&apos;t complete its tasks.</li>
        </ul>
      </Section>
    </div>
  );
}

function AppearanceField() {
  const theme = useThemePref();
  return (
    <Field label="Theme" className="sm:max-w-xs">
      <SimpleSelect
        value={theme}
        onChange={(v) => setThemePref(v as ThemePref)}
        options={[
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
          { value: "blue", label: "Blue" },
          { value: "system", label: "Match system" },
        ]}
      />
    </Field>
  );
}

function ProfileForm() {
  const { settings, mutate } = useStore();
  const [name, setName] = React.useState(settings.name);
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() !== settings.name)
          mutate(() => repo.saveSettings({ ...settings, name: name.trim() }), "Profile saved");
      }}
    >
      <Field label="Your name" htmlFor="name" className="flex-1">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="h-9" placeholder="e.g. Anu" />
      </Field>
      <Button type="submit" variant="outline" className="h-9" disabled={name.trim() === settings.name}>
        Save
      </Button>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      {children}
    </Card>
  );
}

function ConfirmButton({
  icon,
  label,
  title,
  description,
  confirmLabel,
  run,
  destructive = true,
  disabled,
  variant = "outline",
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  run: () => Promise<unknown>;
  destructive?: boolean;
  disabled?: boolean;
  variant?: "outline" | "destructive";
}) {
  const dialogs = useDialogs();
  return (
    <Button
      variant={variant}
      disabled={disabled}
      onClick={() => dialogs.confirm({ title, description, confirmLabel, destructive, onConfirm: run })}
    >
      {icon} {label}
    </Button>
  );
}

function DataSection() {
  const { mutate } = useStore();
  const dialogs = useDialogs();
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);

  async function doExport() {
    setBusy(true);
    try {
      const data = await repo.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dailyloop-backup-${format(new Date(), "yyyy-MM-dd")}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Backup downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      toast.error("That file isn't valid JSON");
      return;
    }
    dialogs.confirm({
      title: "Replace all data?",
      description: "Your current data will be replaced. Export a backup first.",
      confirmLabel: "Import",
      onConfirm: () =>
        mutate(async () => {
          const r = await repo.importData(raw);
          toast.success(`Imported ${r.goals} goals and ${r.tasks} tasks`);
        }),
    });
  }

  return (
    <Card className="p-5">
      <h2 className="mb-1 text-sm font-semibold">Your data</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Synced across your devices.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={doExport} disabled={busy}>
          {busy ? <Spinner /> : <Download />} Export JSON
        </Button>
        <Button variant="outline" onClick={() => fileRef.current?.click()}>
          <Upload /> Import JSON
        </Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
        <Button
          variant="destructive"
          className={cn("sm:ml-auto")}
          onClick={() =>
            dialogs.confirm({
              title: "Erase all data?",
              description: "All goals, tasks and resources will be deleted. Can't be undone.",
              confirmLabel: "Erase",
              onConfirm: () => mutate(() => repo.eraseAllData(), "All data erased"),
            })
          }
        >
          <Trash2 /> Erase all data
        </Button>
      </div>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <ReadyGate>
      <SettingsPageContent />
    </ReadyGate>
  );
}
