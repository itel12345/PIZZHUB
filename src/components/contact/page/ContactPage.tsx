import ContactForm from "../components/ContactForm";
import FAQSection from "../components/FAQSection";
import styles from "./ContactPage.module.css";

export function ContactPage() {
  return (
    <div className={styles.page}>
      <section className={styles.top} aria-labelledby="contact-heading">
        <div className={styles.intro}>
          <h1 id="contact-heading" className={styles.heading}>Get in Touch With Us.</h1>
          <p className={styles.lead}>
            Questions about delivery, an order or catering? This is where to reach PizzHub.
          </p>
          <div className={styles.infoCard}>
            <span className={styles.infoIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 21s-6.5-5.7-6.5-11A6.5 6.5 0 0 1 12 3.5 6.5 6.5 0 0 1 18.5 10c0 5.3-6.5 11-6.5 11Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                <circle cx="12" cy="10" r="2.25" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </span>
            <div>
              <p className={styles.infoTitle}>Location</p>
              <p className={styles.infoText}>Accra, Ghana</p>
            </div>
          </div>
        </div>
        <ContactForm />
      </section>
      <FAQSection />
    </div>
  );
}
