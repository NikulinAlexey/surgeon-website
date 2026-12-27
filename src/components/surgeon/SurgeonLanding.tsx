import Image from "next/image";
import Link from "next/link";
import { surgeon } from "@/config/surgeon";
import SvgIcon from "../ui/SvgIcon";

interface SurgeonLandingProps {
  phone?: string;
  email?: string;
  address?: string;
  workHours?: string;
}

const steps = [
  {
    title: "Запись",
    text: "Выберите удобный способ связи и уточните, какие документы и результаты обследований взять с собой.",
  },
  {
    title: "Консультация",
    text: "Врач разберёт жалобы и имеющиеся результаты, при необходимости назначит дополнительное обследование.",
  },
  {
    title: "План действий",
    text: "Вы получите информацию о возможных вариантах лечения, подготовке и дальнейшем наблюдении.",
  },
];

function Arrow() {
  return <SvgIcon className="surgeon-link__icon" name="shevron" size="20" aria-hidden />;
}

export default function SurgeonLanding({ phone, email, address, workHours }: SurgeonLandingProps) {
  const phoneHref = phone ? `tel:${phone.replace(/[^+\d]/g, "")}` : undefined;

  return (
    <div className="surgeon-landing">
      <section className="surgeon-hero" aria-labelledby="surgeon-name">
        <div className="surgeon-hero__grid" aria-hidden="true" />
        <div className="surgeon-hero__container">
          <div className="surgeon-hero__content">
            <p className="surgeon-hero__kicker">
              Персональная страница хирурга
              <span>Демо</span>
            </p>
            <h1 className="surgeon-hero__title" id="surgeon-name">
              <span>{surgeon.surname}</span>
              <span>{surgeon.givenNames}</span>
            </h1>
            <p className="surgeon-hero__role">{surgeon.role}</p>
            <p className="surgeon-hero__intro">{surgeon.intro}</p>
            <div className="surgeon-hero__actions">
              <Link className="surgeon-button surgeon-button--primary" href="/contacts">
                <span>Записаться на приём</span>
                <Arrow />
              </Link>
              <Link className="surgeon-button surgeon-button--outline" href={surgeon.institution.href}>
                <span>Медицинское учреждение</span>
              </Link>
            </div>
          </div>

          <div className="surgeon-hero__visual">
            <div className="surgeon-hero__portrait">
              <Image
                src={surgeon.portrait}
                alt={surgeon.portraitAlt}
                fill
                priority
                sizes="(max-width: 991px) 100vw, 44vw"
              />
            </div>
            <div className="surgeon-hero__location">
              <span className="surgeon-hero__location-mark" aria-hidden="true" />
              <div>
                <strong>Архангельск</strong>
                <span>{surgeon.institution.shortName}</span>
              </div>
            </div>
          </div>
        </div>
        <p className="surgeon-hero__note">
          ФИО, фотография и профессиональные сведения будут заменены подтверждёнными данными.
        </p>
      </section>

      <section className="surgeon-about" id="about-surgeon" aria-labelledby="about-surgeon-title">
        <div className="surgeon-section__container surgeon-about__grid">
          <div className="surgeon-section__heading">
            <p className="surgeon-section__label">О специалисте</p>
            <h2 id="about-surgeon-title">Внимательно к диагнозу.<br />Последовательно в лечении.</h2>
          </div>
          <div className="surgeon-about__copy">
            <p>{surgeon.approach}</p>
            <Link className="surgeon-text-link" href="/patients">
              Информация для пациентов
              <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <section className="surgeon-directions" id="directions" aria-labelledby="directions-title">
        <div className="surgeon-section__container">
          <div className="surgeon-section__heading surgeon-section__heading--row">
            <div>
              <p className="surgeon-section__label">Направления работы</p>
              <h2 id="directions-title">Единый маршрут пациента</h2>
            </div>
            <p>Конкретный перечень услуг и порядок их оказания уточняйте у администратора учреждения.</p>
          </div>
          <ol className="surgeon-directions__list">
            {surgeon.directions.map((direction, index) => (
              <li key={direction.title}>
                <span className="surgeon-directions__index">0{index + 1}</span>
                <h3>{direction.title}</h3>
                <p>{direction.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="surgeon-visit" aria-labelledby="visit-title">
        <div className="surgeon-section__container surgeon-visit__grid">
          <div className="surgeon-visit__steps">
            <p className="surgeon-section__label">Порядок обращения</p>
            <h2 id="visit-title">Как попасть на приём</h2>
            <ol>
              {steps.map((step) => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <aside className="surgeon-visit__contacts" aria-label="Контактная информация">
            <p className="surgeon-section__label">Контакты</p>
            <h3>Уточнить условия приёма</h3>
            <dl>
              {phone && (
                <div>
                  <dt>Телефон</dt>
                  <dd><Link href={phoneHref!}>{phone}</Link></dd>
                </div>
              )}
              {email && (
                <div>
                  <dt>Электронная почта</dt>
                  <dd><Link href={`mailto:${email}`}>{email}</Link></dd>
                </div>
              )}
              {address && (
                <div>
                  <dt>Адрес</dt>
                  <dd>{address}</dd>
                </div>
              )}
              {workHours && (
                <div>
                  <dt>Время работы</dt>
                  <dd>{workHours}</dd>
                </div>
              )}
            </dl>
            <Link className="surgeon-button surgeon-button--light" href="/contacts">
              <span>Все контакты</span>
              <Arrow />
            </Link>
          </aside>
        </div>
      </section>

      <section className="surgeon-institution" aria-labelledby="institution-title">
        <div className="surgeon-section__container">
          <Link className="surgeon-institution__link" href={surgeon.institution.href}>
            <span className="surgeon-institution__meta">Медицинское учреждение</span>
            <span className="surgeon-institution__body">
              <span>
                <strong id="institution-title">{surgeon.institution.name}</strong>
                <span>{surgeon.institution.shortName} · {surgeon.institution.description}</span>
              </span>
              <span className="surgeon-institution__action">
                Перейти на страницу центра
                <Arrow />
              </span>
            </span>
          </Link>
          <nav className="surgeon-institution__nav" aria-label="Разделы медицинского учреждения">
            <Link href="/about">О центре</Link>
            <Link href="/about/ambulatornoe-otdelenie">Амбулаторное отделение</Link>
            <Link href="/about/dnevnoy-stacionar">Дневной стационар</Link>
            <Link href="/about/urologicheskoe-otdelenie">Урологическое отделение</Link>
          </nav>
        </div>
      </section>
    </div>
  );
}
