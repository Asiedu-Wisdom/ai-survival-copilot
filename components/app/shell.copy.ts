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
  bell: { label: "Reminders", empty: "No reminders right now.", soon: "Reminders about your deadlines will show here." },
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
  bell: { label: "Rappels", empty: "Aucun rappel pour le moment.", soon: "Les rappels de vos échéances s'afficheront ici." },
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
