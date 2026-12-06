"use client";

import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { primaryCta } from "@/lib/constants";
import { profile } from "@/lib/content/profile";
import { ButtonLink } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/badge";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { Reveal } from "@/components/ui/reveal";

/** "Open to opportunities" band above the footer; hidden where it would be redundant or out of place. */
const HIDDEN_ON = ["/contact", "/login"];

export function FooterCta() {
  const pathname = usePathname();
  if (HIDDEN_ON.includes(pathname)) return null;
  const { contact } = profile;
  return (
    <div className="border-b border-border">
      <Reveal className="container-site section-y flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="mb-4 inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            <StatusDot /> Open to opportunities
          </p>
          <h2 className="text-3xl font-semibold leading-tight sm:text-4xl">Let&apos;s build something that matters.</h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{profile.availability.note}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={primaryCta.href} size="lg">
            {primaryCta.label} <ArrowRight />
          </ButtonLink>
          <ButtonLink href={contact.whatsapp} variant="secondary" size="lg">
            <WhatsAppIcon /> WhatsApp
          </ButtonLink>
        </div>
      </Reveal>
    </div>
  );
}
