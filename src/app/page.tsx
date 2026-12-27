import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { Header } from "@/components/header/Header";
import SurgeonLanding from "@/components/surgeon/SurgeonLanding";
import { surgeon } from "@/config/surgeon";
import { getSiteSettings } from "@/lib/pages";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${surgeon.fullName} — ${surgeon.role}`,
  description: surgeon.intro,
};

export default async function Home() {
  const settings = await getSiteSettings();
  const footerProps = {
    phone: settings.phone || undefined,
    email: settings.email || undefined,
    address: settings.address || undefined,
    workHours: settings.workHours || undefined,
  };

  return (
    <>
      <Header phone={settings.phone || undefined} />
      <main className="layout__main" id="main-content">
        <SurgeonLanding {...footerProps} />
      </main>
      <Footer {...footerProps} />
    </>
  );
}
