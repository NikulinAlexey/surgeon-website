import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getCurrentUser, isContentEditor } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Административная панель" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/admin");
  if (!isContentEditor(user)) redirect("/profile");
  const [pendingCount, questionCount] = user.role === "ADMIN"
    ? await Promise.all([
        db.verificationRequest.count({ where: { status: "PENDING" } }),
        db.question.count({ where: { answeredAt: null } }),
      ])
    : [0, 0];

  return (
    <div className="admin">
      <aside className="admin__sidebar">
        <Link href="/admin" className="admin__brand">Урологический центр<span>Управление сайтом</span></Link>
        <AdminNav role={user.role} pendingCount={pendingCount} questionCount={questionCount} />
        <div className="admin__account">
          <span>{user.firstName} {user.lastName}</span>
          <Link href="/profile">Личный кабинет</Link>
          <Link href="/">Вернуться на сайт</Link>
        </div>
      </aside>
      <main className="admin__main" id="main-content">{children}</main>
    </div>
  );
}
