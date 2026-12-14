import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { navLinks } from "@/lib/constants";
import { profile } from "@/lib/content/profile";
import { Logo } from "@/components/layout/logo";
import { socialIcons, WhatsAppIcon } from "@/components/ui/social-icons";
import { FooterCta } from "@/components/layout/footer-cta";

const linkClass = "inline-block py-1 text-sm text-muted-foreground transition-colors hover:text-accent active:text-accent";

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 font-sans text-xs font-semibold uppercase tracking-[0.18em] text-foreground">{children}</h2>;
}

export function Footer() {
  const year = new Date().getFullYear();
  const { contact } = profile;

  return (
    <footer className="border-t border-border bg-[color-mix(in_oklab,var(--muted)_45%,var(--background))]">
      <FooterCta />

      {/* Columns */}
      <div className="container-site grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr] lg:gap-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{profile.tagline}</p>
          <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0 text-accent" />
            Based in {profile.location.base} · working across Nigeria, the UAE and China
          </p>
        </div>

        <nav aria-label="Footer">
          <ColumnTitle>Explore</ColumnTitle>
          <ul className="space-y-1">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <ColumnTitle>Connect</ColumnTitle>
          <ul className="space-y-1">
            {profile.socials.map((s) => {
              const Icon = socialIcons[s.label];
              return (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${linkClass} group inline-flex items-center gap-2`}
                  >
                    <Icon className="size-4" />
                    {s.label}
                    <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <ColumnTitle>Contact</ColumnTitle>
          <ul className="space-y-1">
            <li>
              <a href={`mailto:${contact.email}`} className={`${linkClass} inline-flex items-center gap-2 break-all`}>
                <Mail className="size-4 shrink-0" />
                {contact.email}
              </a>
            </li>
            <li>
              <a href={contact.phoneHref} className={`${linkClass} inline-flex items-center gap-2`}>
                <Phone className="size-4 shrink-0" />
                {contact.phone}
              </a>
            </li>
            <li>
              <a
                href={contact.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={`${linkClass} inline-flex items-center gap-2`}
              >
                <WhatsAppIcon className="size-4 shrink-0" />
                Chat on WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Legal bar */}
      <div className="border-t border-border">
        <div className="container-site flex flex-col gap-3 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {profile.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <span>Designed &amp; built by {profile.firstName}</span>
            <Link href="/login" className="transition-colors hover:text-accent">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
