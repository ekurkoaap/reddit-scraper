const BLOCKS = [
  {
    id: 1,
    name: 'Signs they like you',
    description: 'Signs of attraction, signals of interest, body language, behavior of someone in love',
  },
  {
    id: 2,
    name: 'Making the first move',
    description: 'How to approach, start a conversation, ask someone out, overcome fear of rejection',
  },
  {
    id: 3,
    name: 'First dates',
    description: 'Where to go, what to talk about, how to behave, common first date mistakes',
  },
  {
    id: 4,
    name: 'Building a relationship',
    description: 'Relationship development, transitioning from dating to a couple, trust, communication, compatibility',
  },
  {
    id: 5,
    name: 'Conflicts and arguments',
    description: 'Resolving conflicts, jealousy, misunderstandings, healthy communication in a couple',
  },
  {
    id: 6,
    name: 'Breakups and divorce',
    description: 'Coping with a breakup, when to leave, signs a relationship is over, recovery',
  },
  {
    id: 7,
    name: 'Red flags (protecting yourself)',
    description: 'Toxic relationships, manipulation, abuse, narcissism, gaslighting',
  },
  {
    id: 8,
    name: 'Sex and intimacy',
    description: 'Physical intimacy, sexual compatibility, issues in intimate life',
  },
  {
    id: 9,
    name: 'Self-love and personal growth',
    description: 'Self-esteem, loneliness, self-improvement, preparing for a relationship',
  },
  {
    id: 10,
    name: 'Online dating and apps',
    description: 'Tinder, Bumble, profile tips, messaging, transitioning from online to offline',
  },
];

const SUBREDDITS = [
  'relationship_advice',
  'dating_advice',
  'relationships',
  'dating',
  'BreakUps',
  'ExNoContact',
  'OnlineDating',
  'Tinder',
  'AskMen',
  'AskWomen',
  'love',
  'Marriage',
  'Divorce',
];

const DEFAULTS = {
  sort: 'top',
  limit: 25,
  timeframe: 'week',
  model: 'gpt-4o-mini',
  maxTokens: 300,
};

module.exports = { BLOCKS, SUBREDDITS, DEFAULTS };
