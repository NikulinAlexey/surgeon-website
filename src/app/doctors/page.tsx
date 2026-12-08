import type { Metadata } from "next";
import { OrganizationPage } from "@/components/OrganizationPage";
import { getPublicOrganization } from "@/lib/organization";
import Doctors from "@/components/Doctors";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Врачи и специалисты" };

export default async function DoctorsPage() {
  const organization = await getPublicOrganization();
  return (
    <OrganizationPage title="Врачи и специалисты" subtitle="Образование и квалификация медицинских работников">
      {organization.doctors.length === 0 ? <div className="legal-notice"><p>Администратор ещё не опубликовал сведения о медицинских работниках.</p></div> : <Doctors items={organization.doctors} />}
    </OrganizationPage>
  );
}
