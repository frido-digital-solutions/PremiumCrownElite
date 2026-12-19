"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Gift,
  Info,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import {
  FileUpload,
  type UploadedFile,
} from "@/components/ui/file-upload";
import { submitGiftCardAction } from "@/app/actions/financial";
import type { GiftCardBrand } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

type Step = "brand" | "details" | "review" | "success";

const STEPS: { id: Step; label: string }[] = [
  { id: "brand", label: "Choose card" },
  { id: "details", label: "Card details" },
  { id: "review", label: "Review" },
];

export function GiftCardWizard({ brands }: { brands: GiftCardBrand[] }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("brand");
  const [brandId, setBrandId] = useState("");
  const [cardType, setCardType] = useState("");
  const [denomination, setDenomination] = useState("");
  const [cardValue, setCardValue] = useState("");
  const [currency, setCurrency] = useState("");
  const [country, setCountry] = useState("");
  const [cardCode, setCardCode] = useState("");
  const [cardPin, setCardPin] = useState("");
  const [images, setImages] = useState<UploadedFile[]>([]);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | undefined>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const brand = useMemo(
    () => brands.find((entry) => entry.id === brandId) ?? null,
    [brands, brandId],
  );

  const denominations = (brand?.denominations ?? []) as {
    code: string;
    label: string;
    value?: number;
  }[];
  const cardTypes = brand?.card_types ?? [];
  const currencies = brand?.currencies?.length ? brand.currencies : ["USD"];
  const activeCurrency = currency || currencies[0] || "USD";
  const numericValue = Number(cardValue) || 0;
  const previewValue = brand
    ? numericValue * Number(brand.exchange_rate ?? 1)
    : 0;

  const selectBrand = (id: string) => {
    if (id === brandId) return;
    setBrandId(id);
    setCardType("");
    setDenomination("");
    setCardValue("");
    setCurrency("");
    setCountry("");
    setCardCode("");
    setCardPin("");
    setImages([]);
    setAdditionalInfo("");
    setError(null);
    setFieldErrors(undefined);
  };

  const reset = () => {
    setStep("brand");
    setBrandId("");
    setCardType("");
    setDenomination("");
    setCardValue("");
    setCurrency("");
    setCountry("");
    setCardCode("");
    setCardPin("");
    setImages([]);
    setAdditionalInfo("");
    setError(null);
    setFieldErrors(undefined);
    setMessage(null);
  };

  const validateDetails = () => {
    if (!brand) return "Choose a gift card brand first.";
    if (!numericValue || numericValue <= 0) return "Enter the value printed on the card.";
    if (numericValue < Number(brand.min_value ?? 0)) {
      return `The minimum card value for ${brand.name} is ${formatCurrency(brand.min_value, activeCurrency)}.`;
    }
    if (brand.max_value && numericValue > Number(brand.max_value)) {
      return `The maximum card value for ${brand.name} is ${formatCurrency(brand.max_value, activeCurrency)}.`;
    }
    if (brand.requires_code && !cardCode.trim()) {
      return "Enter the card code.";
    }
    if (images.length < (brand.required_images ?? 1)) {
      return `Upload at least ${brand.required_images ?? 1} clear photo${(brand.required_images ?? 1) === 1 ? "" : "s"} of the card.`;
    }
    return null;
  };

  const goToReview = () => {
    setError(null);
    const problem = validateDetails();
    if (problem) {
      setError(problem);
      return;
    }
    setStep("review");
  };

  const submit = async () => {
    if (!brand || busy) return;
    setBusy(true);
    setError(null);
    setFieldErrors(undefined);

    const formData = new FormData();
    formData.set("brandId", brand.id);
    if (cardType) formData.set("cardType", cardType);
    if (denomination) formData.set("denomination", denomination);
    formData.set("cardValue", String(numericValue));
    formData.set("currency", activeCurrency);
    if (country) formData.set("country", country);
    if (cardCode.trim()) formData.set("cardCode", cardCode.trim());
    if (cardPin.trim()) formData.set("cardPin", cardPin.trim());
    for (const image of images) formData.append("images", image.path);
    if (additionalInfo.trim()) formData.set("additionalInfo", additionalInfo.trim());

    const result = await submitGiftCardAction(null, formData);
    setBusy(false);

    if (!result.success) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      if (result.fieldErrors) setStep("details");
      return;
    }

    setMessage(result.message);
    setStep("success");
    router.refresh();
  };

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

  const stepIndex =
    step === "success" ? STEPS.length : STEPS.findIndex((entry) => entry.id === step);

  return (
    <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-card">
      {/* Stepper */}
      {step !== "success" ? (
        <div className="border-b border-line bg-surface-2/60 px-5 py-4 sm:px-6">
          <ol className="flex items-center gap-2 sm:gap-3">
            {STEPS.map((entry, index) => {
              const done = index < stepIndex;
              const current = index === stepIndex;
              return (
                <li key={entry.id} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                      done
                        ? "bg-brand text-ink"
                        : current
                          ? "border-2 border-brand bg-surface text-brand-strong"
                          : "border border-line bg-surface text-muted",
                    )}
                  >
                    {done ? <Check className="size-3.5" aria-hidden /> : index + 1}
                  </span>
                  <span
                    className={cn(
                      "truncate text-[12px] sm:text-[12.5px]",
                      current ? "font-semibold text-body" : "font-medium text-muted",
                    )}
                  >
                    {entry.label}
                  </span>
                  {index < STEPS.length - 1 ? (
                    <span className="hidden h-px flex-1 bg-line sm:block" aria-hidden />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      <div className="p-5 sm:p-6">
        {/* Step 1 — choose brand */}
        {step === "brand" ? (
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-body">
              Which gift card do you want to exchange?
            </h2>
            <p className="mt-1 text-[12.5px] text-muted">
              Choose a brand to see its accepted values, regions and exchange
              rate.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {brands.map((entry) => {
                const selected = entry.id === brandId;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => selectBrand(entry.id)}
                    aria-pressed={selected}
                    className={cn(
                      "group relative flex flex-col items-start rounded-card border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                      selected
                        ? "border-brand bg-brand/[0.05] shadow-[0_0_0_1px_var(--vc-brand)]"
                        : "border-line bg-surface hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-card",
                    )}
                  >
                    {selected ? (
                      <span className="absolute right-3 top-3 flex size-5 items-center justify-center rounded-full bg-brand text-ink">
                        <Check className="size-3" aria-hidden />
                      </span>
                    ) : null}

                    <span className="flex h-12 w-full items-center justify-start">
                      {entry.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.logo_url}
                          alt={entry.name}
                          className="h-9 w-auto max-w-[120px] object-contain"
                        />
                      ) : (
                        <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-brand-strong">
                          <Gift className="size-5" aria-hidden />
                        </span>
                      )}
                    </span>

                    <span className="mt-3 block text-[13.5px] font-semibold text-body">
                      {entry.name}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-relaxed text-muted">
                      {entry.description}
                    </span>

                    <span className="mt-3 flex w-full items-center justify-between gap-2 border-t border-line pt-2.5 text-[11px] text-muted">
                      <span className="tabular">
                        Rate{" "}
                        <span className="font-semibold text-brand-strong">
                          {Number(entry.exchange_rate).toFixed(2)}
                        </span>
                      </span>
                      <span className="truncate">
                        {(entry.currencies ?? ["USD"]).join(" · ")}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end border-t border-line pt-5">
              <Button onClick={() => setStep("details")} disabled={!brandId}>
                Continue
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}

        {/* Step 2 — details */}
        {step === "details" && brand ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {brand.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={brand.logo_url}
                    alt={brand.name}
                    className="h-9 w-auto max-w-[110px] object-contain"
                  />
                ) : (
                  <span className="flex size-9 items-center justify-center rounded-xl bg-surface-2 text-brand-strong">
                    <Gift className="size-4" aria-hidden />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-body">
                    {brand.name}
                  </p>
                  <p className="text-[11.5px] text-muted">
                    Rate {Number(brand.exchange_rate).toFixed(2)} ·{" "}
                    {(brand.currencies ?? ["USD"]).join(" · ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep("brand")}
                className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
              >
                Change card
              </button>
            </div>

            {error ? (
              <p
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
                <span>{error}</span>
              </p>
            ) : null}

            <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
              <div className="space-y-4">
                {cardTypes.length ? (
                  <Field label="Card type" htmlFor="cardType">
                    <Select
                      id="cardType"
                      value={cardType}
                      onChange={(event) => setCardType(event.target.value)}
                      placeholder="Select card type"
                      options={cardTypes.map((entry) => ({
                        value: entry.code,
                        label: entry.label,
                      }))}
                    />
                    {fieldErrors?.cardType?.[0] ? (
                      <p className="mt-1.5 text-[12px] font-medium text-danger">
                        {fieldErrors.cardType[0]}
                      </p>
                    ) : null}
                  </Field>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Card value" required htmlFor="cardValue">
                    <div className="relative">
                      <Input
                        id="cardValue"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={cardValue}
                        onChange={(event) => setCardValue(event.target.value)}
                        className="pr-14"
                        required
                      />
                      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-muted">
                        {activeCurrency}
                      </span>
                    </div>
                    {fieldErrors?.cardValue?.[0] ? (
                      <p className="mt-1.5 text-[12px] font-medium text-danger">
                        {fieldErrors.cardValue[0]}
                      </p>
                    ) : null}
                  </Field>

                  <Field label="Currency" required htmlFor="currency">
                    <Select
                      id="currency"
                      value={activeCurrency}
                      onChange={(event) => setCurrency(event.target.value)}
                      options={currencies.map((code) => ({
                        value: code,
                        label: code,
                      }))}
                    />
                  </Field>
                </div>

                {denominations.length ? (
                  <Field label="Denomination" htmlFor="denomination">
                    <Select
                      id="denomination"
                      value={denomination}
                      onChange={(event) => {
                        const code = event.target.value;
                        setDenomination(code);
                        const match = denominations.find((entry) => entry.code === code);
                        if (match?.value) setCardValue(String(match.value));
                      }}
                      placeholder="Select a denomination"
                      options={denominations.map((entry) => ({
                        value: entry.code,
                        label: entry.label,
                      }))}
                    />
                  </Field>
                ) : null}

                {(brand.countries ?? []).length ? (
                  <Field label="Region the card was issued in" htmlFor="giftCountry">
                    <Select
                      id="giftCountry"
                      value={country}
                      onChange={(event) => setCountry(event.target.value)}
                      placeholder="Select region"
                      options={(brand.countries ?? []).map((code) => ({
                        value: code,
                        label: code,
                      }))}
                    />
                  </Field>
                ) : null}

                <Field
                  label="Card code"
                  required={brand.requires_code}
                  htmlFor="giftCardCode"
                  hint="Encrypted before it is stored and never shown in ordinary lists."
                >
                  <Input
                    id="giftCardCode"
                    value={cardCode}
                    onChange={(event) => setCardCode(event.target.value)}
                    autoComplete="off"
                  />
                  {fieldErrors?.cardCode?.[0] ? (
                    <p className="mt-1.5 text-[12px] font-medium text-danger">
                      {fieldErrors.cardCode[0]}
                    </p>
                  ) : null}
                </Field>

                {brand.requires_pin ? (
                  <Field label="Card PIN" htmlFor="giftCardPin">
                    <Input
                      id="giftCardPin"
                      value={cardPin}
                      onChange={(event) => setCardPin(event.target.value)}
                      autoComplete="off"
                    />
                  </Field>
                ) : null}

                <Field
                  label={`Card photos (minimum ${brand.required_images ?? 1})`}
                  required
                  hint={
                    brand.processing_instructions ??
                    `Upload at least ${brand.required_images ?? 2} clear photos.`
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
                    invalid={Boolean(fieldErrors?.images?.[0])}
                    error={fieldErrors?.images?.[0]}
                    required
                  />
                </Field>

                <Field
                  label="Anything else we should know?"
                  htmlFor="additionalInfo"
                >
                  <Input
                    id="additionalInfo"
                    value={additionalInfo}
                    onChange={(event) => setAdditionalInfo(event.target.value)}
                    placeholder="Optional"
                  />
                </Field>
              </div>

              <aside className="lg:self-start">
                <div className="rounded-card border border-line bg-surface-2 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                    Estimate
                  </p>
                  <dl className="mt-3 space-y-2.5 text-[13px]">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Card value</dt>
                      <dd className="font-medium text-body tabular">
                        {numericValue
                          ? formatCurrency(numericValue, activeCurrency)
                          : "—"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Exchange rate</dt>
                      <dd className="font-medium text-body tabular">
                        {Number(brand.exchange_rate).toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5">
                      <dt className="font-medium text-body">Estimated credit</dt>
                      <dd className="text-[14px] font-semibold text-brand-strong tabular">
                        {previewValue
                          ? formatCurrency(previewValue, activeCurrency)
                          : "—"}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex gap-2.5 rounded-lg border border-sky-200 bg-sky-50 p-3">
                    <Info className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden />
                    <p className="text-[11.5px] leading-relaxed text-sky-900">
                      The final credit is confirmed by an administrator after
                      the card is verified.
                    </p>
                  </div>
                </div>
              </aside>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-between">
              <Button variant="secondary" onClick={() => setStep("brand")}>
                <ArrowLeft className="size-4" aria-hidden />
                Back
              </Button>
              <Button onClick={goToReview}>
                Review exchange
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}

        {/* Step 3 — review */}
        {step === "review" && brand ? (
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-body">
              Review your exchange
            </h2>
            <p className="mt-1 text-[12.5px] text-muted">
              Check everything below before you submit. You can go back to edit
              any detail.
            </p>

            {error ? (
              <p
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
                <span>{error}</span>
              </p>
            ) : null}

            <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
              <div className="rounded-card border border-line bg-surface-2 p-4">
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {brand.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={brand.logo_url}
                        alt={brand.name}
                        className="h-8 w-auto max-w-[110px] object-contain"
                      />
                    ) : null}
                    <span className="truncate text-[13.5px] font-semibold text-body">
                      {brand.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-muted">
                    {images.length} photo{images.length === 1 ? "" : "s"}
                  </span>
                </div>

                <dl className="mt-3 space-y-2.5">
                  {[
                    ...(cardType
                      ? [
                          {
                            label: "Card type",
                            value:
                              cardTypes.find((entry) => entry.code === cardType)
                                ?.label ?? cardType,
                          },
                        ]
                      : []),
                    ...(denomination
                      ? [
                          {
                            label: "Denomination",
                            value:
                              denominations.find((entry) => entry.code === denomination)
                                ?.label ?? denomination,
                          },
                        ]
                      : []),
                    {
                      label: "Card value",
                      value: formatCurrency(numericValue, activeCurrency),
                    },
                    { label: "Currency", value: activeCurrency },
                    ...(country ? [{ label: "Region", value: country }] : []),
                    {
                      label: "Exchange rate",
                      value: Number(brand.exchange_rate).toFixed(2),
                    },
                    ...(cardCode.trim()
                      ? [
                          {
                            label: "Card code",
                            value: `•••• ${cardCode.trim().slice(-4)}`,
                          },
                        ]
                      : []),
                    ...(cardPin.trim()
                      ? [
                          {
                            label: "Card PIN",
                            value: `•••• ${cardPin.trim().slice(-2)}`,
                          },
                        ]
                      : []),
                    ...(additionalInfo.trim()
                      ? [{ label: "Extra notes", value: additionalInfo.trim() }]
                      : []),
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-start justify-between gap-4 border-b border-line pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <dt className="text-[12.5px] text-muted">{row.label}</dt>
                      <dd className="max-w-[60%] break-words text-right text-[13px] font-medium text-body">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="space-y-3">
                <div className="rounded-card border border-brand/30 bg-brand/[0.05] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                    Estimated credit
                  </p>
                  <p className="mt-1 text-[24px] font-semibold tracking-tight text-brand-strong tabular">
                    {formatCurrency(previewValue, activeCurrency)}
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                    This is an estimate based on the published rate. The approved
                    value is confirmed after the card is verified.
                  </p>
                </div>

                <div className="flex gap-2.5 rounded-lg bg-surface-2 p-3.5">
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
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-between">
              <Button variant="secondary" onClick={() => setStep("details")} disabled={busy}>
                <ArrowLeft className="size-4" aria-hidden />
                Back to details
              </Button>
              <Button onClick={submit} loading={busy}>
                {busy ? "Submitting your exchange…" : "Submit exchange request"}
              </Button>
            </div>
          </div>
        ) : null}

        {/* Step 4 — success */}
        {step === "success" ? (
          <div className="py-6 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-accent-strong">
              <CheckCircle2 className="size-7" aria-hidden />
            </span>
            <h2 className="mt-5 text-[17px] font-semibold tracking-tight text-body">
              Gift card submitted
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {message ??
                "Your exchange request was submitted. We will verify the card and credit the approved value."}
            </p>
            <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
              You can follow the review status in the history below.
            </p>
            <Button className="mt-6" variant="secondary" onClick={reset}>
              Exchange another card
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
