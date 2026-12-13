"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCheck, Loader2, Send } from "lucide-react";
import { api } from "@/lib/api";
import { enquiryTopics, profile } from "@/lib/content";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/social-icons";

type Topic = (typeof enquiryTopics)[number];

const isTopic = (v: string | null): v is Topic => !!v && (enquiryTopics as readonly string[]).includes(v);

const fieldClass =
  "mt-1.5 w-full rounded-md border border-border bg-background px-3.5 py-2.5 text-base text-foreground sm:text-[0.95rem] placeholder:text-muted-foreground/70 transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";

/**
 * Enquiry form. "Send message" saves it through the API (it lands in The Office inbox).
 * If the API can't be reached, it falls back to the visitor's email app with the message
 * pre-filled. WhatsApp is offered as an alternative. A ?topic= link pre-selects the topic.
 */
export function ContactForm() {
  const params = useSearchParams();
  const paramTopic = params.get("topic");

  const [topic, setTopic] = useState<Topic>(isTopic(paramTopic) ? paramTopic : enquiryTopics[0]);
  const [sent, setSent] = useState<false | "api" | "app">(false);
  const [sending, setSending] = useState(false);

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

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (k: string) => String(data.get(k) ?? "").trim();
    setSending(true);
    try {
      await api("/messages", {
        method: "POST",
        json: {
          name: field("name"),
          email: field("email"),
          ...(field("organisation") && { organisation: field("organisation") }),
          topic,
          body: field("message"),
        },
      });
      form.reset();
      setSent("api");
    } catch {
      // API unreachable: hand the message to the visitor's email app instead.
      const { subject, body } = compose(form);
      window.location.href = `mailto:${profile.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setSent("app");
    } finally {
      setSending(false);
    }
  };

  const onWhatsApp = (e: React.MouseEvent<HTMLButtonElement>) => {
    const form = e.currentTarget.form;
    if (!form || !form.reportValidity()) return;
    const { subject, body } = compose(form);
    window.open(`${profile.contact.whatsapp}?text=${encodeURIComponent(`${subject}\n\n${body}`)}`, "_blank", "noopener");
    setSent("app");
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" aria-describedby="form-note">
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
        <Button type="submit" size="lg" disabled={sending}>
          {sending ? (
            <>
              <Loader2 className="animate-spin" /> Sending…
            </>
          ) : (
            <>
              Send message <Send />
            </>
          )}
        </Button>
        <Button type="button" variant="secondary" size="lg" onClick={onWhatsApp}>
          <WhatsAppIcon /> Send on WhatsApp
        </Button>
      </div>

      <p id="form-note" role="status" className="text-sm text-muted-foreground">
        {sent === "api" ? (
          <span className="inline-flex items-start gap-2 text-foreground">
            <CheckCheck className="mt-0.5 size-4 shrink-0 text-success" /> Thank you, your message has been sent. I&apos;ll get back to you soon.
          </span>
        ) : sent === "app" ? (
          <span className="inline-flex items-start gap-2 text-foreground">
            <CheckCheck className="mt-0.5 size-4 shrink-0 text-success" /> Your message is ready. Just press send in your email or WhatsApp app.
          </span>
        ) : (
          <>
            Your message comes straight to me. Prefer to write directly?{" "}
            <a href={`mailto:${profile.contact.email}`} className="text-accent underline-offset-4 hover:underline">
              {profile.contact.email}
            </a>
          </>
        )}
      </p>
    </form>
  );
}
