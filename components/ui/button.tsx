import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "group/btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-[var(--ease-executive)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "disabled:pointer-events-none disabled:opacity-50 active:translate-y-px",
    "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-300",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-elevated hover:bg-[color-mix(in_oklab,var(--primary)_88%,var(--foreground))] [&_svg:last-child]:group-hover/btn:translate-x-0.5",
        secondary:
          "border border-border bg-transparent text-foreground hover:border-accent hover:text-accent [&_svg:last-child]:group-hover/btn:translate-x-0.5",
        subtle: "bg-muted text-foreground hover:bg-[color-mix(in_oklab,var(--muted)_80%,var(--foreground))]",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
        link: "text-accent underline-offset-4 hover:underline [&_svg:last-child]:group-hover/btn:translate-x-0.5",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-6 text-[0.95rem]",
        icon: "size-10",
      },
    },
    // Text links never take button padding/height, whatever the size.
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: { variant: "primary", size: "md" },
  }
);

type Variants = VariantProps<typeof buttonVariants>;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, Variants {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = "Button";

export interface ButtonLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">,
    Variants {
  href: string;
}

/** A link styled as a button. External URLs open in a new tab; files (e.g. .pdf) use a plain anchor. */
export function ButtonLink({ href, className, variant, size, children, ...props }: ButtonLinkProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  const external = /^(https?:|mailto:|tel:)/.test(href) || /\.[a-z0-9]{2,4}$/i.test(href);
  if (external) {
    const newTab = href.startsWith("http");
    return (
      <a
        href={href}
        className={classes}
        {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...props}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...props}>
      {children}
    </Link>
  );
}
