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
  field: {
    missing: 'Bitte füll dieses Feld aus.',
    invalidEmail: 'Schreib bitte eine ganze E-Mail-Adresse, zum Beispiel name@beispiel.de.',
  },
  login: {
    title: 'Anmelden',
    email: 'E-Mail',
    password: 'Passwort',
    code: 'Code',
    codeHint: 'Sechs Zahlen aus deiner App. Handy weg? Dann nimm einen Ersatzcode.',
    submit: 'Anmelden',
    sending: 'Einen Moment …',
    errors: {
      wrong: 'E-Mail, Passwort oder Code ist falsch. Nimm bitte auch einen neuen Code.',
      invalid: 'Prüf bitte deine E-Mail-Adresse.',
      waitOneMinute: 'Zu viele Versuche. Warte bitte eine Minute.',
      waitMinutes: (minutes: number) =>
        `Zu viele Versuche. Warte bitte ${minutes.toLocaleString('de-DE')} Minuten.`,
      wrongAddress: 'Du hast eine falsche Adresse geöffnet. Nimm bitte die Adresse von Wortix.',
      offline: 'Keine Verbindung. Versuch es bitte gleich noch einmal.',
      unknown: 'Das hat nicht geklappt. Versuch es bitte gleich noch einmal.',
    },
  },
  userMenu: {
    logOut: 'Abmelden',
    logOutEverywhere: 'Auf allen Geräten abmelden',
    failed: 'Du bist noch angemeldet. Versuch es bitte noch einmal.',
  },
  home: {
    title: 'Willkommen bei Wortix',
    intro: 'Hier lernst du Deutsch, jeden Tag ein bisschen.',
    empty: 'Noch gibt es keine Übungen. Bald kannst du hier Wörter lernen.',
  },
  sources: {
    title: 'Quellen',
    intro: 'Artikel und Plural der Nomen kommen aus einem Wörterbuch.',
    data: 'Daten',
    authors: 'von Gregor Weichbrodt. Die Daten kommen aus dem deutschen Wiktionary.',
    licence: 'Lizenz',
    changes: 'Wir benutzen nur einen Teil der Daten: einzelne Nomen mit Artikel und Plural.',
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
