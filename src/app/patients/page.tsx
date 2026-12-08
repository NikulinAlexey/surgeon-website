import type { Metadata } from "next";
import { CmsTextPage } from "@/components/CmsTextPage";
import { DownloadGrid } from "@/components/DownloadGrid";
import AskQuestion from "@/components/AskQuestion";
import { getCmsPage } from "@/lib/pages";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCmsPage("patients");
  return { title: page?.seoTitle || "Пациентам", description: page?.seoDescription || undefined };
}

export default async function PatientsPage() {
  const user = await getCurrentUser();
  return (
    <CmsTextPage slug="patients">
      <DownloadGrid audience="PATIENT" />
      <AskQuestion audience="PATIENT" isAuthenticated={Boolean(user)} />
    </CmsTextPage>
  );
}
