// Text for the app shell: sidebar, phone tabs, top bar, profile menu and the Dashboard greeting.
// tests/i18n.test.ts checks that English and French have the same keys.

const en = {
  /** Sidebar names (computer) and page names in the top bar. */
  nav: {
    home: "Dashboard",
    journey: "My journey",
    documents: "My documents",
    ask: "Ask a question",
    scam: "Scam Checker",
    resources: "Resources",
  },
  /** Bottom tabs on phones: short names. */
  tabs: { home: "Dashboard", journey: "Journey", documents: "Documents", ask: "Ask", explore: "Explore" },
  /** Top-bar names of pages that aren't in the navigation. */
  pages: { profile: "My profile", settings: "Settings", start: "Your situation", app: "Survival Copilot" },
  sidebarLabel: "Main navigation",
  tabsLabel: "App navigation",
  logoLabel: "Survival Copilot, go to the dashboard",
  siteLabel: "Survival Copilot, go to the home page",
  bell: {
    label: "Reminders",
    labelCount: (n: number) => (n === 0 ? "Reminders, none unread" : `Reminders, ${n} unread`),
    markAll: "Mark all as read",
    empty: "You're all caught up.",
    emptyHint: "Deadlines and steps due within a week show here.",
    close: "Close reminders",
    permit: "Your visa or permit ends",
    waiting: "Waiting on another step",
    unread: "Unread",
    reasons: {
      "deadline-passed": (date: string) => `Legal deadline passed on ${date}`,
      "deadline-soon": (date: string, when: string) => `Legal deadline ${date}, ${when}`,
      "permit-ends": (date: string, when: string) => (when ? `Ends on ${date}, ${when}. Start the renewal in time.` : `Ended on ${date}. Ask what to do now.`),
      late: (date: string) => `Recommended by ${date}: overdue`,
      soon: (date: string, when: string) => `Recommended by ${date}, ${when}`,
    },
    when: (days: number) => (days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`),
  },
  menu: {
    open: "Open the profile menu",
    openNamed: (name: string) => `Profile menu for ${name}`,
    notSignedIn: "Not signed in",
    guestHint: "Your journey is saved on this device.",
    profile: "My profile",
    settings: "Settings",
    privacy: "Privacy policy",
    signOut: "Sign out",
    signIn: "Sign in",
  },
  greeting: {
    morning: (name: string) => `Good morning, ${name}`,
    afternoon: (name: string) => `Good afternoon, ${name}`,
    evening: (name: string) => `Good evening, ${name}`,
  },
};

const fr: typeof en = {
  nav: {
    home: "Tableau de bord",
    journey: "Mon parcours",
    documents: "Mes documents",
    ask: "Poser une question",
    scam: "Vérificateur d'arnaque",
    resources: "Ressources",
  },
  tabs: { home: "Accueil", journey: "Parcours", documents: "Documents", ask: "Questions", explore: "Explorer" },
  pages: { profile: "Mon profil", settings: "Paramètres", start: "Votre situation", app: "Survival Copilot" },
  sidebarLabel: "Navigation principale",
  tabsLabel: "Navigation de l'application",
  logoLabel: "Survival Copilot, aller au tableau de bord",
  siteLabel: "Survival Copilot, aller à la page d'accueil",
  bell: {
    label: "Rappels",
    labelCount: (n: number) => (n === 0 ? "Rappels, aucun non lu" : `Rappels, ${n} non lu${n > 1 ? "s" : ""}`),
    markAll: "Tout marquer comme lu",
    empty: "Vous êtes à jour.",
    emptyHint: "Les échéances et les étapes à faire dans la semaine s'affichent ici.",
    close: "Fermer les rappels",
    permit: "Votre visa ou titre se termine",
    waiting: "En attente d'une autre étape",
    unread: "Non lu",
    reasons: {
      "deadline-passed": (date: string) => `Délai légal dépassé le ${date}`,
      "deadline-soon": (date: string, when: string) => `Délai légal le ${date}, ${when}`,
      "permit-ends": (date: string, when: string) => (when ? `Se termine le ${date}, ${when}. Lancez le renouvellement à temps.` : `Terminé le ${date}. Demandez quoi faire maintenant.`),
      late: (date: string) => `Conseillé avant le ${date} : en retard`,
      soon: (date: string, when: string) => `Conseillé avant le ${date}, ${when}`,
    },
    when: (days: number) => (days === 0 ? "aujourd'hui" : days === 1 ? "demain" : `dans ${days} jours`),
  },
  menu: {
    open: "Ouvrir le menu du profil",
    openNamed: (name: string) => `Menu du profil de ${name}`,
    notSignedIn: "Non connecté",
    guestHint: "Votre parcours est enregistré sur cet appareil.",
    profile: "Mon profil",
    settings: "Paramètres",
    privacy: "Politique de confidentialité",
    signOut: "Se déconnecter",
    signIn: "Se connecter",
  },
  greeting: {
    morning: (name: string) => `Bonjour, ${name}`,
    afternoon: (name: string) => `Bonjour, ${name}`,
    evening: (name: string) => `Bonsoir, ${name}`,
  },
};

export const COPY = { en, fr };
