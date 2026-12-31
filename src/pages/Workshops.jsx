import React, { useRef, useState } from "react";
import { ArrowDown, Award, Wrench } from "lucide-react";
import Footer from "../components/footer";
import "./Workshops.css";

// Set to true (and update the workshop date below) to reopen registration.
const REGISTRATION_OPEN = false;

const GOOGLE_FORM_RESPONSE_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSfIMpxAAjTyZmbVHIM68d7YXZGAmFkuYM11yE6fjN0PNfoELg/formResponse";
const FORM_FIELDS = {
  name: "entry.1308098347",
  roll: "entry.1774795514",
  department: "entry.392019559",
  phone: "entry.293710110",
  workshop: "entry.975157496",
};

const departments = [
  "B.Sc B.Ed", "B.Arch", "CSE", "ECE", "EEE", "ICE",
  "PROD", "MECH", "MME", "CHEM", "CIVIL", "Other",
];

const workshops = [
  {
    name: "Drone",
    description: "Learn how drones work and get hands-on with flying them.",
  },
  {
    name: "Welding",
    description: "Learn the basics of joining metal parts safely.",
  },
  {
    name: "CNC Laser Cutting",
    formValue: "CNC laser cutting",
    description: "Go from a 2D design to a laser-cut part in sheet material.",
  },
  {
    name: "CNC Lathe",
    description: "Turn raw stock into precise round parts on a computer-controlled lathe.",
  },
  {
    name: "3D Printing",
    description: "Prepare a model, slice it and print it on our 3D printers.",
  },
];

const Workshops = () => {
  const pendingSubmission = useRef(false);
  const [form, setForm] = useState({ name: "", roll: "", department: "", phone: "", workshops: [] });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const updateField = (event) => {
    const { name, value, checked } = event.target;
    if (name === "workshops") {
      setForm((current) => ({
        ...current,
        workshops: checked
          ? [...current.workshops, value]
          : current.workshops.filter((item) => item !== value),
      }));
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    setError("");
    if (!form.name.trim() || !form.roll.trim() || !form.department || !form.phone.trim() || form.workshops.length === 0) {
      event.preventDefault();
      setError("Please fill in every field and select at least one workshop.");
      return;
    }
    if (!/^\d{9}$/.test(form.roll.trim()) || !/^\d{10}$/.test(form.phone.trim())) {
      event.preventDefault();
      setError("Please enter a valid phone/roll number.");
      return;
    }
    pendingSubmission.current = true;
    setSubmitting(true);
  };

  const handleSubmissionFrameLoad = () => {
    if (!pendingSubmission.current) return;
    pendingSubmission.current = false;
    setSubmitted(true);
    setSubmitting(false);
    setForm({ name: "", roll: "", department: "", phone: "", workshops: [] });
  };

  const scrollToRegistration = (event) => {
    event.preventDefault();
    document.getElementById("workshop-registration")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="workshops-page">
      <main className="workshops-content">
        <div className="workshops-ambient-glow workshops-ambient-glow-top" />
        <div className="workshops-ambient-glow workshops-ambient-glow-bottom" />
        <div className="workshops-ring workshops-ring-top" aria-hidden="true" />
        <div className="workshops-ring workshops-ring-top-small" aria-hidden="true" />
        <div className="workshops-ring workshops-ring-bottom" aria-hidden="true" />
        <div className="workshops-ring workshops-ring-bottom-dotted" aria-hidden="true" />

        <header className="workshops-hero">
          <Wrench aria-hidden="true" className="workshops-hero-icon" />
          <h1>WORKSHOPS</h1>
          <p>SCIEnT Workshop 2026</p>
          <p className="workshops-date">{REGISTRATION_OPEN ? "Upcoming workshop: 16 December 2026" : "Held on 16 December 2026"}</p>
          <span>
            Hands-on sessions to explore drones, welding, CNC machines and 3D printing, with guidance
            and help from SCIEnT.
          </span>
          {REGISTRATION_OPEN && (
            <>
              <div className="workshops-perks">
                <Award aria-hidden="true" size={18} />
                Certificates and goodies will be provided
              </div>
              <a
                className="workshops-register-button"
                href="#workshop-registration"
                onClick={scrollToRegistration}
              >
                Register now <ArrowDown aria-hidden="true" size={16} />
              </a>
            </>
          )}
        </header>

        <section className="workshops-grid" aria-label="Workshops">
          {workshops.map(({ name, description }) => (
            <article className="workshops-card" key={name}>
              <div className="workshops-card-body">
                <span className="workshops-card-label">Workshop</span>
                <h2>{name}</h2>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </section>

        <section id="workshop-registration" className={`workshops-form${REGISTRATION_OPEN ? "" : " workshops-form-closed"}`} aria-label="Workshop registration">
          <h2>{REGISTRATION_OPEN ? "Register for a workshop" : "Registration closed"}</h2>
          {!REGISTRATION_OPEN ? (
            <p className="workshops-closed">
              This workshop is over and registrations are closed. Thanks to everyone who took part!
            </p>
          ) : submitted ? (
            <div className="workshops-success" role="status">
              <strong>Registration submitted</strong>
              <p>Thanks for signing up! We're excited to see you at the workshop.</p>
              <button type="button" onClick={() => setSubmitted(false)}>Submit another response</button>
            </div>
          ) : (
            <form
              className="workshops-form-fields"
              action={GOOGLE_FORM_RESPONSE_URL}
              method="POST"
              target="scient-workshop-form-target"
              onSubmit={handleSubmit}
            >
              <input type="hidden" name={FORM_FIELDS.name} value={form.name.trim()} />
              <input type="hidden" name={FORM_FIELDS.roll} value={form.roll.trim().replace(/\s+/g, "").toUpperCase()} />
              <input type="hidden" name={FORM_FIELDS.department} value={form.department} />
              <input type="hidden" name={FORM_FIELDS.phone} value={form.phone.trim()} />
              {form.workshops.map((workshop) => (
                <input key={workshop} type="hidden" name={FORM_FIELDS.workshop} value={workshop} />
              ))}

              <label>
                Full Name
                <input name="name" value={form.name} onChange={updateField} placeholder="Enter your full name" required />
              </label>
              <label>
                Roll Number
                <input name="roll" value={form.roll} onChange={updateField} placeholder="Enter your 9-digit roll number" inputMode="numeric" maxLength={9} required />
              </label>
              <label>
                Department
                <select name="department" value={form.department} onChange={updateField} required>
                  <option value="">Select department</option>
                  {departments.map((department) => <option key={department} value={department}>{department}</option>)}
                </select>
              </label>
              <label>
                Phone Number <span className="workshops-field-note">(preferably WhatsApp)</span>
                <input name="phone" type="tel" value={form.phone} onChange={updateField} placeholder="Enter your 10-digit phone number" inputMode="numeric" maxLength={10} required />
              </label>
              <fieldset>
                <legend>Which workshops do you want to attend? <span>Choose multiple</span></legend>
                <div className="workshops-options">
                  {workshops.map(({ name, formValue = name }) => (
                    <label className="workshops-option" key={name}>
                      <input type="checkbox" name="workshops" value={formValue} checked={form.workshops.includes(formValue)} onChange={updateField} />
                      <span>{name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {error && <p className="workshops-form-error" role="alert">{error}</p>}
              <button className="workshops-submit" type="submit" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit registration"}
              </button>
            </form>
          )}
          {REGISTRATION_OPEN && (
            <iframe
              name="scient-workshop-form-target"
              title="Workshop registration submission target"
              className="workshops-submit-target"
              onLoad={handleSubmissionFrameLoad}
            />
          )}
        </section>

        <div className="workshops-contacts">
          <p>For more information, contact:</p>
          <div className="workshops-contact-list">
            <div className="workshops-contact">
              <span className="workshops-contact-role">Technical</span>
              <strong>Pranesh S K</strong>
              <span>93457 18019</span>
            </div>
            <div className="workshops-contact">
              <span className="workshops-contact-role">Facility</span>
              <strong>Advaith S</strong>
              <span>93456 82446</span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Workshops;
