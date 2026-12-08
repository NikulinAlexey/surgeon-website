import Section from "@/components/Section";
import { db } from "@/lib/db";
import type { Audience } from "@/generated/prisma/client";

function formatSize(size: number) {
  if (size < 1024) return `${size} Б`;
  if (size < 1024 * 1024) return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(size / 1024)} КБ`;
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(size / (1024 * 1024))} МБ`;
}

export async function DownloadGrid({ audience }: { audience: Audience }) {
  const downloads = await db.download.findMany({
    where: { audience, isPublished: true },
    include: { media: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return (
    <Section id={`${audience.toLowerCase()}-downloads`} title={audience === "PATIENT" ? "Файлы для скачивания" : "Материалы специалиста"}>
      <p className="downloads__lead">Выберите нужный материал — файл скачается на ваше устройство.</p>
      {downloads.length ? (
        <div className="downloads__grid">
          {downloads.map((download) => {
            const extension = download.media.originalName.split(".").pop()?.toLowerCase() || "file";
            return (
              <a
                key={download.id}
                className={`download-card download-card--${extension}`}
                href={`/api/downloads/${download.id}`}
                download
                aria-label={`Скачать ${download.title}, ${extension.toUpperCase()}`}
              >
                <span className="download-card__badge">{extension}</span>
                <span className="download-card__content">
                  <strong className="download-card__title">{download.title}</strong>
                  {download.description && <span className="download-card__description">{download.description}</span>}
                </span>
                <span className="download-card__footer">
                  <span>{formatSize(download.media.size)}</span>
                  <span className="download-card__action">Скачать <span aria-hidden="true">↓</span></span>
                </span>
              </a>
            );
          })}
        </div>
      ) : <p className="empty-state">Материалы скоро появятся.</p>}
    </Section>
  );
}
