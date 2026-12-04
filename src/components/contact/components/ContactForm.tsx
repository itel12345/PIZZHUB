import styles from "./ContactForm.module.css";

/**
 * The visitor-facing contact form is shown but disabled, on purpose.
 *
 * There is no endpoint that receives messages: the previous version showed a
 * "message sent" confirmation and then threw the message away. A form that
 * pretends to send is worse than no form, so this one says plainly that it
 * is not switched on. To enable it, add a POST /api/contact route that emails
 * the store (needs approval and a verified store inbox), then remove
 * `disabled` and add the submit handler.
 */
export default function ContactForm() {
  return (
    <form className={styles.form} aria-describedby="contact-form-note">
      <fieldset className={styles.fieldset} disabled>
        <legend className="hp-visually-hidden">Contact form (not available yet)</legend>
        <div className={styles.field}>
          <label htmlFor="fullName" className={styles.label}>Full name</label>
          <input id="fullName" name="fullName" type="text" className={styles.input} placeholder="Full Name" />
        </div>
        <div className={styles.field}>
          <label htmlFor="email" className={styles.label}>Email address</label>
          <input id="email" name="email" type="email" className={styles.input} placeholder="Email Address" />
        </div>
        <div className={styles.field}>
          <label htmlFor="subject" className={styles.label}>Subject</label>
          <input id="subject" name="subject" type="text" className={styles.input} placeholder="Subject / Topic" />
        </div>
        <div className={styles.field}>
          <label htmlFor="message" className={styles.label}>Message</label>
          <textarea id="message" name="message" className={styles.textarea} placeholder="Message" rows={5} />
        </div>
        <button type="submit" className={styles.submit}>Send Message</button>
      </fieldset>
      <p id="contact-form-note" className={styles.note} role="note">
        Messages can&apos;t be sent from this page yet.
      </p>
    </form>
  );
}
