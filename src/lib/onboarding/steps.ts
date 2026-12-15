/**
 * The account setup questionnaire.
 *
 * A professional suitability/KYC flow modelled on the onboarding patterns
 * used by retail brokers: personal details, employment, financial profile,
 * investment objectives and risk tolerance, then how the customer found us.
 */

export interface Option {
  value: string;
  label: string;
  description?: string;
}

export const EMPLOYMENT_STATUS: Option[] = [
  { value: "employed", label: "Employed", description: "Working for an organisation" },
  { value: "self_employed", label: "Self-employed", description: "Freelance or contract" },
  { value: "business_owner", label: "Business owner", description: "You run a company" },
  { value: "retired", label: "Retired", description: "Drawing on retirement income" },
  { value: "student", label: "Student", description: "Studying full time" },
  { value: "not_employed", label: "Not currently employed" },
];

export const INDUSTRIES: Option[] = [
  { value: "financial_services", label: "Financial services" },
  { value: "technology", label: "Technology" },
  { value: "healthcare", label: "Healthcare" },
  { value: "education", label: "Education" },
  { value: "professional_services", label: "Professional services" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "retail_hospitality", label: "Retail and hospitality" },
  { value: "real_estate", label: "Real estate" },
  { value: "legal", label: "Legal" },
  { value: "public_sector", label: "Public sector" },
  { value: "agriculture", label: "Agriculture" },
  { value: "other", label: "Other" },
];

export const ANNUAL_INCOME_BANDS: Option[] = [
  { value: "under_25k", label: "Under $25,000" },
  { value: "25k_50k", label: "$25,000 – $50,000" },
  { value: "50k_100k", label: "$50,000 – $100,000" },
  { value: "100k_250k", label: "$100,000 – $250,000" },
  { value: "250k_500k", label: "$250,000 – $500,000" },
  { value: "500k_1m", label: "$500,000 – $1,000,000" },
  { value: "1m_plus", label: "Over $1,000,000" },
];

export const NET_WORTH_BANDS: Option[] = [
  { value: "under_50k", label: "Under $50,000" },
  { value: "50k_250k", label: "$50,000 – $250,000" },
  { value: "250k_1m", label: "$250,000 – $1,000,000" },
  { value: "1m_5m", label: "$1,000,000 – $5,000,000" },
  { value: "5m_plus", label: "Over $5,000,000" },
];

export const LIQUID_NET_WORTH_BANDS: Option[] = [
  { value: "under_25k", label: "Under $25,000" },
  { value: "25k_100k", label: "$25,000 – $100,000" },
  { value: "100k_500k", label: "$100,000 – $500,000" },
  { value: "500k_2m", label: "$500,000 – $2,000,000" },
  { value: "2m_plus", label: "Over $2,000,000" },
];

export const SOURCE_OF_FUNDS: Option[] = [
  { value: "employment_income", label: "Employment income" },
  { value: "savings", label: "Personal savings" },
  { value: "business_income", label: "Business income" },
  { value: "investment_returns", label: "Investment returns" },
  { value: "property", label: "Property" },
  { value: "inheritance", label: "Inheritance" },
  { value: "family", label: "Family support" },
  { value: "other", label: "Other" },
];

export const INVESTMENT_OBJECTIVES: Option[] = [
  {
    value: "capital_preservation",
    label: "Capital preservation",
    description: "Protect the value of what I have invested",
  },
  {
    value: "steady_income",
    label: "Steady income",
    description: "Generate a dependable return",
  },
  {
    value: "balanced_growth",
    label: "Balanced growth",
    description: "Grow steadily while keeping volatility in check",
  },
  {
    value: "aggressive_growth",
    label: "Aggressive growth",
    description: "Maximise growth, accepting larger swings",
  },
  {
    value: "wealth_building",
    label: "Long-term wealth building",
    description: "Compound over a multi-year horizon",
  },
];

export const RISK_TOLERANCE: Option[] = [
  { value: "conservative", label: "Conservative", description: "I want to avoid losses" },
  { value: "moderate", label: "Moderate", description: "Small fluctuations are fine" },
  { value: "balanced", label: "Balanced", description: "I accept moderate movement" },
  { value: "growth", label: "Growth", description: "I am comfortable with larger swings" },
  { value: "aggressive", label: "Aggressive", description: "I can handle significant volatility" },
];

export const INVESTMENT_HORIZON: Option[] = [
  { value: "0_6m", label: "Within 6 months" },
  { value: "6_12m", label: "6 – 12 months" },
  { value: "1_3y", label: "1 – 3 years" },
  { value: "3_5y", label: "3 – 5 years" },
  { value: "5y_plus", label: "More than 5 years" },
];

export const INVESTING_EXPERIENCE: Option[] = [
  { value: "new", label: "New to investing", description: "This is my first portfolio" },
  { value: "some", label: "Some experience", description: "I have invested before" },
  { value: "experienced", label: "Experienced", description: "I manage my own portfolio" },
  { value: "professional", label: "Professional", description: "I work in finance" },
];

export const INTENDED_INVESTMENT_BANDS: Option[] = [
  { value: "under_1k", label: "Under $1,000" },
  { value: "1k_5k", label: "$1,000 – $5,000" },
  { value: "5k_25k", label: "$5,000 – $25,000" },
  { value: "25k_100k", label: "$25,000 – $100,000" },
  { value: "100k_plus", label: "Over $100,000" },
];

export const REFERRAL_SOURCES: Option[] = [
  { value: "search_engine", label: "Search engine" },
  { value: "social_media", label: "Social media" },
  { value: "friend_or_family", label: "A friend or family member" },
  { value: "referral", label: "A referral partner" },
  { value: "advertisement", label: "An advertisement" },
  { value: "event", label: "An event or seminar" },
  { value: "broker", label: "My financial adviser" },
  { value: "other", label: "Other" },
];

export const STEP_META = [
  {
    key: "about",
    eyebrow: "Step 1",
    title: "Tell us about yourself",
    description:
      "We use these details to confirm your identity and to keep your account records accurate.",
  },
  {
    key: "employment",
    eyebrow: "Step 2",
    title: "Your employment",
    description:
      "Regulators require us to understand where your money comes from before you invest it.",
  },
  {
    key: "financial",
    eyebrow: "Step 3",
    title: "Your financial profile",
    description:
      "These ranges help us match you to products that suit your circumstances.",
  },
  {
    key: "investment",
    eyebrow: "Step 4",
    title: "Your investment profile",
    description:
      "Tell us what you are trying to achieve and how much movement you are comfortable with.",
  },
  {
    key: "source",
    eyebrow: "Step 5",
    title: "How you found us",
    description:
      "Knowing where you came from helps us shape the service you receive.",
  },
  {
    key: "review",
    eyebrow: "Step 6",
    title: "Review and confirm",
    description:
      "Check your answers, accept the terms and we will activate your account.",
  },
] as const;

export const COUNTRIES: Option[] = [
  { value: "Nigeria", label: "Nigeria" },
  { value: "United Kingdom", label: "United Kingdom" },
  { value: "United States", label: "United States" },
  { value: "Canada", label: "Canada" },
  { value: "Ireland", label: "Ireland" },
  { value: "Australia", label: "Australia" },
  { value: "Germany", label: "Germany" },
  { value: "France", label: "France" },
  { value: "South Africa", label: "South Africa" },
  { value: "Kenya", label: "Kenya" },
  { value: "Ghana", label: "Ghana" },
  { value: "United Arab Emirates", label: "United Arab Emirates" },
  { value: "Other", label: "Other" },
];
