import type { Metadata } from "next";
import Articles from "@/components/articles/Articles";
import Footer from "@/components/Footer";
import { Header } from "@/components/header/Header";
import AskQuestion from "@/components/AskQuestion";
import { DownloadGrid } from "@/components/DownloadGrid";
import Banner from "@/components/Banner";
import Breadcrumbs from "@/components/Breadcrumbs";
import FAQ from "@/components/FAQ";
import Section from "@/components/Section";
import { getPublishedContent, safeBody } from "@/lib/content";
import { getCmsPage, getSiteSettings } from "@/lib/pages";
import { toPublicContentCard } from "@/lib/public-content";
import { getCurrentUser, isVerifiedSpecialist } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCmsPage("specialists");
  return { title: page?.seoTitle || "Специалистам", description: page?.seoDescription || undefined };
}

export default async function SpecialistPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/specialists");
  if (!isVerifiedSpecialist(user)) redirect("/profile");

  const [page, articles, settings] = await Promise.all([
    getCmsPage("specialists"),
    getPublishedContent("ARTICLE", 12),
    getSiteSettings(),
  ]);

  return (
    <>
      <Header phone={settings.phone || undefined} />
      <main className="layout__main" id="main-content">
        <Banner title={page?.title || "Специалистам"} subtitle={page?.subtitle || undefined} breadcrumbs={<Breadcrumbs items={[{ label: "Главная", href: "/" }, { label: page?.title || "Специалистам" }]} />} />
        {page?.body && (
          <Section id="specialists-information">
            <div className="cms" dangerouslySetInnerHTML={{ __html: safeBody(page.body) }} />
          </Section>
        )}
        <DownloadGrid audience="SPECIALIST" />
        <Articles items={articles.map(toPublicContentCard)} />
        {page && page.faq.length > 0 && <FAQ id="specialists-faq" faqData={page.faq} />}
        <AskQuestion audience="SPECIALIST" isAuthenticated />
      </main>
      <Footer phone={settings.phone || undefined} email={settings.email || undefined} address={settings.address || undefined} workHours={settings.workHours || undefined} />
    </>
  );
}
