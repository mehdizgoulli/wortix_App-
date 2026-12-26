export const de = {
  app: {
    name: 'Wortix',
    description: 'Deutsch lernen, jeden Tag ein bisschen.',
    skipToContent: 'Zum Inhalt',
  },
  theme: {
    label: 'Farben',
    options: { system: 'Automatisch', light: 'Hell', dark: 'Dunkel' },
  },
  home: {
    title: 'Willkommen bei Wortix',
    intro: 'Hier lernst du Deutsch, jeden Tag ein bisschen.',
    empty: 'Noch gibt es keine Übungen. Bald kannst du hier Wörter lernen.',
  },
  notFound: {
    title: 'Diese Seite gibt es nicht',
    text: 'Vielleicht ist die Adresse falsch.',
    action: 'Zur Startseite',
  },
  error: {
    title: 'Das hat nicht geklappt',
    text: 'Versuch es bitte noch einmal.',
    action: 'Noch einmal versuchen',
  },
} as const;
