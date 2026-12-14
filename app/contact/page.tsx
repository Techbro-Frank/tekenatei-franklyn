import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { generatePageMetadata } from "@/lib/metadata";
import { profile } from "@/lib/content";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { StatusDot } from "@/components/ui/badge";
import { socialIcons, WhatsAppIcon } from "@/components/ui/social-icons";
import { ContactForm } from "@/components/contact/contact-form";
import { WorkWithMe } from "@/components/home/work-with-me";

export const metadata: Metadata = generatePageMetadata({
  title: "Contact",
  description:
    "Contact Tekenatei Franklyn for business opportunities, collaborations, consulting, one-time projects or speaking. Email, WhatsApp, phone and socials.",
});

const methodClass =
  "touch-focus group flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-[border-color,transform] active:scale-[0.99] hover:border-[color-mix(in_oklab,var(--accent)_55%,var(--border))]";

export default function ContactPage() {
  const { contact } = profile;
  const methods = [
    { label: "Email", value: contact.email, href: `mailto:${contact.email}`, Icon: Mail },
    { label: "WhatsApp", value: "Chat with me", href: contact.whatsapp, Icon: WhatsAppIcon },
    { label: "Phone", value: contact.phone, href: contact.phoneHref, Icon: Phone },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Let's talk."
        lead="Business opportunities, collaborations, consulting, a one-time project, or simply advice. I read every message personally."
      />

      <section aria-label="Contact details and form" className="pb-16 lg:pb-24">
        <div className="container-site grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
          {/* Direct contact */}
          <Reveal className="min-w-0 space-y-6">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-muted-foreground">
              <StatusDot /> {profile.availability.note}
            </p>

            <ul className="space-y-3">
              {methods.map(({ label, value, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={methodClass}
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-accent">
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</span>
                      <span className="block truncate text-[0.98rem] font-medium text-foreground">{value}</span>
                    </span>
                    <ArrowUpRight className="size-4 text-muted-foreground transition-colors group-hover:text-accent" />
                  </a>
                </li>
              ))}
            </ul>

            <div className="rounded-xl border border-border bg-card p-5">
              <p className="flex items-start gap-3 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-accent" />
                <span>
                  <span className="font-medium text-foreground">Based in {profile.location.base}</span>
                  <br />
                  Working across Nigeria, the UAE and China. Happy to meet in person in Lagos or connect remotely anywhere.
                </span>
              </p>
              <div className="mt-5 flex gap-2 border-t border-border pt-5">
                {profile.socials.map((s) => {
                  const Icon = socialIcons[s.label];
                  return (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${s.label}: ${s.handle}`}
                      className="inline-flex size-11 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-accent hover:text-accent"
                    >
                      <Icon className="size-4" />
                    </a>
                  );
                })}
              </div>
            </div>
          </Reveal>

          {/* Form */}
          <Reveal delay={0.08} className="min-w-0 rounded-2xl border border-border bg-card p-6 shadow-elevated sm:p-8">
            <h2 className="text-2xl font-semibold">Send a message</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">A few details and I&apos;ll get back to you.</p>
            <div className="mt-6">
              <Suspense fallback={<div className="h-[520px]" aria-hidden />}>
                <ContactForm />
              </Suspense>
            </div>
          </Reveal>
        </div>
      </section>

      <WorkWithMe />
    </>
  );
}
