import { AnnouncementBar } from "@/components/public/sections/announcement-bar";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { getActiveAnnouncements, getPublicPlans } from "@/lib/services/public-content";
import { formatCurrency, formatDuration, formatPercent } from "@/lib/utils";

// Every public page reads live content from the database.
export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [announcements, plans] = await Promise.all([
    getActiveAnnouncements(),
    getPublicPlans(),
  ]);

  const navPlans = plans.map((plan) => ({
    slug: plan.slug,
    name: plan.name,
    rate: formatPercent(plan.return_rate, 2),
    duration: formatDuration(plan.duration_days),
  }));

  const published = announcements[0];
  const lowestMinimum = plans.length
    ? Math.min(...plans.map((plan) => Number(plan.min_amount)))
    : null;

  const announcement = published
    ? {
        title: published.title,
        body: published.body,
        link: published.link,
      }
    : lowestMinimum
      ? {
          title: `Joining is by referral invitation only. Invited clients can start with as little as ${formatCurrency(lowestMinimum, "USD", { decimals: 0 })}.`,
          link: "/join",
        }
      : null;

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar announcement={announcement} />
      <SiteHeader plans={navPlans} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
