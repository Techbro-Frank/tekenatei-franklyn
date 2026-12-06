/**
 * The Journey page: the story behind the person.
 * Journey = where I came from and where I'm going. (About = who I am now and how I work.)
 * Every fact here comes from Tekenatei's own account; edit freely, but keep it true.
 */

export type StoryBlock =
  | string
  | { quote: string }
  /** Short, punchy lines shown stacked, e.g. "I learned how to work." */
  | { lines: string[] };

export interface Chapter {
  id: string;
  years: string;
  title: string;
  blocks: StoryBlock[];
}

export const journeyCopy = {
  hero: {
    eyebrow: "My journey",
    title: "From the creeks of Bayelsa to the boardroom.",
    lead: "This is the story behind the person: the hardship that shaped me, the people who carried me, and the principles that still guide every decision I make.",
  },
  values: {
    eyebrow: "What I believe",
    title: "The values my story gave me",
    lead: "A person's starting point does not determine their destination. Their mindset does. Their habits do. Their principles do.",
    items: [
      {
        title: "Discipline",
        text: "Motivation comes and goes; discipline creates consistency. It kept me studying when others slept and moving when progress felt slow.",
      },
      {
        title: "Integrity",
        text: "I would rather grow slowly with integrity than quickly without it. Everything I hope to build requires trust.",
      },
      {
        title: "Dignity",
        text: "No honest work is beneath anyone. I carried planks and fished the creeks before I ever led a team, and I'm proud of both.",
      },
      {
        title: "Faith",
        text: "My Christian faith gives me perspective, and shapes how I see leadership, service and responsibility.",
      },
      {
        title: "Service",
        text: "Leadership is responsibility, not position: helping others succeed and leaving people and places better than I found them.",
      },
      {
        title: "Resilience",
        text: "Not just surviving adversity, but growing through it: stronger, wiser and more capable because of what I've endured.",
      },
    ],
  },
  gratitude: {
    eyebrow: "The people who carried me",
    title: "Success is rarely achieved alone.",
    people: [
      {
        name: "My mother",
        text: "A restaurant owner since her youth and a civil servant through unpaid months and debt. She taught me to cook, trusted me with her restaurant at thirteen, and kept feeding me through university when she barely had enough for herself.",
      },
      {
        name: "My elder sister, Sis Prosper",
        text: "She rescued my brother and me from Amatu 1, pulled us out of the fishing camp, gave us a home with her husband, bought my JAMB form and insisted I go to university. A pillar, a protector, and the reason this story turned.",
      },
      {
        name: "My auntie",
        text: "My mother's elder sister, who gave my mother a home when she had none, and sat beside us at that table the day I brought home the laptop.",
      },
    ],
    closing: "Their sacrifices are woven into every achievement I have earned.",
  },
  closing: {
    eyebrow: "To whoever is reading this",
    paragraphs: [
      "You may be facing challenges like the ones I faced. You may feel overlooked, disadvantaged or unsure of what comes next.",
    ],
    lines: [
      "Your current circumstances are not your final destination.",
      "Your future can be larger than your past.",
      "Your setbacks can become your lessons.",
      "And your story can become someone else's inspiration.",
    ],
    signoff: "This journey is only just beginning.",
  },
} as const;

export const chapters: Chapter[] = [
  {
    id: "beginning",
    years: "1999 – 2006",
    title: "The beginning",
    blocks: [
      "I was born on the 23rd of July, 1999, in Azuzuama, a community in the Southern Ijaw area of Bayelsa State. I was the last of five children, born into a family that would teach me some of life's hardest lessons far earlier than most.",
      "My parents separated when I was one. While my sisters grew up largely with relatives, my elder brother Tari and I moved between homes and guardians. For a while we lived with my grandfather, my mother's father, and that's where I started primary school.",
      "In 2006, when I was seven, my father came back for us and took Tari and me to live with him and my stepmother in Amatu 1, a community near the Bayelsa–Delta boundary.",
      { quote: "From the beginning, life was far from straightforward." },
    ],
  },
  {
    id: "survival",
    years: "2006 – 2012",
    title: "Learning to survive",
    blocks: [
      "I hoped life with my father would bring stability. It didn't. He was a teacher who also ran a small medicine business, but my brother and I had to grow up far too early.",
      { lines: ["I learned how to work.", "I learned how to hustle.", "I learned how to endure."] },
      "I cooked my first soup at about nine. The oil floated on top, the water sat beneath it, and the fish seemed to live in a different postcode of the pot 😅. Terrible meal. But it was a decision to find solutions instead of surrendering to circumstances.",
      "I carried planks, followed timber workers into the forest, joined fishing trips and sold goods. When life got heavy, football ⚽ gave me a few hours to just be a child.",
      "Around 2010–2011 I wrote my Common Entrance and finished primary school. But there was no secondary school in Amatu 1, and my stepmother refused to let me attend the one in the next community. Her reason? I would \"go and get witchcraft\" there. So I stayed home, out of school, until 2012.",
      { quote: "I don't define those years by pain. I define them by growth." },
    ],
  },
  {
    id: "escape",
    years: "August 2012",
    title: "The great escape",
    blocks: [
      "In August 2012, my elder sister, Sis Prosper, came to visit. She was in the Amnesty Programme in Port Harcourt, earning a stipend of ₦80,000 a month, and she was supposed to stay three or four days.",
      "That very first night, I did something bad and my father flogged me. I was sitting alone in the dark kitchen, crying and thinking about my mother, when Sis Prosper came in and whispered that she had come to take us away.",
      "My reply? \"Daddy will kill you!\" 😳 She just calmly explained the plan.",
      "That night, Tari and I packed everything we owned into sack bags and, at midnight, hid them by the roadside. Then we went back and slept as if nothing had happened. Sis Prosper slept in our room. We almost overslept our own escape 😅. At about 4 a.m. we woke up, and while \"seeing her off\" (our father didn't come along), we grabbed our bags and ran for the waterside.",
      "Plot twist: there was no boat 😩. Then a heavy rain started 🌧️. Time dragged on, the sky began to clear, and we were sure our father would find us. Just after 6 a.m., a boat finally appeared 🛶. We flagged it down and climbed in with our sacks.",
      { quote: "That rain kept my father indoors. I was thirteen, Tari was seventeen, and Sis Prosper was around twenty. Only God saved us that morning 🙏." },
    ],
  },
  {
    id: "restaurant",
    years: "2012 – 2014",
    title: "A thirteen-year-old restaurant manager",
    blocks: [
      "Sis Prosper kept us with her in Port Harcourt for a while, then brought us to Yenagoa, to Onuebum and Otokpoti, where our mother was doing business. Our father disowned us.",
      "My mother had run restaurants on and off since her youth, so after a stint in the sand business she went back to it. She taught me to cook properly, and soon I was managing the restaurant 👨🏾‍🍳. At thirteen. Running a kitchen and serving customers.",
      "Most importantly, I finally went back to school and started secondary education. Things weren't easy, but we were managing, together.",
    ],
  },
  {
    id: "compass",
    years: "2014",
    title: "Finding a compass",
    blocks: [
      "At fifteen I discovered books on self-development 📚. Brian Tracy, John C. Maxwell and many others became silent mentors: leadership, discipline, responsibility, character, excellence.",
      { quote: "I couldn't control where I came from. But I could control who I was becoming." },
      "Three principles took root and still guide me today: discipline, integrity and dignity. My Christian faith deepened too. Faith gave me perspective, books gave me direction, and discipline gave me structure.",
    ],
  },
  {
    id: "hard-years",
    years: "2015 – 2016",
    title: "The hardest years",
    blocks: [
      "Then everything fell apart again. My mother travelled across West Africa and beyond for business, and it ended in loss. In 2016 the Bayelsa State government didn't pay salaries for around nine months, and my mother, a level-7 civil servant, was one of the people waiting.",
      "So Tari and I went back to what we knew: picking ogbono, trapping snails, going into the bush at midnight to find food for our mother.",
      "Eventually we moved to a fishing camp in the Ijaw creeks. We bought nets and hooks (\"daye\" in Ijaw), picked periwinkle from the mangroves, and fished through the night, deep in the mangrove forest with mosquitoes for company 🦟🎣. We cleaned the fish and sold them. All of it just to survive.",
      { quote: "Adaptability is one of the greatest assets a person can possess." },
      "Once again it was Sis Prosper who dragged us out and brought us back to the city. Tari, my sister Diseye and I moved in with her and her husband; they had married in 2016 and just welcomed their first son, Enoch.",
    ],
  },
  {
    id: "cranes",
    years: "2017 – 2019",
    title: "Cranes, WAEC and a turning point",
    blocks: [
      "I enrolled in a skills programme for crane operation and rigging 🏗️, then moved to Port Harcourt for my industrial training as a crane operator and rigger at Opus Marine, from 2017 into 2019.",
      "Meanwhile, WAEC and I had a complicated relationship: I failed it twice 😅. In 2019 I came back with a plan to move to Lagos and work. Sis Prosper said no: I was going to university. She bought my JAMB form herself.",
      "That year I sat WAEC a third time (and passed), then JAMB, then Post-UTME. My real dream was astronomy ✨, but no Nigerian university I could get into offered it, so I chose Geography and Environmental Management, planning to go further later. Then Niger Delta University's admission came through.",
      { quote: "It felt like proof that persistence pays. It felt like hope." },
    ],
  },
  {
    id: "laptop",
    years: "2019",
    title: "A ₦50,000 laptop",
    blocks: [
      "In my first year I was teaching myself technology from YouTube, and I knew I needed a computer. I couldn't afford one.",
      "My mother was a level-7 civil servant, earning about ₦60,000 to ₦70,000. After her loan deductions, roughly ₦56,000 was left. I had her ATM card, so I worked out when the salary would land, withdrew all ₦56,000, went to Computer Village and bought a fairly used laptop for ₦50,000 💻.",
      "Then I called her. She didn't have a house of her own at the time; she was staying with her elder sister, my auntie, so I went there. The three of us sat down. I put the laptop on the table, and while they stared at me, I said: \"This is your ₦56,000 salary for this month.\"",
      { quote: "My mother burst into tears. My auntie was crying. I was crying. We were all crying 😭, because we all knew how bad things were." },
      "My auntie comforted her, and we talked for a long time. That laptop wasn't a device. It was an investment in a dream.",
      "It was painfully slow; I could make tea while it booted ☕😂. But on it I learned HTML, CSS and JavaScript. I upgraded twice before graduating, and my first job handed me a MacBook Pro.",
    ],
  },
  {
    id: "university",
    years: "2019 – 2024",
    title: "A team effort",
    blocks: [
      "University was a collective effort between my mother, my elder sister Sis Prosper, and me, roughly half my own hustle and half their support. My father sent ₦170,000 in my first year, ₦150,000 of it when I gained admission, and then the calls stopped.",
      "I paid my admission and clearance fees from labouring work: bricklaying, plastering, carrying blocks on building sites 🧱. I was probably the only student who could plaster a wall and write JavaScript in the same week. My mother kept me fed, especially in 100 and 200 level, sending foodstuff even when she had little.",
      "By 300 level I was earning properly from freelance writing and tech, enough to feed myself, send money home and give my mother capital to start a business. By 400 level I was supporting the family.",
      "Along the way I served as Secretary General of my faculty's Students' Union, worked in my church's media and technical units, did my SIWES at Opensea Oil and Gas in 2022 (my first look inside the industry I'd later return to), went through the ALX Software Engineering Programme in 2023, and earned certifications in product and project management, IT support, digital marketing and entrepreneurship.",
      { quote: "I graduated as the Best Graduating Student in Geography and Environmental Management, with a CGPA of 4.25 🎓." },
    ],
  },
  {
    id: "integrity",
    years: "University years",
    title: "Choosing integrity",
    blocks: [
      "As my skills grew, so did the offers. Some people wanted websites built to deceive and defraud, \"Yahoo\" scam sites. For someone who had once fished at midnight to eat, the money was serious.",
      "I refused. Not because it was easy, and not because I had alternatives, but because the future I wanted couldn't be built on compromised values. I wanted a name people could trust.",
      { quote: "Skills create opportunities. Character determines what you do with them." },
    ],
  },
  {
    id: "career",
    years: "2023 – Today",
    title: "Building",
    blocks: [
      "Two months after graduating, I started my first job as Product Manager at Hello Sauri 🚀. Then in November 2024 I joined Anli Solutions and helped build its hospitality platform from the ground up; it now runs hotels, restaurants and clubs across Nigeria.",
      "In 2026 my world widened. I joined CAADES Group in Lagos to run IT and business development for an oil & gas group, back in the industry I first met as an intern. Then I built AVAC Horizons' website in Dubai, and they hired me to run procurement and operations for EPC supply across Africa and the Middle East.",
      "Today I hold three leadership roles at once, and I'm deepening my craft in AI engineering and cybersecurity, because I want to be both a builder and a defender.",
      { quote: "The boy who carried planks and fished the creeks now works with manufacturers across Asia, Europe and the Middle East." },
    ],
  },
  {
    id: "next",
    years: "The future",
    title: "The next chapter",
    blocks: [
      "I spend very little time thinking about where I started and much more about where I'm going. I want to build institutions, not just a career: companies that create value for employees, customers and communities, and systems that keep creating opportunities long after I'm gone.",
      "That's why I'm building toward The Franklyn Group, a foundation for young people, and one day, the honour of serving as Governor of Bayelsa State ✨.",
      { quote: "I want to be remembered as someone who built things that mattered. Not just products or businesses, but people." },
    ],
  },
];
