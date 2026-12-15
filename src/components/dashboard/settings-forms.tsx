"use client";

import { useActionState, useState } from "react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Select, Switch } from "@/components/ui/input";
import { changePasswordAction } from "@/app/actions/auth";
import { updateSettingsAction } from "@/app/actions/profile";
import type { UserSettings } from "@/lib/types";

export function SettingsForm({ settings }: { settings: UserSettings }) {
  const [state, formAction] = useActionState(updateSettingsAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <ActionFeedback state={state} />

      <Card>
        <CardHeader>
          <CardTitle>Email notifications</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-line">
          <SwitchRow
            name="email_on_deposit"
            label="Deposit updates"
            description="When a deposit is submitted, reviewed, approved or declined."
            defaultChecked={settings.email_on_deposit}
          />
          <SwitchRow
            name="email_on_gift_card"
            label="Gift card updates"
            description="When an exchange is submitted, reviewed, approved or declined."
            defaultChecked={settings.email_on_gift_card}
          />
          <SwitchRow
            name="email_on_investment"
            label="Investment updates"
            description="When an investment is created, activated, matured or settled."
            defaultChecked={settings.email_on_investment}
          />
          <SwitchRow
            name="email_on_withdrawal"
            label="Withdrawal updates"
            description="When a withdrawal is approved, paid or declined."
            defaultChecked={settings.email_on_withdrawal}
          />
          <SwitchRow
            name="email_on_support"
            label="Support replies"
            description="When our team replies to one of your support tickets."
            defaultChecked={settings.email_on_support}
          />
          <SwitchRow
            name="email_on_security"
            label="Security alerts"
            description="Sign-in alerts and password changes. We recommend keeping these on."
            defaultChecked={settings.email_on_security}
          />
          <SwitchRow
            name="email_on_marketing"
            label="Product updates"
            description="Occasional news about new services and published plans."
            defaultChecked={settings.email_on_marketing}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>In-app notifications</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-line">
          <SwitchRow
            name="in_app_notifications"
            label="Notification centre"
            description="Show updates on your deposits, investments and withdrawals inside the platform."
            defaultChecked={settings.in_app_notifications}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance and language</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Theme" htmlFor="theme">
            <Select
              id="theme"
              name="theme"
              defaultValue={settings.theme}
              options={[
                { value: "system", label: "Match my device" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
            <FieldErrorText errors={errors} name="theme" />
          </Field>

          <Field label="Language" htmlFor="language">
            <Select
              id="language"
              name="language"
              defaultValue={settings.language}
              options={[
                { value: "en", label: "English" },
                { value: "es", label: "Spanish" },
                { value: "fr", label: "French" },
                { value: "de", label: "German" },
              ]}
            />
            <FieldErrorText errors={errors} name="language" />
          </Field>
        </CardContent>
      </Card>

      <SubmitButton pendingLabel="Saving your preferences…" className="w-auto" fullWidth={false}>
        Save preferences
      </SubmitButton>
    </form>
  );
}

function SwitchRow({
  name,
  label,
  description,
  defaultChecked,
}: {
  name: string;
  label: string;
  description: string;
  defaultChecked: boolean;
}) {
  const [checked, setChecked] = useState(defaultChecked);

  return (
    <div className="py-3">
      <input type="hidden" name={name} value={checked ? "on" : "off"} />
      <Switch
        checked={checked}
        onCheckedChange={setChecked}
        label={label}
        description={description}
      />
    </div>
  );
}

export function PasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <form action={formAction} noValidate className="space-y-4">
      <ActionFeedback state={state} />

      <Field label="Current password" required htmlFor="currentPassword">
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="h-11 w-full rounded-[10px] border border-line bg-surface px-3.5 text-sm text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        <FieldErrorText errors={errors} name="currentPassword" />
      </Field>

      <Field label="New password" required htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className="h-11 w-full rounded-[10px] border border-line bg-surface px-3.5 text-sm text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        <FieldErrorText errors={errors} name="password" />
      </Field>

      <Field label="Confirm new password" required htmlFor="confirmPassword">
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className="h-11 w-full rounded-[10px] border border-line bg-surface px-3.5 text-sm text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        <FieldErrorText errors={errors} name="confirmPassword" />
      </Field>

      <SubmitButton pendingLabel="Updating your password…" className="w-auto" fullWidth={false}>
        Update password
      </SubmitButton>
    </form>
  );
}
