/**
 * Premium Crown Elite — built-in transactional email templates.
 *
 * Administrators can override the subject and HTML body of any template from
 * the admin panel (Email Templates). The same {{placeholder}} syntax is used
 * in both places, so an override behaves identically to the built-in version.
 *
 * Every template is a complete, self-contained HTML document built from
 * tables with inline styles only — no external CSS, no web fonts, no images
 * and no SVG, so it renders identically in every mainstream mail client.
 */

export interface EmailTemplateDefinition {
  subject: string;
  html: string;
  text: string;
}

export type TemplateVars = Record<string, string | number | null | undefined>;

/* -------------------------------------------------------------------------- */
/* Palette                                                                      */
/* -------------------------------------------------------------------------- */

const INK = "#0B1220";
const GOLD = "#C9A227";
const GOLD_SOFT = "#E9CD8A";
const GOLD_DEEP = "#9C7418";
const EMERALD = "#10B981";
const ROSE = "#E11D48";
const TEXT = "#0F172A";
const MUTED = "#64748B";
const FAINT = "#94A3B8";
const LINE = "#E6EAF0";
const PANEL = "#F8FAFC";
const CANVAS = "#F1F5F9";

const SERIF = "Georgia, 'Times New Roman', Times, serif";
const SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'Courier New', monospace";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                      */
/* -------------------------------------------------------------------------- */

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Replaces {{placeholders}} with values. Unknown placeholders are left intact. */
export function renderTemplate(body: string, vars: TemplateVars): string {
  return body.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_match, key: string) => {
    // Monetary fields are formatted at render time, once the real amount and
    // currency are known.
    if (key.startsWith("money.")) {
      const [, amountKey, currencyKey] = key.split(".");
      const amount = vars[amountKey];
      const currency = vars[currencyKey];
      if (amount === undefined || amount === null) return _match;
      return formatMoney(amount, String(currency ?? "USD"));
    }

    const value = vars[key];
    if (value === undefined || value === null) return _match;
    return String(value);
  });
}

/** Formats an amount as "USD 1,234.00". */
function formatMoney(amount: string | number, currency: string) {
  const numeric = Number(amount);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return `${currency} ${safe.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * A monetary row value. The currency and amount are resolved and formatted by
 * `renderTemplate` when the message is sent, never at build time.
 */
function money(amount: string, currency: string) {
  const amountKey = amount.replace(/[{}]/g, "").trim();
  const currencyKey = currency.replace(/[{}]/g, "").trim();
  return `{{money.${amountKey}.${currencyKey}}}`;
}

function esc(value: string) {
  return escapeHtml(String(value ?? ""));
}

interface CredentialRow {
  label: string;
  value: string;
  mono?: boolean;
  emphasis?: boolean;
}

interface CredentialCard {
  title: string;
  rows: CredentialRow[];
}

/**
 * A bordered card inside the message body that presents the referral code and
 * account ID like a private invitation slip.
 */
function credentialCardHtml(card: CredentialCard) {
  const rows = card.rows
    .map((row, index) => {
      const isLast = index === card.rows.length - 1;
      return `
                <tr>
                  <td style="padding:${index === 0 ? "20" : "14"}px 24px 0 24px;font-family:${SANS};font-size:10.5px;line-height:1.4;font-weight:700;color:${MUTED};letter-spacing:0.16em;text-transform:uppercase;">${esc(row.label)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 24px ${isLast ? "22" : "14"}px 24px;border-bottom:${isLast ? "none" : `1px solid ${LINE}`};font-family:${row.mono ? MONO : SANS};font-size:${row.emphasis ? "20px" : "15px"};line-height:1.45;font-weight:${row.emphasis ? "700" : "600"};color:${INK};letter-spacing:${row.mono ? "0.07em" : "0"};">${esc(row.value)}</td>
                </tr>`;
    })
    .join("");

  return `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 26px 0;border:1px solid ${LINE};border-radius:12px;border-collapse:separate;background:#FFFFFF;">
                <tr>
                  <td style="background:${INK};border-radius:12px 12px 0 0;padding:13px 24px;font-family:${SANS};font-size:10.5px;line-height:1.4;font-weight:700;color:${GOLD_SOFT};letter-spacing:0.2em;text-transform:uppercase;">${esc(card.title)}</td>
                </tr>${rows}
              </table>`;
}

interface LayoutOptions {
  eyebrow?: string;
  heading: string;
  intro?: string;
  paragraph?: string;
  credentialCard?: CredentialCard;
  reference?: string;
  rows?: { label: string; value: string }[];
  cta?: { label: string; url: string };
  /**
   * Raw URL shown as plain text under the button. Brevo click tracking
   * rewrites every <a href> through its tracking domain; a plain-text URL is
   * never rewritten, so the link still works if the tracked redirect fails.
   */
  ctaFallback?: string;
  secondaryCta?: { label: string; url: string };
  note?: string;
  noteTone?: "info" | "success" | "warning";
  footerNote?: string;
}

/**
 * The shared shell for every message: a deep navy masthead carrying the
 * crown ornament and the wordmark, a hairline gold rule, the message body,
 * and a formal footer.
 */
function layout(options: LayoutOptions): string {
  const noteBorder =
    options.noteTone === "success"
      ? EMERALD
      : options.noteTone === "warning"
        ? ROSE
        : GOLD;

  const rowsHtml = options.rows?.length
    ? `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px 0;">
                ${options.rows
                  .map(
                    (row) => `
                <tr>
                  <td style="padding:12px 0;border-bottom:1px solid ${LINE};font-family:${SANS};font-size:12px;line-height:1.5;color:${MUTED};text-transform:uppercase;letter-spacing:0.08em;width:42%;vertical-align:top;">${esc(row.label)}</td>
                  <td align="right" style="padding:12px 0;border-bottom:1px solid ${LINE};font-family:${SANS};font-size:14px;line-height:1.5;color:${TEXT};font-weight:600;text-align:right;">${row.value}</td>
                </tr>`,
                  )
                  .join("")}
              </table>`
    : "";

  const ctaHtml = options.cta
    ? `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px 0;">
                <tr>
                  <td align="left" style="border-radius:8px;background:${GOLD};">
                    <a href="${esc(options.cta.url)}" style="display:inline-block;padding:14px 30px;font-family:${SANS};font-size:13px;font-weight:700;line-height:1;color:${INK};text-decoration:none;text-transform:uppercase;letter-spacing:0.08em;border-radius:8px;">${esc(options.cta.label)}</a>
                  </td>
                </tr>
              </table>`
    : "";

  const ctaFallbackHtml = options.ctaFallback
    ? `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 24px 0;">
                <tr>
                  <td style="background:${PANEL};border:1px solid ${LINE};border-radius:8px;padding:12px 14px;font-family:${SANS};font-size:12px;line-height:1.65;color:${MUTED};">
                    If the button above does not open, copy this link into your browser:<br />
                    <span style="font-family:${MONO};font-size:11.5px;line-height:1.65;color:${GOLD_DEEP};word-break:break-all;">${esc(options.ctaFallback)}</span>
                  </td>
                </tr>
              </table>`
    : "";

  const secondaryCtaHtml = options.secondaryCta
    ? `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px 0;">
                <tr>
                  <td align="left" style="font-family:${SANS};font-size:13px;line-height:1.5;">
                    <a href="${esc(options.secondaryCta.url)}" style="color:${GOLD_DEEP};text-decoration:underline;">${esc(options.secondaryCta.label)}</a>
                  </td>
                </tr>
              </table>`
    : "";

  const noteHtml = options.note
    ? `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:8px 0 28px 0;">
                <tr>
                  <td style="background:${PANEL};border-left:3px solid ${noteBorder};border-radius:0 6px 6px 0;padding:14px 16px;font-family:${SANS};font-size:13px;line-height:1.65;color:#334155;">${options.note}</td>
                </tr>
              </table>`
    : "";

  const referenceHtml = options.reference
    ? `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px 0;">
                <tr>
                  <td style="background:${PANEL};border:1px solid ${LINE};border-radius:6px;padding:7px 12px;font-family:${SANS};font-size:11px;line-height:1.4;color:${MUTED};letter-spacing:0.1em;text-transform:uppercase;">Reference ${esc(options.reference)}</td>
                </tr>
              </table>`
    : "";

  const eyebrowHtml = options.eyebrow
    ? `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:11px;line-height:1.4;font-weight:700;color:${GOLD};letter-spacing:0.2em;text-transform:uppercase;">${esc(options.eyebrow)}</p>`
    : "";

  const introHtml = options.intro
    ? `<p style="margin:0 0 22px 0;font-family:${SANS};font-size:15px;line-height:1.7;color:${TEXT};">${esc(options.intro)}</p>`
    : "";

  const paragraphHtml = options.paragraph
    ? `<p style="margin:0 0 20px 0;font-family:${SANS};font-size:15px;line-height:1.7;color:${TEXT};">${esc(options.paragraph)}</p>`
    : "";

  const credentialHtml = options.credentialCard
    ? credentialCardHtml(options.credentialCard)
    : "";

  const footerNoteHtml = options.footerNote
    ? `<p style="margin:24px 0 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${FAINT};">${esc(options.footerNote)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(options.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${CANVAS};-webkit-text-size-adjust:100%;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${CANVAS};">
  <tr>
    <td align="center" style="padding:32px 12px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="width:600px;max-width:600px;">

        <!-- Masthead -->
        <tr>
          <td style="background:${INK};border-radius:16px 16px 0 0;padding:34px 40px 30px 40px;text-align:center;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
              <tr>
                <td align="center" style="padding:0 0 14px 0;">
                  <img src="{{logo_url}}" width="52" height="52" alt="Premium Crown Elite" style="display:block;width:52px;height:52px;margin:0 auto;border:0;outline:none;text-decoration:none;" />
                </td>
              </tr>
              <tr>
                <td align="center" style="padding:0;font-family:${SERIF};font-size:19px;line-height:1.3;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:#FFFFFF;">Premium Crown <span style="color:${GOLD_SOFT};">Elite</span></td>
              </tr>
              <tr>
                <td align="center" style="padding:14px 0 0 0;font-family:${SANS};font-size:10px;line-height:1.4;letter-spacing:0.26em;text-transform:uppercase;color:rgba(255,255,255,0.45);">Private wealth management</td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Gold rule -->
        <tr>
          <td style="height:3px;background:${GOLD};font-size:0;line-height:0;">&nbsp;</td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background:#FFFFFF;padding:36px 40px 38px 40px;">
            ${eyebrowHtml}
            <h1 style="margin:0 0 16px 0;font-family:${SERIF};font-size:27px;line-height:1.25;font-weight:400;color:${INK};">${esc(options.heading)}</h1>
            ${introHtml}
            ${referenceHtml}
            ${rowsHtml}
            ${paragraphHtml}
            ${credentialHtml}
            ${noteHtml}
            ${ctaHtml}
            ${ctaFallbackHtml}
            ${secondaryCtaHtml}
            ${footerNoteHtml}
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:${PANEL};border-top:1px solid ${LINE};border-radius:0 0 16px 16px;padding:24px 40px 26px 40px;text-align:center;">
            <p style="margin:0 0 6px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${MUTED};">Premium Crown Elite &middot; Private client services</p>
            <p style="margin:0 0 14px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${MUTED};">Support: {{support_email}}</p>
            <p style="margin:0;font-family:${SANS};font-size:11.5px;line-height:1.6;color:${FAINT};">This message was sent by Premium Crown Elite. If you did not expect it, you can safely ignore this email.</p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

/* -------------------------------------------------------------------------- */
/* Templates                                                                    */
/* -------------------------------------------------------------------------- */

export const EMAIL_TEMPLATES: Record<string, EmailTemplateDefinition> = {
  /* ------------------------------- account ------------------------------- */
  welcome: {
    subject: "Welcome to Premium Crown Elite — verify your email",
    html: layout({
      eyebrow: "Account created",
      heading: "Welcome to Premium Crown Elite",
      intro:
        "Thank you for choosing Premium Crown Elite. Your account has been created and your private client desk is ready for you.",
      paragraph:
        "To activate your account, please confirm your email address using the secure link below. Once confirmed, a short account setup questionnaire will walk you through the details we need in order to tailor your investment mandate to you.",
      note:
        "Your verification link is unique to you. If you did not create an account with us, you can safely ignore this message.",
      cta: { label: "Verify my email", url: "{{verify_link}}" },
      ctaFallback: "{{verify_link}}",
      footerNote:
        "Why we ask: regulatory due diligence requires us to confirm your email address and understand your financial profile before you invest.",
    }),
    text: "Welcome to Premium Crown Elite. Confirm your email address to activate your account and continue with your account setup: {{verify_link}}",
  },

  /* ----------------------------- referral ------------------------------- */
  referral_invitation: {
    subject: "Your invitation to Premium Crown Elite",
    html: layout({
      eyebrow: "Private invitation",
      heading: "Welcome to Premium Crown Elite",
      intro:
        "Dear {{first_name}}, you have been personally invited to join Premium Crown Elite, a private wealth platform built for disciplined investors.",
      paragraph:
        "We are honoured to extend this invitation to you. Below are your account details, which you will need to complete your registration profile. Select the button below and we will verify your referral code and account ID, then open your registration form with your name and email already filled in.",
      credentialCard: {
        title: "Your invitation details",
        rows: [
          { label: "Referral code", value: "{{referral_code}}", mono: true, emphasis: true },
          { label: "Account ID", value: "{{account_id}}", mono: true, emphasis: true },
          { label: "Invited email", value: "{{invited_email}}" },
        ],
      },
      note:
        "This invitation is personal to you and can be used once. If the button does not open, copy the link shown below it into your browser, or enter the same referral code and account ID on the Join page, which you can reach from the sign-in page.",
      cta: { label: "Complete your registration", url: "{{register_link}}" },
      ctaFallback: "{{register_link}}",
      footerNote:
        "For your security, never share your referral code or account ID. If you did not expect this invitation, you can safely ignore this email.",
    }),
    text: "Dear {{first_name}},\n\nYou have been personally invited to join Premium Crown Elite.\n\nYour invitation details:\nReferral code: {{referral_code}}\nAccount ID: {{account_id}}\nInvited email: {{invited_email}}\n\nComplete your registration here: {{register_link}}\n\nYou can also enter these details on the Join page, reachable from the sign-in page. This invitation can be used once. Never share your referral code or account ID.",
  },

  account_ready: {
    subject: "Your Premium Crown Elite account has been created",
    html: layout({
      eyebrow: "Account created",
      heading: "Your account has been created, {{first_name}}",
      intro:
        "Your registration is complete and your Premium Crown Elite account has been created.",
      paragraph:
        "Below are your account details for your records. Sign in with the email address and password you chose during registration, then complete the short account setup questionnaire to finish your profile.",
      credentialCard: {
        title: "Your account details",
        rows: [
          { label: "Account holder", value: "{{full_name}}" },
          { label: "Email address", value: "{{account_email}}" },
          { label: "Account ID", value: "{{account_id}}", mono: true },
        ],
      },
      note:
        "The account setup questionnaire takes only a few minutes. Your answers help us tailor your experience to your financial goals.",
      cta: { label: "Sign in and continue setup", url: "{{signin_link}}" },
      ctaFallback: "{{signin_link}}",
      footerNote:
        "If you did not complete this registration, contact our private client desk straight away so we can secure the account.",
    }),
    text: "Dear {{first_name}},\n\nYour Premium Crown Elite account has been created.\n\nAccount holder: {{full_name}}\nEmail address: {{account_email}}\nAccount ID: {{account_id}}\n\nSign in with the email address and password you chose during registration: {{signin_link}}\n\nAfter you sign in, complete the short account setup questionnaire to finish your profile.",
  },

  email_verification: {
    subject: "Confirm your email address",
    html: layout({
      eyebrow: "Security",
      heading: "Confirm your email address",
      intro:
        "One quick step and your account is active. Confirming your email address protects your balance and keeps our security alerts reaching you.",
      paragraph:
        "After you confirm, we will guide you through a short account setup questionnaire so we can match you with the right investment products.",
      cta: { label: "Confirm my email", url: "{{verify_link}}" },
      ctaFallback: "{{verify_link}}",
      footerNote:
        "If you did not request this email, no action is required — the link cannot be used without you.",
    }),
    text: "Confirm your email address to activate your Premium Crown Elite account: {{verify_link}}",
  },

  password_reset: {
    subject: "Reset your Premium Crown Elite password",
    html: layout({
      eyebrow: "Security",
      heading: "Reset your password",
      intro:
        "We received a request to reset the password on your Premium Crown Elite account. Use the secure link below to choose a new one.",
      note:
        "For your security, this link can only be used once and it expires shortly. If you did not request a password reset, no action is needed — your password has not changed.",
      cta: { label: "Choose a new password", url: "{{reset_link}}" },
      ctaFallback: "{{reset_link}}",
      footerNote:
        "We will never ask you for your password by email, phone or chat. Premium Crown Elite staff will never request it.",
    }),
    text: "Reset your Premium Crown Elite password: {{reset_link}} — this link can only be used once and expires shortly.",
  },

  password_changed: {
    subject: "Your password was changed",
    html: layout({
      eyebrow: "Security",
      heading: "Your password has been changed",
      intro:
        "The password on your account was changed successfully. If this was you, no further action is needed.",
      note:
        "If you did not make this change, reset your password immediately and contact our private client desk so we can secure your account.",
      cta: { label: "Review account activity", url: "{{settings_link}}" },
    }),
    text: "The password on your Premium Crown Elite account was changed on {{date}}. Review your account activity: {{settings_link}}",
  },

  account_setup_complete: {
    subject: "Your Premium Crown Elite account is ready",
    html: layout({
      eyebrow: "Account active",
      heading: "Your account is ready",
      intro:
        "Your account setup is complete and your private client profile is now active. Welcome to Premium Crown Elite.",
      paragraph:
        "Your dashboard now shows your balances, your transaction ledger and the investment products available to you. You can fund your account at any time, and our verification team will review your account while you do.",
      cta: { label: "Open your dashboard", url: "{{dashboard_link}}" },
      footerNote:
        "Your suitability profile determines which products we recommend. You can review it at any time from your profile settings.",
    }),
    text: "Your Premium Crown Elite account setup is complete. Open your dashboard: {{dashboard_link}}",
  },

  account_update: {
    subject: "Your account details were updated",
    html: layout({
      eyebrow: "Account",
      heading: "Your details were updated",
      intro: "We are writing to confirm a change that was made to your account details.",
      rows: [
        { label: "Change", value: "{{change}}" },
        { label: "Updated", value: "{{date}}" },
      ],
      cta: { label: "View my profile", url: "{{profile_link}}" },
      note: "If you did not make this change, contact us immediately and we will secure your account.",
    }),
    text: "Your account details were updated on {{date}}: {{change}}. View your profile: {{profile_link}}",
  },

  security_alert: {
    subject: "Security alert on your account",
    html: layout({
      eyebrow: "Security",
      heading: "We noticed activity on your account",
      intro:
        "For your protection we are letting you know about an event that was recorded against your account.",
      rows: [
        { label: "Event", value: "{{event}}" },
        { label: "Time", value: "{{date}}" },
        { label: "Location", value: "{{location}}" },
      ],
      cta: { label: "Secure my account", url: "{{settings_link}}" },
      note: "If this was not you, reset your password and contact us straight away. We will act immediately to protect your funds.",
    }),
    text: "Security alert on your Premium Crown Elite account: {{event}} at {{date}} from {{location}}. Secure your account: {{settings_link}}",
  },

  /* ------------------------------- deposit ------------------------------- */
  deposit_submitted: {
    subject: "We received your deposit request",
    html: layout({
      eyebrow: "Deposit",
      heading: "Your deposit is being processed",
      intro:
        "Your deposit request has been recorded. We will verify the incoming payment and credit your balance once it is confirmed.",
      reference: "{{reference}}",
      rows: [
        { label: "Amount", value: money("{{amount}}", "{{currency}}") },
        { label: "Method", value: "{{method}}" },
        { label: "Submitted", value: "{{date}}" },
      ],
      cta: { label: "Track this deposit", url: "{{transactions_link}}" },
      footerNote:
        "Deposits are credited only after verification. You will receive a second email the moment your balance is updated.",
    }),
    text: "Deposit {{reference}} for {{amount}} submitted via {{method}} on {{date}}. Track it here: {{transactions_link}}",
  },

  deposit_under_review: {
    subject: "Your deposit is being reviewed",
    html: layout({
      eyebrow: "Deposit",
      heading: "Your deposit is under review",
      intro:
        "A member of our verification team is reviewing your deposit. This normally takes a short while, and we will write to you as soon as it is approved or if we need anything further.",
      reference: "{{reference}}",
      rows: [{ label: "Amount", value: money("{{amount}}", "{{currency}}") }],
      cta: { label: "Track this deposit", url: "{{transactions_link}}" },
    }),
    text: "Deposit {{reference}} is under review. Track it here: {{transactions_link}}",
  },

  deposit_approved: {
    subject: "Your deposit has been approved",
    html: layout({
      eyebrow: "Deposit",
      heading: "Your deposit has been credited",
      intro:
        "Your deposit has been verified and credited to your available balance. A matching transaction record is now in your history.",
      reference: "{{reference}}",
      rows: [
        { label: "Amount credited", value: money("{{amount}}", "{{currency}}") },
        { label: "Approved", value: "{{date}}" },
      ],
      cta: { label: "View my balance", url: "{{dashboard_link}}" },
      note: "{{note}}",
    }),
    text: "Deposit {{reference}} of {{amount}} approved on {{date}}. View your balance: {{dashboard_link}}",
  },

  deposit_declined: {
    subject: "Your deposit request was declined",
    html: layout({
      eyebrow: "Deposit",
      heading: "We could not verify this deposit",
      intro:
        "We were not able to verify this deposit, so no funds have been credited to your account.",
      reference: "{{reference}}",
      rows: [
        { label: "Amount requested", value: money("{{amount}}", "{{currency}}") },
        { label: "Decision", value: "{{date}}" },
      ],
      cta: { label: "Contact support", url: "{{support_link}}" },
      note: "{{note}}",
    }),
    text: "Deposit {{reference}} was declined. {{note}} Contact us: {{support_link}}",
  },

  deposit_info_requested: {
    subject: "We need more information about your deposit",
    html: layout({
      eyebrow: "Deposit",
      heading: "We need a little more information",
      intro:
        "We need a little more information before we can complete your deposit.",
      reference: "{{reference}}",
      note: "{{note}}",
      cta: { label: "Respond to this request", url: "{{deposit_link}}" },
    }),
    text: "We need more information about deposit {{reference}}: {{note}} Respond here: {{deposit_link}}",
  },

  /* ------------------------------ gift card ------------------------------ */
  giftcard_submitted: {
    subject: "We received your gift card exchange",
    html: layout({
      eyebrow: "Gift card exchange",
      heading: "Your exchange request has been received",
      intro:
        "Your exchange request has been recorded. A member of our team will verify the card and the photographs before any value is credited to your balance.",
      reference: "{{reference}}",
      rows: [
        { label: "Card value", value: money("{{amount}}", "{{currency}}") },
        { label: "Brand", value: "{{brand}}" },
        { label: "Submitted", value: "{{date}}" },
      ],
      cta: { label: "Track this exchange", url: "{{giftcard_link}}" },
      footerNote:
        "Card details are encrypted at rest and are never shared outside our verification team.",
    }),
    text: "Gift card exchange {{reference}} for {{amount}} received on {{date}}. Track it here: {{giftcard_link}}",
  },

  giftcard_under_review: {
    subject: "Your gift card is being reviewed",
    html: layout({
      eyebrow: "Gift card exchange",
      heading: "Your exchange is under review",
      intro:
        "We are verifying the card and the images you provided. We will let you know the outcome as soon as the review is complete.",
      reference: "{{reference}}",
      cta: { label: "Track this exchange", url: "{{giftcard_link}}" },
    }),
    text: "Gift card exchange {{reference}} is under review. Track it here: {{giftcard_link}}",
  },

  giftcard_approved: {
    subject: "Your gift card exchange was approved",
    html: layout({
      eyebrow: "Gift card exchange",
      heading: "Your exchange has been approved",
      intro:
        "Your gift card has been verified and the approved value has been credited to your available balance.",
      reference: "{{reference}}",
      rows: [
        { label: "Approved value", value: money("{{amount}}", "{{currency}}") },
        { label: "Approved", value: "{{date}}" },
      ],
      cta: { label: "View my balance", url: "{{dashboard_link}}" },
      note: "{{note}}",
    }),
    text: "Gift card exchange {{reference}} approved for {{amount}} on {{date}}. View your balance: {{dashboard_link}}",
  },

  giftcard_declined: {
    subject: "Your gift card exchange was declined",
    html: layout({
      eyebrow: "Gift card exchange",
      heading: "We could not verify this card",
      intro:
        "We were not able to verify this gift card, so no value has been credited to your account.",
      reference: "{{reference}}",
      note: "{{note}}",
      cta: { label: "Contact support", url: "{{support_link}}" },
    }),
    text: "Gift card exchange {{reference}} was declined. {{note}} Contact us: {{support_link}}",
  },

  giftcard_info_requested: {
    subject: "We need more information about your gift card",
    html: layout({
      eyebrow: "Gift card exchange",
      heading: "We need a little more information",
      intro:
        "We need a little more information before we can complete your exchange.",
      reference: "{{reference}}",
      note: "{{note}}",
      cta: { label: "Respond to this request", url: "{{giftcard_link}}" },
    }),
    text: "We need more information about gift card exchange {{reference}}: {{note}} Respond here: {{giftcard_link}}",
  },

  /* ----------------------------- investment ----------------------------- */
  investment_created: {
    subject: "Your investment has been created",
    html: layout({
      eyebrow: "Investment",
      heading: "Your investment has been recorded",
      intro:
        "Your subscription has been recorded and the amount is committed from your available balance.",
      reference: "{{reference}}",
      rows: [
        { label: "Plan", value: "{{plan_name}}" },
        { label: "Amount", value: money("{{amount}}", "{{currency}}") },
        { label: "Applicable return", value: "{{rate}}" },
        { label: "Expected maturity", value: "{{maturity}}" },
      ],
      cta: { label: "View this investment", url: "{{investment_link}}" },
      footerNote:
        "The applicable rate recorded above applies for the full term of this investment.",
    }),
    text: "Investment {{reference}} created: {{amount}} in {{plan_name}} at {{rate}}, maturing {{maturity}}. View it: {{investment_link}}",
  },

  investment_activated: {
    subject: "Your investment is now active",
    html: layout({
      eyebrow: "Investment",
      heading: "Your investment is now active",
      intro:
        "Your investment has been activated and the term has started. The maturity date below is calculated from the activation date.",
      reference: "{{reference}}",
      rows: [
        { label: "Plan", value: "{{plan_name}}" },
        { label: "Amount", value: money("{{amount}}", "{{currency}}") },
        { label: "Maturity date", value: "{{maturity}}" },
      ],
      cta: { label: "View this investment", url: "{{investment_link}}" },
    }),
    text: "Investment {{reference}} is now active and matures on {{maturity}}. View it: {{investment_link}}",
  },

  investment_updated: {
    subject: "An update on your investment",
    html: layout({
      eyebrow: "Investment",
      heading: "An update on your investment",
      intro: "There is an update on one of your investments.",
      reference: "{{reference}}",
      note: "{{note}}",
      cta: { label: "View this investment", url: "{{investment_link}}" },
    }),
    text: "Update on investment {{reference}}: {{note}} View it: {{investment_link}}",
  },

  investment_matured: {
    subject: "Your investment has matured",
    html: layout({
      eyebrow: "Investment",
      heading: "Your investment has matured",
      intro:
        "The term on your investment has completed. The return recorded against the plan terms is now ready for settlement.",
      reference: "{{reference}}",
      rows: [
        { label: "Principal", value: money("{{amount}}", "{{currency}}") },
        { label: "Return", value: money("{{return}}", "{{currency}}") },
        { label: "Matured", value: "{{date}}" },
      ],
      cta: { label: "View this investment", url: "{{investment_link}}" },
      footerNote:
        "The amount above reflects the terms recorded on your investment.",
    }),
    text: "Investment {{reference}} matured on {{date}}. Principal {{amount}}, return {{return}}. View it: {{investment_link}}",
  },

  investment_completed: {
    subject: "Your investment has been completed",
    html: layout({
      eyebrow: "Investment",
      heading: "Your investment has been settled",
      intro:
        "Your investment has been settled. The principal and the applicable return have been credited to your available balance.",
      reference: "{{reference}}",
      rows: [
        { label: "Principal returned", value: money("{{amount}}", "{{currency}}") },
        { label: "Return credited", value: money("{{return}}", "{{currency}}") },
        { label: "Settled", value: "{{date}}" },
      ],
      cta: { label: "View my transactions", url: "{{transactions_link}}" },
      note: "The amount above reflects the terms recorded on your investment.",
    }),
    text: "Investment {{reference}} completed on {{date}}. {{amount}} principal and {{return}} return credited. View your transactions: {{transactions_link}}",
  },

  /* ------------------------------ withdrawal ---------------------------- */
  withdrawal_submitted: {
    subject: "We received your withdrawal request",
    html: layout({
      eyebrow: "Withdrawal",
      heading: "Your withdrawal request has been received",
      intro:
        "Your withdrawal has been recorded and the amount is now reserved, so it cannot be committed elsewhere while the request is processed.",
      reference: "{{reference}}",
      rows: [
        { label: "Amount", value: money("{{amount}}", "{{currency}}") },
        { label: "Fee", value: money("{{fee}}", "{{currency}}") },
        { label: "Method", value: "{{method}}" },
      ],
      cta: { label: "Track this withdrawal", url: "{{withdrawal_link}}" },
    }),
    text: "Withdrawal {{reference}} for {{amount}} (fee {{fee}}) received via {{method}}. Track it here: {{withdrawal_link}}",
  },

  withdrawal_processing: {
    subject: "Your withdrawal is being processed",
    html: layout({
      eyebrow: "Withdrawal",
      heading: "Your withdrawal is being processed",
      intro: "Your withdrawal has been approved and we are processing the payment to you.",
      reference: "{{reference}}",
      rows: [
        { label: "Amount", value: money("{{amount}}", "{{currency}}") },
        { label: "Method", value: "{{method}}" },
      ],
      cta: { label: "Track this withdrawal", url: "{{withdrawal_link}}" },
    }),
    text: "Withdrawal {{reference}} for {{amount}} via {{method}} is being processed. Track it here: {{withdrawal_link}}",
  },

  withdrawal_approved: {
    subject: "Your withdrawal has been approved",
    html: layout({
      eyebrow: "Withdrawal",
      heading: "Your withdrawal has been approved",
      intro: "Your withdrawal request has been approved and the payment is being arranged.",
      reference: "{{reference}}",
      rows: [
        { label: "Amount", value: money("{{amount}}", "{{currency}}") },
        { label: "Approved", value: "{{date}}" },
      ],
      cta: { label: "Track this withdrawal", url: "{{withdrawal_link}}" },
    }),
    text: "Withdrawal {{reference}} for {{amount}} approved on {{date}}. Track it here: {{withdrawal_link}}",
  },

  withdrawal_paid: {
    subject: "Your withdrawal has been paid",
    html: layout({
      eyebrow: "Withdrawal",
      heading: "Your withdrawal has been paid",
      intro:
        "Your withdrawal has been paid out. A matching transaction record is now in your history.",
      reference: "{{reference}}",
      rows: [
        { label: "Amount paid", value: money("{{amount}}", "{{currency}}") },
        { label: "Method", value: "{{method}}" },
        { label: "Payment reference", value: "{{payment_reference}}" },
        { label: "Paid", value: "{{date}}" },
      ],
      cta: { label: "View my transactions", url: "{{transactions_link}}" },
    }),
    text: "Withdrawal {{reference}} for {{amount}} was paid via {{method}} on {{date}}. Reference {{payment_reference}}. View your transactions: {{transactions_link}}",
  },

  withdrawal_declined: {
    subject: "Your withdrawal request was declined",
    html: layout({
      eyebrow: "Withdrawal",
      heading: "Your withdrawal was declined",
      intro:
        "Your withdrawal was not approved, so the reserved amount and the fee have been returned to your available balance.",
      reference: "{{reference}}",
      note: "{{note}}",
      cta: { label: "Contact support", url: "{{support_link}}" },
    }),
    text: "Withdrawal {{reference}} was declined. {{note}} Contact us: {{support_link}}",
  },

  withdrawal_info_requested: {
    subject: "We need more information about your withdrawal",
    html: layout({
      eyebrow: "Withdrawal",
      heading: "We need a little more information",
      intro:
        "We need a little more information before we can complete your withdrawal.",
      reference: "{{reference}}",
      note: "{{note}}",
      cta: { label: "Respond to this request", url: "{{withdrawal_link}}" },
    }),
    text: "We need more information about withdrawal {{reference}}: {{note}} Respond here: {{withdrawal_link}}",
  },

  /* -------------------------------- support ------------------------------ */
  support_ticket_created: {
    subject: "New support ticket — {{subject}}",
    html: layout({
      eyebrow: "Private client desk",
      heading: "A new ticket has been opened",
      intro:
        "A new ticket has been opened and is waiting for a reply from our private client desk.",
      reference: "{{reference}}",
      rows: [
        { label: "Subject", value: "{{subject}}" },
        { label: "Category", value: "{{category}}" },
        { label: "Priority", value: "{{priority}}" },
        { label: "Customer", value: "{{customer}}" },
      ],
      cta: { label: "Open the ticket", url: "{{admin_ticket_link}}" },
      note: "{{description}}",
    }),
    text: "New ticket {{reference}} — {{subject}} ({{category}}, {{priority}}) from {{customer}}. {{description}}",
  },

  support_reply: {
    subject: "Replied to your support ticket",
    html: layout({
      eyebrow: "Private client desk",
      heading: "We have replied to your ticket",
      intro:
        "A member of our team has replied to your support ticket. The reply is also in your ticket thread, so you can respond to it directly.",
      reference: "{{reference}}",
      note: "{{reply}}",
      cta: { label: "Open the ticket", url: "{{ticket_link}}" },
    }),
    text: "We replied to your ticket {{reference}}: {{reply}} Open it here: {{ticket_link}}",
  },

  support_resolved: {
    subject: "Your support ticket has been resolved",
    html: layout({
      eyebrow: "Private client desk",
      heading: "Your ticket has been resolved",
      intro:
        "Your support ticket has been marked as resolved. If the answer was not complete, you can reopen the ticket and we will continue.",
      reference: "{{reference}}",
      cta: { label: "Open the ticket", url: "{{ticket_link}}" },
    }),
    text: "Your support ticket {{reference}} has been resolved. Open it here: {{ticket_link}}",
  },

  support_reopened: {
    subject: "Your support ticket was reopened",
    html: layout({
      eyebrow: "Private client desk",
      heading: "Your ticket has been reopened",
      intro:
        "Your support ticket has been reopened and is back with our private client desk. We will pick it up again shortly.",
      reference: "{{reference}}",
      cta: { label: "Open the ticket", url: "{{ticket_link}}" },
    }),
    text: "Your support ticket {{reference}} has been reopened. Open it here: {{ticket_link}}",
  },
};
