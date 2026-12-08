"use client";

import { useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Swiper as SwiperType } from "swiper";
import { SWIPER_CONFIGS } from "@/config/swiper-configs";
import Section from "./Section";
import DoctorDetailsModal from "./DoctorDetailsModal";
import EmployeeCard from "./ui/EmployeeCard";

interface PublicDoctor {
  id: string;
  fullName: string;
  position: string;
  specialization: string;
  education: string;
  qualification: string;
  photoAlt: string;
  photoMedia: { id: string } | null;
}

export default function Doctors({ items }: { items: PublicDoctor[] }) {
  const swiperRef = useRef<SwiperType>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(items.length <= 1);
  const [selectedDoctor, setSelectedDoctor] = useState<PublicDoctor | null>(null);
  const updateControls = (swiper: SwiperType) => {
    swiperRef.current = swiper;
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  return (
    <Section
      id="doctor-cards"
      title="Наша команда"
      controls={items.length > 1 ? {
        onPrevClick: () => swiperRef.current?.slidePrev(),
        onNextClick: () => swiperRef.current?.slideNext(),
        prevDisabled: isBeginning,
        nextDisabled: isEnd,
      } : undefined}
    >
      <Swiper
        {...SWIPER_CONFIGS.cards}
        loop={false}
        onSwiper={updateControls}
        onSlideChange={updateControls}
        className="slider slider--wide-before-xl"
        role="list"
        aria-label="Врачи и специалисты центра"
      >
        {items.map((doctor) => (
          <SwiperSlide className="slider__item" key={doctor.id} role="listitem">
            <EmployeeCard
              title={doctor.fullName}
              position={doctor.position}
              specialization={doctor.specialization}
              onShowDetails={() => setSelectedDoctor(doctor)}
              img={doctor.photoMedia ? `/api/media/${doctor.photoMedia.id}` : undefined}
              imageAlt={doctor.photoAlt}
            />
          </SwiperSlide>
        ))}
      </Swiper>
      <DoctorDetailsModal doctor={selectedDoctor} onClose={() => setSelectedDoctor(null)} />
    </Section>
  );
}
