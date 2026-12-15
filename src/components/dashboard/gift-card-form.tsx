"use client";

import { useActionState, useMemo, useState } from "react";
import { Gift, Info, ShieldCheck } from "lucide-react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Field, Input, Select } from "@/components/ui/input";
import { FileUpload, type UploadedFile } from "@/components/ui/file-upload";
import { submitGiftCardAction } from "@/app/actions/financial";
import type { GiftCardBrand } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export function GiftCardForm({ brands }: { brands: GiftCardBrand[] }) {
  const [state, formAction] = useActionState(submitGiftCardAction, null);
  const [brandId, setBrandId] = useState(brands[0]?.id ?? "");
  const [images, setImages] = useState<UploadedFile[]>([]);
  const [cardValue, setCardValue] = useState("");

  const errors = state?.success === false ? state.fieldErrors : undefined;

  const brand = useMemo(
    () => brands.find((entry) => entry.id === brandId) ?? null,
    [brands, brandId],
  );

  if (!brands.length) {
    return (
      <div className="rounded-card border border-line bg-surface p-6 text-center shadow-card">
        <p className="text-[14px] font-semibold text-body">
          No gift card brands are available right now
        </p>
        <p className="mt-1.5 text-[13px] text-muted">
          Our administrators have not enabled any brands for exchange at the
          moment. Please check back shortly.
        </p>
      </div>
    );
  }

  const denominations = (brand?.denominations ?? []) as {
    code: string;
    label: string;
    value?: number;
  }[];

  const previewValue = cardValue
    ? Number(cardValue) * Number(brand?.exchange_rate ?? 1)
    : 0;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <ActionFeedback state={state} />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-5">
          <Field label="Gift card brand" required htmlFor="brandId">
            <Select
              id="brandId"
              name="brandId"
              value={brandId}
              onChange={(event) => {
                setBrandId(event.target.value);
                setCardValue("");
              }}
              options={brands.map((entry) => ({
                value: entry.id,
                label: entry.name,
              }))}
            />
            <FieldErrorText errors={errors} name="brandId" />
          </Field>

          {denominations.length ? (
            <Field label="Denomination" htmlFor="denomination">
              <Select
                id="denomination"
                name="denomination"
                placeholder="Select a denomination"
                options={denominations.map((entry) => ({
                  value: entry.code,
                  label: entry.label,
                }))}
              />
              <FieldErrorText errors={errors} name="denomination" />
            </Field>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Card value" required htmlFor="cardValue">
              <Input
                id="cardValue"
                name="cardValue"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={cardValue}
                onChange={(event) => setCardValue(event.target.value)}
                required
              />
              <FieldErrorText errors={errors} name="cardValue" />
            </Field>

            <Field label="Currency" required htmlFor="currency">
              <Select
                id="currency"
                name="currency"
                placeholder="Select currency"
                options={(brand?.currencies ?? ["USD"]).map((code) => ({
                  value: code,
                  label: code,
                }))}
              />
              <FieldErrorText errors={errors} name="currency" />
            </Field>
          </div>

          <Field label="Region the card was issued in" htmlFor="country">
            <Select
              id="country"
              name="country"
              placeholder="Select region"
              options={(brand?.countries ?? []).map((code) => ({
                value: code,
                label: code,
              }))}
            />
            <FieldErrorText errors={errors} name="country" />
          </Field>

          <Field
            label="Card code"
            required={brand?.requires_code ?? true}
            htmlFor="cardCode"
            hint="Encrypted before it is stored and never shown in ordinary lists."
          >
            <Input id="cardCode" name="cardCode" autoComplete="off" />
            <FieldErrorText errors={errors} name="cardCode" />
          </Field>

          {brand?.requires_pin ? (
            <Field label="Card PIN" htmlFor="cardPin">
              <Input id="cardPin" name="cardPin" autoComplete="off" />
              <FieldErrorText errors={errors} name="cardPin" />
            </Field>
          ) : null}

          <Field
            label="Card images"
            required
            hint={
              brand?.processing_instructions ??
              `Upload at least ${brand?.required_images ?? 2} clear photos.`
            }
          >
            <FileUpload
              folder="gift-cards"
              name="images"
              files={images}
              onChange={setImages}
              max={4}
              accept="image/*"
              label="Upload photos of the card"
              invalid={Boolean(errors?.images?.[0])}
              error={errors?.images?.[0]}
              required
            />
          </Field>

          <Field label="Anything else we should know?" htmlFor="additionalInfo">
            <Input
              id="additionalInfo"
              name="additionalInfo"
              placeholder="Optional"
            />
            <FieldErrorText errors={errors} name="additionalInfo" />
          </Field>

          <SubmitButton pendingLabel="Submitting your exchange…">
            Submit exchange request
          </SubmitButton>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-surface p-5 shadow-card">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold tracking-tight text-body">
              <Gift className="size-4 text-brand-strong" aria-hidden />
              Review your exchange
            </h3>

            <dl className="mt-4 space-y-2.5">
              {[
                { label: "Brand", value: brand?.name ?? "—" },
                {
                  label: "Card value",
                  value: cardValue
                    ? formatCurrency(cardValue, brand?.currencies?.[0] ?? "USD")
                    : "—",
                },
                {
                  label: "Exchange rate",
                  value: brand ? `${brand.exchange_rate.toFixed(2)}` : "—",
                },
                {
                  label: "Expected credit",
                  value: previewValue
                    ? formatCurrency(previewValue, brand?.currencies?.[0] ?? "USD")
                    : "—",
                },
                { label: "Images attached", value: String(images.length) },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                >
                  <dt className="text-[12.5px] text-muted">{row.label}</dt>
                  <dd className="text-right text-[13px] font-medium text-body tabular">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex gap-2.5 rounded-lg border border-sky-200 bg-sky-50 p-3.5">
              <Info className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden />
              <p className="text-[12px] leading-relaxed text-sky-900">
                The expected credit is an estimate based on the published rate.
                The value we actually credit is the amount an administrator
                confirms after verifying the card.
              </p>
            </div>

            <div className="mt-3 flex gap-2.5 rounded-lg bg-surface-2 p-3.5">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-brand-strong"
                aria-hidden
              />
              <p className="text-[12px] leading-relaxed text-muted">
                Card codes are encrypted at rest and only visible to the
                processor handling your submission.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
