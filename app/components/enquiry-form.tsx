"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const services = [
  "Agricultural training",
  "Poultry enterprise support",
  "Food garden project",
  "Youth or community programme",
  "Enterprise mentorship",
  "Programme implementation / consultancy",
  "Partnership discussion",
];

type FormState = {
  status: "idle" | "loading" | "success" | "error";
  message: string;
};

function getLocalDateInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function EnquiryForm() {
  const requested =
    useSearchParams().get("service")?.trim().slice(0, 160) || "";
  const options =
    requested && !services.includes(requested)
      ? [requested, ...services]
      : services;
  const formRef = useRef<HTMLFormElement>(null);
  const [minimumStartDate] = useState(getLocalDateInputValue);
  const [formState, setFormState] = useState<FormState>({
    status: "idle",
    message: "",
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    setFormState({ status: "loading", message: "Sending your enquiry..." });

    const data = new FormData(form);
    const sourcePage = window.location.pathname.slice(0, 300) || "/contact";

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: data.get("fullName"),
          organisation: data.get("organisation"),
          phone: data.get("phone"),
          email: data.get("email"),
          serviceProgramme: data.get("serviceProgramme"),
          programmeLocation: data.get("programmeLocation"),
          estimatedLearners: data.get("estimatedLearners"),
          preferredStartDate: data.get("preferredStartDate"),
          message: data.get("message"),
          companyWebsite: data.get("contactFaxNumber"),
          sourcePage,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
      };

      if (!response.ok || !result.ok) {
        setFormState({
          status: "error",
          message:
            result.message ||
            "Your enquiry could not be sent. Please check the details and try again.",
        });
        return;
      }

      formRef.current?.reset();
      setFormState({
        status: "success",
        message:
          result.message ||
          "Your enquiry has been sent. Makabongwe will follow up with you.",
      });
    } catch {
      setFormState({
        status: "error",
        message:
          "Your enquiry could not be sent. Please check your connection and try again.",
      });
    }
  }

  const isSending = formState.status === "loading";

  return (
    <form
      ref={formRef}
      className="enquiry-form"
      onSubmit={submit}
      aria-busy={isSending}
    >
      <div className="form-grid">
        <label>
          Full name *
          <input
            name="fullName"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder="Your full name"
          />
        </label>
        <label>
          Organisation
          <input
            name="organisation"
            maxLength={160}
            autoComplete="organization"
            placeholder="Organisation or group"
          />
        </label>
        <label>
          Phone number *
          <input
            name="phone"
            required
            type="tel"
            inputMode="tel"
            minLength={7}
            maxLength={40}
            pattern={"[+\\(\\)0-9 .\\-]{7,40}"}
            title="Enter a valid phone number using numbers and common phone symbols."
            autoComplete="tel"
            placeholder="e.g. 081 234 5678"
          />
        </label>
        <label>
          Email address *
          <input
            name="email"
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.org"
          />
        </label>
        <label>
          Service or programme *
          <select
            key={requested}
            name="serviceProgramme"
            required
            defaultValue={requested}
          >
            <option value="" disabled>
              Select a service
            </option>
            {options.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Programme location
          <input
            name="programmeLocation"
            minLength={2}
            maxLength={160}
            autoComplete="address-level2"
            placeholder="Town, municipality or site"
          />
        </label>
        <label>
          Estimated learners
          <input
            name="estimatedLearners"
            type="number"
            inputMode="numeric"
            min="1"
            max="100000"
            step="1"
            placeholder="e.g. 20"
          />
        </label>
        <label>
          Preferred start date
          <input
            name="preferredStartDate"
            type="date"
            min={minimumStartDate || undefined}
            title="Select today or a future date."
          />
        </label>
      </div>
      <label>
        How can we help? *
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          placeholder="Tell us about the training you need."
        />
      </label>
      <label className="honeypot-field" aria-hidden="true">
        Fax number
        <input
          name="contactFaxNumber"
          tabIndex={-1}
          autoComplete="new-password"
        />
      </label>
      <p className="privacy-form-note">We use your details to respond to your enquiry. See the <Link href="/privacy" target="_blank" rel="noreferrer">privacy notice</Link>.</p>
      <button className="button" type="submit" disabled={isSending}>
        {isSending ? "Sending..." : "Send enquiry"}
      </button>
      {formState.message && (
        <p
          className={`form-note ${
            formState.status === "error" ? "form-note-error" : ""
          }`}
          role={formState.status === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {formState.message}
        </p>
      )}
    </form>
  );
}
