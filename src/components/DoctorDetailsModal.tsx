import Modal from "./ui/Modal";

interface DoctorDetails {
  fullName: string;
  position: string;
  specialization: string;
  education: string;
  qualification: string;
}

export default function DoctorDetailsModal({ doctor, onClose }: { doctor: DoctorDetails | null; onClose: () => void }) {
  return (
    <Modal
      id="doctor-details"
      title={doctor?.fullName}
      description={doctor ? `Образование и квалификация: ${doctor.fullName}` : undefined}
      isOpen={Boolean(doctor)}
      onModalClose={onClose}
    >
      {doctor && (
        <div className="doctor-profile">
          <p className="doctor-profile__position">{doctor.position}</p>
          <p className="doctor-profile__specialization">{doctor.specialization}</p>
          <section className="doctor-profile__section">
            <h3>Образование</h3>
            <p>{doctor.education}</p>
          </section>
          <section className="doctor-profile__section">
            <h3>Квалификация и профессиональное развитие</h3>
            <p>{doctor.qualification}</p>
          </section>
        </div>
      )}
    </Modal>
  );
}
