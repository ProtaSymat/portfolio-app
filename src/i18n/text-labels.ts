
export const textSections: Record<string, { label: string; description?: string }> = {
  home: { label: 'Accueil', description: 'Présentation en haut de la page d’accueil.' },
  meta: { label: 'SEO', description: 'Titres et descriptions affichés par Google et lors des partages sur les réseaux.' },
  nav: { label: 'Menu' },
  skills: { label: 'Compétences' },
  clock: { label: 'Horloge (accueil)' },
  contact: { label: 'Formulaire de contact' },
  projects: { label: 'Page « Projets »' },
  categories: { label: 'Catégories de projets' },
  project: { label: 'Page d’un projet' },
  gallery: { label: 'Galerie d’images' },
  footer: { label: 'Pied de page' },
  notFound: { label: 'Page 404' },
  error: { label: 'Page d’erreur' },
}

export const textLabels: Record<string, { label: string; a11y?: boolean; long?: boolean }> = {
  'meta.jobTitle': { label: 'Intitulé du poste' },
  'meta.homeTitle': { label: 'Titre Google — accueil' },
  'meta.homeDescription': { label: 'Description Google — accueil', long: true },
  'meta.projectsTitle': { label: 'Titre Google — projets' },
  'meta.projectsDescription': { label: 'Description Google — projets', long: true },
  'meta.projectNotFound': { label: 'Titre d’onglet — projet introuvable' },
  'meta.notFoundTitle': { label: 'Titre d’onglet — page introuvable' },
  'meta.homeBreadcrumb': { label: 'Fil d’Ariane — accueil' },
  'meta.projectsBreadcrumb': { label: 'Fil d’Ariane — projets' },
  'meta.projectsCollection': { label: 'Description de la liste des projets (données structurées)', long: true },

  'nav.main': { label: 'Nom du menu', a11y: true },
  'nav.home': { label: 'Lien accueil' },
  'nav.work': { label: 'Lien projets' },
  'nav.contact': { label: 'Lien contact' },
  'nav.homeAria': { label: 'Lien du logo', a11y: true },
  'nav.switchTo': { label: 'Drapeau de langue (info-bulle)', a11y: true },

  'footer.label': { label: 'Nom du pied de page', a11y: true },
  'footer.rights': { label: 'Mention de bas de page' },

  'home.intro': { label: 'Nom de la section d’intro', a11y: true },
  'home.logoAlt': { label: 'Description du logo', a11y: true },
  'home.hello': { label: 'Accroche (« Moi c’est… »)' },
  'home.role': { label: 'Métier' },
  'home.based': { label: 'Localisation' },
  'home.pitch': { label: 'Texte de présentation', long: true },
  'home.myProjects.0': { label: 'Titre carrousel — ligne 1' },
  'home.myProjects.1': { label: 'Titre carrousel — ligne 2' },

  'clock.late': { label: 'Bulle quand il est tard' },
  'clock.free': { label: 'Bulle en journée' },

  'skills.title': { label: 'Titre de la section', a11y: true },
  'skills.learning': { label: 'Légende de l’astérisque' },
  'skills.head': { label: 'Description de la tête 3D', a11y: true },

  'contact.sent': { label: 'Bouton après envoi' },
  'contact.sentText': { label: 'Message de confirmation' },
  'contact.failed': { label: 'Message d’erreur d’envoi', long: true },
  'contact.throttled': { label: 'Message « trop de messages »', long: true },

  'projects.title': { label: 'Titre de la page' },
  'projects.subtitle': { label: 'Sous-titre' },
  'projects.year': { label: 'Libellé du filtre année' },
  'projects.yearAll': { label: 'Filtre année : valeur « toutes »' },
  'projects.none': { label: 'Message « aucun projet »' },
  'projects.discover': { label: 'Bandeau au survol d’une carte' },

  'project.untranslated': { label: 'Avertissement « pas encore traduit »', long: true },
  'project.live': { label: 'Bouton « site en ligne »' },
}
