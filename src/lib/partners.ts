import type { Partnership } from "@/lib/types";

/**
 * The organisations shown in the "In partnership with" strip on the home page.
 *
 * The section is part of the page, not a page setting: it is always there.
 * Administrators who publish their own list in the database replace these
 * automatically, so the home page is never left with an empty band.
 */
export const DEFAULT_PARTNERSHIPS: Partnership[] = [
  {
    id: "swift",
    name: "SWIFT",
    logo_url: "/partners/swift.svg",
    website_url: "https://www.swift.com",
    description: "Global payments messaging",
    is_active: true,
    display_order: 1,
  },
  {
    id: "visa",
    name: "Visa",
    logo_url: "/partners/visa.svg",
    website_url: "https://www.visa.com",
    description: "Card payment network",
    is_active: true,
    display_order: 2,
  },
  {
    id: "mastercard",
    name: "Mastercard",
    logo_url: "/partners/mastercard.svg",
    website_url: "https://www.mastercard.com",
    description: "Card payment network",
    is_active: true,
    display_order: 3,
  },
  {
    id: "coinbase",
    name: "Coinbase",
    logo_url: "/partners/coinbase.svg",
    website_url: "https://www.coinbase.com",
    description: "Digital asset custody",
    is_active: true,
    display_order: 4,
  },
  {
    id: "binance",
    name: "Binance",
    logo_url: "/partners/binance.svg",
    website_url: "https://www.binance.com",
    description: "Digital asset exchange",
    is_active: true,
    display_order: 5,
  },
];
