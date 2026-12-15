"use client";

import { useActionState, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { FileUpload, type UploadedFile } from "@/components/ui/file-upload";
import { updateAvatarAction, updateProfileAction } from "@/app/actions/profile";
import { COUNTRIES } from "@/lib/constants";
import type { Profile } from "@/lib/types";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction] = useActionState(updateProfileAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <ActionFeedback state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" required htmlFor="firstName">
          <Input
            id="firstName"
            name="firstName"
            defaultValue={profile.first_name}
            required
          />
          <FieldErrorText errors={errors} name="firstName" />
        </Field>

        <Field label="Last name" required htmlFor="lastName">
          <Input
            id="lastName"
            name="lastName"
            defaultValue={profile.last_name}
            required
          />
          <FieldErrorText errors={errors} name="lastName" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email address" htmlFor="email" hint="Contact us to change your email.">
          <Input id="email" value={profile.email} disabled readOnly />
        </Field>

        <Field label="Phone number" htmlFor="phone">
          <Input id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ""} />
          <FieldErrorText errors={errors} name="phone" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Country" htmlFor="country">
          <Select
            id="country"
            name="country"
            defaultValue={profile.country ?? ""}
            placeholder="Select country"
            options={COUNTRIES.map((country) => ({ value: country, label: country }))}
          />
          <FieldErrorText errors={errors} name="country" />
        </Field>

        <Field label="Date of birth" htmlFor="dateOfBirth">
          <Input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            defaultValue={profile.date_of_birth ?? ""}
          />
          <FieldErrorText errors={errors} name="dateOfBirth" />
        </Field>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Address</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Street address" htmlFor="addressLine">
            <Input
              id="addressLine"
              name="addressLine"
              defaultValue={profile.address_line ?? ""}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" htmlFor="city">
              <Input id="city" name="city" defaultValue={profile.city ?? ""} />
            </Field>
            <Field label="State / region" htmlFor="stateRegion">
              <Input
                id="stateRegion"
                name="stateRegion"
                defaultValue={profile.state_region ?? ""}
              />
            </Field>
            <Field label="Postal code" htmlFor="postalCode">
              <Input
                id="postalCode"
                name="postalCode"
                defaultValue={profile.postal_code ?? ""}
              />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Field
        label="Notification email"
        htmlFor="notificationEmail"
        hint="Leave empty to receive notifications at your account email."
      >
        <Input
          id="notificationEmail"
          name="notificationEmail"
          type="email"
          defaultValue={profile.notification_email ?? ""}
        />
        <FieldErrorText errors={errors} name="notificationEmail" />
      </Field>

      <SubmitButton pendingLabel="Saving your profile…" className="w-auto" fullWidth={false}>
        Save changes
      </SubmitButton>
    </form>
  );
}

export function AvatarForm({
  avatarUrl,
  firstName,
  lastName,
}: {
  avatarUrl: string | null;
  firstName: string;
  lastName: string;
}) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [state, formAction] = useActionState(updateAvatarAction, null);

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <div className="flex items-center gap-4">
        <Avatar
          name={`${firstName} ${lastName}`.trim()}
          src={avatarUrl}
          size="xl"
        />
        <div>
          <p className="text-[13px] font-medium text-body">Profile photo</p>
          <p className="mt-0.5 text-[12px] text-muted">
            PNG or JPG, up to 5 MB.
          </p>
        </div>
      </div>

      <div className="flex-1">
        <ActionFeedback state={state} />
        <form action={formAction} className="space-y-3">
          <FileUpload
            folder="avatar"
            name="avatarFile"
            files={files}
            onChange={setFiles}
            max={1}
            accept="image/png,image/jpeg,image/webp"
            label="Choose a photo"
            hint="One image, 5 MB maximum"
          />
          {files.length ? (
            <input
              type="hidden"
              name="avatarPath"
              value={files[0]!.path}
            />
          ) : null}
          <div className="flex flex-wrap gap-2">
            <SubmitButton
              pendingLabel="Uploading…"
              className="w-auto"
              fullWidth={false}
              variant="secondary"
            >
              <Camera className="size-4" aria-hidden />
              Save photo
            </SubmitButton>
            {files.length ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setFiles([])}
              >
                <Trash2 className="size-4" aria-hidden />
                Clear
              </Button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
