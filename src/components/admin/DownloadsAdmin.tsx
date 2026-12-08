"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { AdminError, AdminLoading, AdminSuccess } from "./AdminStates";
import { ConfirmDialog } from "./ConfirmDialog";

interface DownloadItem {
  id: string;
  title: string;
  description: string;
  audience: "PATIENT" | "SPECIALIST";
  sortOrder: number;
  media: { originalName: string; size: number };
}

export function DownloadsAdmin() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState<"PATIENT" | "SPECIALIST">("PATIENT");
  const [sortOrder, setSortOrder] = useState("0");
  const [filter, setFilter] = useState("");
  const [deleteItem, setDeleteItem] = useState<DownloadItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const query = filter ? `?audience=${filter}` : "";
      const result = await apiRequest<{ downloads: DownloadItem[] }>(`/api/admin/downloads${query}`);
      setDownloads(result.downloads);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить файлы");
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => { void load(); }, [load]);

  const upload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fileRef.current?.files?.[0]) return;
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = new FormData();
      payload.append("title", title);
      payload.append("description", description);
      payload.append("audience", audience);
      payload.append("sortOrder", sortOrder);
      payload.append("file", fileRef.current.files[0]);
      await apiRequest("/api/admin/downloads", { method: "POST", body: payload });
      setTitle("");
      setDescription("");
      setSortOrder("0");
      fileRef.current.value = "";
      setSuccess("Файл добавлен на сайт.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось добавить файл");
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteItem) return;
    setIsSaving(true);
    setError("");
    try {
      await apiRequest(`/api/admin/downloads/${deleteItem.id}`, { method: "DELETE" });
      setDeleteItem(null);
      setSuccess("Файл удалён.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось удалить файл");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-page__header"><div><p className="admin__eyebrow">Пациентам и специалистам</p><h1>Файлы для скачивания</h1><p className="admin__lead">PDF, изображения, документы Office, CSV и TXT до 8 МБ.</p></div></header>
      <AdminError>{error}</AdminError>
      <AdminSuccess>{success}</AdminSuccess>
      <section className="admin-section">
        <h2>Добавить файл</h2>
        <form className="admin-form-grid" onSubmit={upload}>
          <label><span>Название</span><input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={220} required /></label>
          <label><span>Раздел</span><select value={audience} onChange={(event) => setAudience(event.target.value as "PATIENT" | "SPECIALIST")}><option value="PATIENT">Пациентам</option><option value="SPECIALIST">Специалистам</option></select></label>
          <label className="admin-form-grid__wide"><span>Описание</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1200} rows={3} /></label>
          <label><span>Файл</span><input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt" required /></label>
          <label><span>Порядок сортировки</span><input type="number" min={0} max={10000} value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} /></label>
          <div className="admin-form-grid__wide"><button className="admin-button admin-button--primary" type="submit" disabled={isSaving || !title.trim()}>{isSaving ? "Загрузка…" : "Добавить файл"}</button></div>
        </form>
      </section>
      <div className="admin-filters admin-filters--compact"><label><span>Раздел</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">Все файлы</option><option value="PATIENT">Пациентам</option><option value="SPECIALIST">Специалистам</option></select></label></div>
      {isLoading ? <AdminLoading /> : downloads.length === 0 ? <p className="admin__empty">Файлов пока нет.</p> : (
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Название</th><th>Раздел</th><th>Файл</th><th>Порядок</th><th><span className="sr-only">Действия</span></th></tr></thead><tbody>
          {downloads.map((download) => <tr key={download.id}><td data-label="Название"><strong>{download.title}</strong><small>{download.description}</small></td><td data-label="Раздел">{download.audience === "PATIENT" ? "Пациентам" : "Специалистам"}</td><td data-label="Файл"><a className="admin-link" href={`/api/admin/downloads/${download.id}`}>{download.media.originalName}</a><small>{Math.ceil(download.media.size / 1024)} КБ</small></td><td data-label="Порядок">{download.sortOrder}</td><td data-label="Действия"><button className="admin-link--danger" type="button" onClick={() => setDeleteItem(download)}>Удалить</button></td></tr>)}
        </tbody></table></div>
      )}
      <ConfirmDialog isOpen={Boolean(deleteItem)} title="Удалить файл?" description={deleteItem ? `«${deleteItem.title}» будет удалён с сайта без возможности восстановления.` : ""} confirmLabel="Удалить" danger isLoading={isSaving} onClose={() => setDeleteItem(null)} onConfirm={() => void remove()} />
    </div>
  );
}
