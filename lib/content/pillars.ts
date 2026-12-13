/** The four areas of expertise shown under "What I do". Icons are mapped by id in the component. */
export const pillars = [
  {
    id: "product",
    title: "Product Leadership",
    description:
      "I take products from idea to adoption, leading discovery, strategy, roadmaps and delivery alongside design and engineering.",
    points: ["Product strategy & roadmaps", "Discovery & user research", "PRDs, sprints, QA & UAT"],
  },
  {
    id: "technology",
    title: "Technology & Engineering",
    description:
      "A full stack software engineer by training, I build websites and web applications and run the IT behind growing organisations.",
    points: ["Websites & web applications", "IT infrastructure & Microsoft 365", "Systems, domains & hosting"],
  },
  {
    id: "business",
    title: "Business Development & Strategy",
    description:
      "Market research, feasibility and market-entry strategy that turn opportunities into confident decisions at board level.",
    points: ["Market & feasibility studies", "Investment presentations", "Partnerships & OEM relations"],
  },
  {
    id: "operations",
    title: "Operations & Procurement",
    description:
      "End-to-end EPC procurement: sourcing global manufacturers, evaluating offers, inspection, shipping and delivery.",
    points: ["Strategic sourcing & RFQs", "SGS inspection & quality", "Shipping & export documentation"],
  },
] as const;

export type PillarId = (typeof pillars)[number]["id"];
