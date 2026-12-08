import Image from "next/image";

interface EmployeeCardProps {
  img?: string;
  imageAlt?: string;
  title: string;
  position: string;
  specialization: string;
  onShowDetails: () => void;
}

export default function EmployeeCard({
  title,
  img,
  imageAlt,
  position,
  specialization,
  onShowDetails,
}: EmployeeCardProps) {
  return (
    <article className="content-card content-card--employee">
      {img ? (
        <div className="content-card__header">
          <Image
            className="content-card__img"
            src={img}
            alt={imageAlt || title}
            width={800}
            height={600}
            quality={85}
            sizes="(max-width: 479px) 75vw, (max-width: 767px) 60vw, (max-width: 991px) 45vw, 320px"
          />
        </div>
      ) : (
        <div className="content-card__placeholder" aria-hidden="true"><span>Специалист центра</span></div>
      )}
      <div className="content-card__text">
        <p className="content-card__date">{position}</p>
        <h3 className="content-card__title">{title}</h3>
        <p className="content-card__description">{specialization}</p>
        <button type="button" className="content-card__more content-card__details-button" onClick={onShowDetails}>
          Образование и квалификация <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  );
}
