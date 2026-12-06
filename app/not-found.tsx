import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-site flex min-h-[70vh] flex-col items-center justify-center pt-24 text-center">
      <p className="eyebrow mb-4">Error 404</p>
      <h1 className="text-4xl font-semibold sm:text-5xl">This page doesn&apos;t exist.</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        The page you&apos;re looking for may have moved, or the link may be out of date.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">
          Back to home <ArrowRight />
        </ButtonLink>
        <ButtonLink href="/contact" variant="secondary">
          Contact me
        </ButtonLink>
      </div>
    </div>
  );
}
