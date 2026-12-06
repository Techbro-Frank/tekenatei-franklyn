import { Metadata } from "next";
import { siteConfig } from "./constants";

interface PageMetadataProps {
  title?: string;
  description?: string;
  noIndex?: boolean;
}

export function generatePageMetadata({
  title,
  description,
  noIndex = false,
}: PageMetadataProps = {}): Metadata {
  const metaTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.title;
  const metaDescription = description || siteConfig.description;

  return {
    // The root layout's title template appends " | Tekenatei Franklyn"; pass the bare page title.
    title: title ?? siteConfig.title,
    description: metaDescription,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url: siteConfig.url,
      siteName: siteConfig.name,
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
    },
    ...(noIndex && {
      robots: { index: false, follow: false },
    }),
  };
}
