import { z } from "zod";

/* -------------------------------------------------------------------------- */
/* Shared                                                                     */
/* -------------------------------------------------------------------------- */

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[0-9]/, "Password must include a number");

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email address");

export const phoneSchema = z
  .string()
  .trim()
  .min(7, "Enter a valid phone number")
  .max(20, "Enter a valid phone number")
  .regex(/^[+\d][\d\s\-()]+$/, "Enter a valid phone number");

export const uuidSchema = z.string().uuid("Invalid identifier");
export const amountSchema = z.coerce
  .number()
  .positive("Enter an amount greater than zero")
  .max(10_000_000, "That amount is above the maximum we accept");

/* -------------------------------------------------------------------------- */
/* Account setup                                                               */
/* -------------------------------------------------------------------------- */

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth as YYYY-MM-DD");

export const onboardingSchema = z
  .object({
    phone: phoneSchema,
    dateOfBirth: isoDate,
    country: z.string().trim().min(1, "Select your country of residence").max(80),
    employmentStatus: z.string().trim().min(1, "Select your employment status"),
    employerName: z.string().trim().max(120).optional(),
    occupation: z.string().trim().max(120).optional(),
    industry: z.string().trim().max(80).optional(),
    annualIncomeBand: z.string().trim().min(1, "Select your annual income"),
    netWorthBand: z.string().trim().min(1, "Select your net worth"),
    liquidNetWorthBand: z.string().trim().min(1, "Select your liquid net worth"),
    sourceOfFunds: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one source of funds"),
    investmentObjective: z.string().trim().min(1, "Select your primary objective"),
    riskTolerance: z.string().trim().min(1, "Select your risk tolerance"),
    investmentHorizon: z.string().trim().min(1, "Select your time horizon"),
    investingExperience: z.string().trim().min(1, "Select your experience level"),
    intendedInvestmentBand: z
      .string()
      .trim()
      .min(1, "Select the amount you plan to invest"),
    referralSource: z.string().trim().min(1, "Tell us how you found us"),
    referralDetail: z.string().trim().max(160).optional(),
    marketingOptIn: z.boolean().optional(),
    acceptTerms: z.literal(true, {
      error: "Please accept the terms to continue",
    }),
  })
  .refine(
    (data) => {
      const birth = new Date(`${data.dateOfBirth}T00:00:00Z`);
      if (Number.isNaN(birth.getTime())) return false;
      const eighteen = new Date();
      eighteen.setUTCFullYear(eighteen.getUTCFullYear() - 18);
      return birth.getTime() <= eighteen.getTime();
    },
    {
      message: "You must be at least 18 years old to open an account",
      path: ["dateOfBirth"],
    },
  );

/* -------------------------------------------------------------------------- */
/* Authentication                                                              */
/* -------------------------------------------------------------------------- */

/** A referral code: letters, digits and hyphens, stored uppercase. */
export const referralCodeSchema = z
  .string()
  .trim()
  .min(4, "Enter your referral code")
  .max(32, "That referral code is too long")
  .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers and hyphens only")
  .transform((value) => value.toUpperCase());

/** The account ID paired with a referral code. */
export const referralAccountIdSchema = z
  .string()
  .trim()
  .min(4, "Enter your account ID")
  .max(32, "That account ID is too long")
  .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers and hyphens only")
  .transform((value) => value.toUpperCase());

export const invitationLookupSchema = z.object({
  code: referralCodeSchema,
  accountId: referralAccountIdSchema,
});

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(60),
    lastName: z.string().trim().min(1, "Last name is required").max(60),
    email: emailSchema,
    phone: phoneSchema,
    country: z.string().trim().min(1, "Select your country").max(80),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
    referralCode: referralCodeSchema,
    accountId: referralAccountIdSchema,
    acceptTerms: z.literal(true, {
      error: "You must accept the terms to continue",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
    confirmChange: z.literal(true, {
      error: "Please confirm that you want to change your password",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const referralInvitationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter the recipient's full name")
    .max(120, "That name is too long"),
  email: emailSchema,
  note: z.string().trim().max(300, "Keep the note under 300 characters").optional(),
});

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  phone: z.union([phoneSchema, z.literal("")]),
  country: z.string().trim().max(80),
  dateOfBirth: z.string().optional(),
  addressLine: z.string().trim().max(200).optional(),
  city: z.string().trim().max(80).optional(),
  stateRegion: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().max(20).optional(),
  notificationEmail: z.union([emailSchema, z.literal("")]).optional(),
});

export const settingsSchema = z.object({
  email_on_deposit: z.boolean(),
  email_on_withdrawal: z.boolean(),
  email_on_investment: z.boolean(),
  email_on_gift_card: z.boolean(),
  email_on_support: z.boolean(),
  email_on_security: z.boolean(),
  email_on_marketing: z.boolean(),
  in_app_notifications: z.boolean(),
  theme: z.enum(["system", "light", "dark"]),
  language: z.string().trim().min(2).max(10),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(1, "Your name is required").max(120),
  email: emailSchema,
  subject: z.string().trim().min(1, "Subject is required").max(160),
  message: z
    .string()
    .trim()
    .min(10, "Please give us a little more detail")
    .max(4000, "Message is too long"),
});

/* -------------------------------------------------------------------------- */
/* Financial requests                                                          */
/* -------------------------------------------------------------------------- */

export const bankDepositSchema = z.object({
  bankAccountId: uuidSchema,
  amount: amountSchema,
  currency: z.string().trim().min(3).max(10),
  paymentReference: z.string().trim().max(120).optional(),
  evidence: z.array(z.string()).min(1, "Upload your payment evidence"),
  notes: z.string().trim().max(1000).optional(),
});

export const cryptoDepositSchema = z.object({
  cryptoNetworkId: uuidSchema,
  amount: amountSchema,
  txHash: z.string().trim().min(8, "Enter the transaction hash").max(200),
  notes: z.string().trim().max(1000).optional(),
});

/** Opening a cryptocurrency payment session, before any money has moved. */
export const cryptoSessionSchema = z.object({
  cryptoNetworkId: uuidSchema,
  amount: amountSchema,
  currency: z.string().trim().min(3).max(10),
  notes: z.string().trim().max(1000).optional(),
});

/** Attaching the transaction hash to an open cryptocurrency payment session. */
export const cryptoTxHashSchema = z.object({
  depositRequestId: uuidSchema,
  txHash: z.string().trim().min(8, "Enter the transaction hash").max(200),
  evidence: z.array(z.string()).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const giftCardSchema = z.object({
  brandId: uuidSchema,
  cardType: z.string().trim().max(60).optional(),
  denomination: z.string().trim().max(60).optional(),
  cardValue: amountSchema,
  currency: z.string().trim().min(3).max(10),
  country: z.string().trim().max(80).optional(),
  cardCode: z.string().trim().max(200).optional(),
  cardPin: z.string().trim().max(60).optional(),
  images: z.array(z.string()).min(1, "Upload at least one clear photo of the card"),
  additionalInfo: z.string().trim().max(1000).optional(),
});

export const investmentSchema = z.object({
  planId: uuidSchema,
  amount: amountSchema,
});

export const marketInvestmentSchema = z.object({
  assetId: uuidSchema,
  amount: amountSchema,
});

export const withdrawalSchema = z.object({
  withdrawalMethodId: uuidSchema,
  amount: amountSchema,
  destination: z
    .record(z.string(), z.string().trim().max(200))
    .refine(
      (value) => Object.values(value).some((entry) => entry && entry.length > 0),
      "Provide the destination details",
    ),
  note: z.string().trim().max(1000).optional(),
});

/* -------------------------------------------------------------------------- */
/* Support                                                                     */
/* -------------------------------------------------------------------------- */

export const ticketSchema = z.object({
  subject: z.string().trim().min(3, "Give your ticket a subject").max(160),
  category: z.string().trim().min(1, "Choose a category").max(60),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  description: z
    .string()
    .trim()
    .min(10, "Describe the issue so we can help")
    .max(5000),
  attachments: z.array(z.string()).max(5).optional(),
});

export const ticketReplySchema = z.object({
  body: z.string().trim().min(1, "Write a message").max(5000),
  internal: z.boolean().optional(),
  attachments: z.array(z.string()).max(5).optional(),
});

/* -------------------------------------------------------------------------- */
/* Admin                                                                       */
/* -------------------------------------------------------------------------- */

export const adminAdjustmentSchema = z.object({
  userId: uuidSchema,
  direction: z.enum(["credit", "debit"]),
  amount: amountSchema,
  type: z.enum([
    "adjustment",
    "refund",
    "bonus",
    "fee",
    "chargeback",
  ]),
  reason: z.string().trim().min(3, "Give a reason for the adjustment").max(500),
  reference: z.string().trim().max(120).optional(),
});

export const adminApprovalSchema = z.object({
  amount: amountSchema.optional(),
  note: z.string().trim().max(1000).optional(),
  paymentReference: z.string().trim().max(200).optional(),
});

export const planSchema = z.object({
  name: z.string().trim().min(2, "Plan name is required").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only"),
  description: z.string().trim().max(500),
  long_description: z.string().trim().max(4000).optional(),
  min_amount: z.coerce.number().min(0),
  max_amount: z.coerce.number().min(0).nullable().optional(),
  duration_days: z.coerce.number().int().min(1, "Duration must be at least 1 day").max(3650),
  return_type: z.enum(["fixed", "tiered", "variable"]),
  return_rate: z.coerce.number().min(0).max(1000),
  return_schedule: z.enum(["lump_sum", "periodic"]),
  category_id: z.string().uuid().nullable().optional(),
  risk_level: z.enum(["low", "moderate", "high", "speculative"]),
  terms: z.string().trim().max(4000).optional(),
  risk_disclosure: z.string().trim().max(4000).optional(),
  eligibility: z.string().trim().max(1000).optional(),
  status: z.enum(["draft", "active", "inactive", "archived"]),
  is_public: z.boolean(),
  requires_approval: z.boolean(),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const giftCardBrandSchema = z.object({
  name: z.string().trim().min(2, "Brand name is required").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only"),
  description: z.string().trim().max(1000),
  logo_url: z.string().trim().max(500).nullable().optional(),
  countries: z.array(z.string().trim().max(4)).max(40).default([]),
  currencies: z.array(z.string().trim().max(10)).max(20).default(["USD"]),
  denominations: z.array(
    z.object({
      code: z.string().trim().max(40),
      label: z.string().trim().max(60),
      value: z.coerce.number().min(0).optional(),
    }),
  ).default([]),
  exchange_rate: z.coerce.number().min(0).max(10),
  min_value: z.coerce.number().min(0).default(0),
  max_value: z.coerce.number().min(0).nullable().optional(),
  required_images: z.coerce.number().int().min(0).max(6).default(2),
  processing_instructions: z.string().trim().max(2000).optional(),
  requires_code: z.boolean().default(true),
  requires_pin: z.boolean().default(false),
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const cryptoNetworkSchema = z.object({
  deposit_method_id: z.string().uuid(),
  asset: z.string().trim().min(2).max(20),
  network: z.string().trim().min(2).max(30),
  wallet_address: z.string().trim().min(10, "Enter the wallet address").max(200),
  qr_code_url: z.string().trim().max(500).nullable().optional(),
  explorer_url: z.string().trim().max(500).nullable().optional(),
  min_amount: z.coerce.number().min(0).nullable().optional(),
  max_amount: z.coerce.number().min(0).nullable().optional(),
  confirmations: z.coerce.number().int().min(0).max(100).default(1),
  session_ttl_minutes: z.coerce.number().int().min(5).max(1440).default(30),
  instructions: z.string().trim().max(2000).optional(),
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const bankAccountSchema = z.object({
  deposit_method_id: z.string().uuid(),
  bank_name: z.string().trim().min(2, "Bank name is required").max(120),
  account_name: z.string().trim().min(2, "Account name is required").max(120),
  account_number: z.string().trim().min(4, "Account number is required").max(64),
  routing_number: z.string().trim().max(64).nullable().optional(),
  swift_code: z.string().trim().max(32).nullable().optional(),
  iban: z.string().trim().max(64).nullable().optional(),
  currency: z.string().trim().length(3).default("USD"),
  country: z.string().trim().max(80).nullable().optional(),
  instructions: z.string().trim().max(2000).optional(),
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const withdrawalMethodSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only"),
  method_type: z.enum(["bank", "crypto"]),
  network: z.string().trim().max(30).nullable().optional(),
  currency: z.string().trim().length(3).default("USD"),
  min_amount: z.coerce.number().min(0).default(20),
  max_amount: z.coerce.number().min(0).nullable().optional(),
  charge_type: z.enum(["fixed", "percent"]),
  charge_value: z.coerce.number().min(0).default(0),
  processing_info: z.string().trim().max(2000).optional(),
  address_label: z.string().trim().max(120).default("Wallet address"),
  requires_address: z.boolean().default(true),
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const faqSchema = z.object({
  question: z.string().trim().min(4, "Question is required").max(300),
  answer: z.string().trim().min(4, "Answer is required").max(5000),
  category: z.string().trim().max(60).default("general"),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const testimonialSchema = z.object({
  author_name: z.string().trim().min(2, "Name is required").max(120),
  author_role: z.string().trim().max(120).nullable().optional(),
  author_avatar: z.string().trim().max(500).nullable().optional(),
  company: z.string().trim().max(120).nullable().optional(),
  content: z.string().trim().min(10, "Testimonial is required").max(2000),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  is_approved: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const partnershipSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  logo_url: z.string().trim().max(500).nullable().optional(),
  website_url: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const legalPageSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only"),
  title: z.string().trim().min(2, "Title is required").max(200),
  content: z.string().trim().min(20, "Content is required").max(100_000),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only"),
  short_name: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(600),
  long_description: z.string().trim().max(4000).nullable().optional(),
  icon: z.string().trim().max(40).default("Wallet"),
  features: z.array(z.string().trim().max(200)).max(12).default([]),
  link: z.string().trim().max(300).nullable().optional(),
  is_active: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(200),
  body: z.string().trim().min(2, "Body is required").max(2000),
  severity: z.enum(["info", "success", "warning", "danger"]).default("info"),
  audience: z.enum(["all", "users", "admins"]).default("all"),
  link: z.string().trim().max(500).nullable().optional(),
  is_active: z.boolean().default(true),
  starts_at: z.string().optional().nullable(),
  ends_at: z.string().optional().nullable(),
});

export const emailTemplateSchema = z.object({
  subject: z.string().trim().min(3, "Subject is required").max(300),
  html_body: z.string().trim().min(10, "Template body is required").max(200_000),
  text_body: z.string().trim().max(50_000).nullable().optional(),
  is_active: z.boolean().default(true),
});

export const adminUserSchema = z.object({
  email: emailSchema,
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  role_id: z.string().uuid(),
  password: z.union([passwordSchema, z.literal("")]).optional(),
  is_active: z.boolean().default(true),
  is_superadmin: z.boolean().default(false),
});

export const roleSchema = z.object({
  name: z.string().trim().min(2, "Role name is required").max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only"),
  description: z.string().trim().max(500).nullable().optional(),
  permissions: z.array(z.string().trim().max(80)).default([]),
});

export const settingsValueSchema = z.object({
  key: z.string().trim().min(1).max(120),
  value: z.unknown(),
  group: z.string().trim().max(60).optional(),
  label: z.string().trim().max(160).optional(),
  valueType: z.string().trim().max(40).optional(),
});

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

export type FieldErrors = Record<string, string[]>;

/** Convert a Zod error into a flat field -> messages map. */
export function flattenErrors(error: z.ZodError): FieldErrors {
  const result: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) result[key] = [];
    result[key].push(issue.message);
  }
  return result;
}

/** Parse with a schema and return either data or a flattened error map. */
export function parseWith<T>(
  schema: z.ZodSchema<T>,
  input: unknown,
): { success: true; data: T } | { success: false; errors: FieldErrors } {
  const result = schema.safeParse(input);
  if (result.success) return { success: true, data: result.data };
  return { success: false, errors: flattenErrors(result.error) };
}
