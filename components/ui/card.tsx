import * as React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Lift, gold border and shadow on hover. */
  interactive?: boolean;
}

export function Card({ className, interactive = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "relative rounded-xl border border-border bg-card text-card-foreground",
        interactive &&
          "touch-focus transition-[transform,border-color,box-shadow] duration-500 ease-[var(--ease-executive)] hover:-translate-y-1 hover:border-[color-mix(in_oklab,var(--accent)_55%,var(--border))] hover:shadow-elevated",
        className
      )}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 sm:p-6", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("font-display text-lg font-semibold leading-snug sm:text-xl", className)} {...props} />;
}

export function CardText({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]", className)} {...props} />;
}
