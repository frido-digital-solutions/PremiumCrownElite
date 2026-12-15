import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  LegalPageView,
  isLegalSlug,
  legalMetadata,
} from "@/components/public/legal-page-view";

/**
 * Serves the legal pages that administrators maintain from the admin
 * console (privacy policy, terms, risk disclosure, refund and cookie
 * policies). Unknown slugs return a 404.
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isLegalSlug(slug)) return { title: "Page not found" };
  return legalMetadata(slug);
}

export default async function LegalRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isLegalSlug(slug)) notFound();
  return <LegalPageView slug={slug} />;
}
