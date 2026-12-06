"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCheck, Send } from "lucide-react";
import { enquiryTopics, profile } from "@/lib/content";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/social-icons";

type Topic = (typeof enquiryTopics)[number];

const isTopic = (v: string | null): v is Topic => !!v && (enquiryTopics as readonly string[]).includes(v);

const fieldClass =
  "mt-1.5 w-full rounded-md border border-border bg-background px-3.5 py-2.5 text-base text-foreground sm:text-[0.95rem] placeholder:text-muted-foreground/70 transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";

/**
 * Enquiry form. There's no backend: submitting opens the visitor's email app with the
 * message pre-filled, or WhatsApp as an alternative. A ?topic= link pre-selects the topic.
 */
export function ContactForm() {
  const params = useSearchParams();
  const paramTopic = params.get("topic");

  const [topic, setTopic] = useState<Topic>(isTopic(paramTopic) ? paramTopic : enquiryTopics[0]);
  const [sent, setSent] = useState(false);

  // Follow the URL if a ?topic= link is clicked while already on this page.
  const [lastParam, setLastParam] = useState(paramTopic);
  if (paramTopic !== lastParam) {
    setLastParam(paramTopic);
    if (isTopic(paramTopic)) setTopic(paramTopic);
  }

  const compose = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const org = String(data.get("organisation") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const subject = `${topic}: ${name}${org ? ` (${org})` : ""}`;
    const body = `${message}\n\n—\n${name}\n${email}${org ? `\n${org}` : ""}`;
    return { subject, body };
  };

  const onEmail = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { subject, body } = compose(e.currentTarget);
    window.location.href = `mailto:${profile.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const onWhatsApp = (e: React.MouseEvent<HTMLButtonElement>) => {
    const form = e.currentTarget.form;
    if (!form || !form.reportValidity()) return;
    const { subject, body } = compose(form);
    window.open(`${profile.contact.whatsapp}?text=${encodeURIComponent(`${subject}\n\n${body}`)}`, "_blank", "noopener");
    setSent(true);
  };

  return (
    <form onSubmit={onEmail} className="space-y-5" aria-describedby="form-note">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-foreground">
          Your name
          <input name="name" required autoComplete="name" className={fieldClass} placeholder="Jane Doe" />
        </label>
        <label className="block text-sm font-medium text-foreground">
          Email
          <input name="email" type="email" required autoComplete="email" className={fieldClass} placeholder="jane@company.com" />
        </label>
      </div>

      <label className="block text-sm font-medium text-foreground">
        Company or organisation <span className="font-normal text-muted-foreground">(optional)</span>
        <input name="organisation" autoComplete="organization" className={fieldClass} />
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-foreground">What&apos;s this about?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {enquiryTopics.map((t) => (
            <label
              key={t}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                topic === t
                  ? "border-accent bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] text-foreground"
                  : "border-border text-muted-foreground hover:border-accent hover:text-foreground"
              )}
            >
              <input type="radio" name="topic" value={t} checked={topic === t} onChange={() => setTopic(t)} className="sr-only" />
              {t}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block text-sm font-medium text-foreground">
        Message
        <textarea
          name="message"
          required
          rows={6}
          className={cn(fieldClass, "resize-y")}
          placeholder="Tell me a little about what you have in mind…"
        />
      </label>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg">
          Send by email <Send />
        </Button>
        <Button type="button" variant="secondary" size="lg" onClick={onWhatsApp}>
          <WhatsAppIcon /> Send on WhatsApp
        </Button>
      </div>

      <p id="form-note" role="status" className="text-sm text-muted-foreground">
        {sent ? (
          <span className="inline-flex items-center gap-2 text-foreground">
            <CheckCheck className="size-4 text-success" /> Your message is ready. Just press send in your email or WhatsApp app.
          </span>
        ) : (
          <>
            This opens your email app with your message ready to send. Prefer to write directly?{" "}
            <a href={`mailto:${profile.contact.email}`} className="text-accent underline-offset-4 hover:underline">
              {profile.contact.email}
            </a>
          </>
        )}
      </p>
    </form>
  );
}
