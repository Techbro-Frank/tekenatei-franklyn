/** Allowed icon and colour keys. The website maps each key to a real icon and colour. */
export const SPACE_ICONS = [
  'folder', 'building', 'landmark', 'shield', 'brain', 'briefcase', 'server', 'code',
  'book', 'graduation', 'globe', 'rocket', 'users', 'flag', 'heart', 'star',
] as const;

export const SPACE_COLORS = ['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan', 'orange', 'slate'] as const;

/** Suggested spaces, offered once when there are none yet. */
export const STARTER_SPACES: { name: string; description: string; icon: string; color: string; folders: string[] }[] = [
  {
    name: 'Franklyn Group',
    description: 'Founder & Group CEO: the companies, strategy and people of Franklyn Group.',
    icon: 'building',
    color: 'amber',
    folders: ['Companies', 'Strategy', 'Meetings'],
  },
  {
    name: 'Governor of Bayelsa State',
    description: 'The long-term vision: policy, people and groundwork for leading Bayelsa State.',
    icon: 'landmark',
    color: 'emerald',
    folders: ['Vision & policy', 'Stakeholders', 'Research'],
  },
  {
    name: 'Military Technology & Cybersecurity',
    description: 'Defence technology, security research and cyber skills.',
    icon: 'shield',
    color: 'slate',
    folders: ['Cybersecurity', 'Defence technology', 'Research'],
  },
  {
    name: 'AI Engineering',
    description: 'AI full stack engineering: courses, projects and research.',
    icon: 'brain',
    color: 'violet',
    folders: ['Courses', 'Projects', 'Research'],
  },
  {
    name: 'Business Development',
    description: 'Leads, proposals and partnerships.',
    icon: 'briefcase',
    color: 'orange',
    folders: ['Leads', 'Proposals', 'Partnerships'],
  },
  {
    name: 'IT Solutions',
    description: 'Clients, projects and the services on offer.',
    icon: 'server',
    color: 'cyan',
    folders: ['Clients', 'Projects', 'Services'],
  },
];
