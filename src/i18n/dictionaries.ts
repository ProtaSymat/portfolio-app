import type { Locale } from './config'

const en = {
  meta: {
    jobTitle: 'Junior Web Developer',
    homeTitle: 'Mathys Girault — Junior Web Developer in Montpellier',
    homeDescription:
      'Portfolio of Mathys Girault, junior full-stack web developer based in Montpellier, France. React, Next.js, TypeScript, Symfony, Laravel & WordPress projects: modern, fast and functional websites.',
    projectsTitle: 'Projects — Web Development Portfolio',
    projectsDescription:
      'Discover the web projects of Mathys Girault, junior web developer in Montpellier: websites, web apps, WordPress and full-stack projects built with React, Next.js, Symfony, Laravel and more.',
    projectFallback: (title: string, category: string, stack: string, year: string) =>
      `${title}: ${category.toLowerCase()} web project by Mathys Girault${stack ? ` built with ${stack}` : ''}${year ? ` (${year})` : ''}.`,
    projectNotFound: 'Project not found',
    notFoundTitle: 'Page not found',
    homeBreadcrumb: 'Home',
    projectsBreadcrumb: 'Projects',
    projectsCollection: 'Web development projects by Mathys Girault: personal, professional and academic work.',
    schemaPerson: (skills: string, learning: string) =>
      `Mathys Girault is a junior full-stack web developer based in Montpellier, Occitanie, France, who designs and builds websites and web applications from start to finish: user interface, animations and interactions, back end, database and deployment. ${skills ? `Skills and technologies by area: ${skills}. ` : ''}${learning ? `Currently learning: ${learning}. ` : ''}Works in French and English. The portfolio gathers personal, professional and academic work, from showcase websites and WordPress sites to full-stack web applications, with a focus on modern, fast, functional and streamlined design.`,
    schemaHome: (featured: string, skills: string) =>
      `Home page of the portfolio of Mathys Girault, junior full-stack web developer in Montpellier, France. It opens with an animated logo, followed by a short introduction: based in Montpellier, passionate about web development, the internet and IT in general, and focused on modern, functional and streamlined design to bring unique projects to life. ${featured ? `It then presents a selection of featured projects (${featured}), ` : 'It then presents a selection of featured projects, '}the skills and technologies grouped by area${skills ? ` (${skills})` : ''} next to an interactive 3D head, and ends with a contact form to send a message directly.`,
    schemaProjects: (count: number, categories: string, from: number | null, to: number | null, techs: string) =>
      `Complete list of the ${count} web development project${count > 1 ? 's' : ''} published by Mathys Girault, junior full-stack web developer in Montpellier, France${categories ? `: ${categories}` : ''}.${from && to ? (from === to ? ` Projects from ${from}.` : ` Projects from ${from} to ${to}.`) : ''}${techs ? ` Most used technologies: ${techs}.` : ''} The list can be filtered by category and by year. Each card shows the project's cover image, title, category and year, and links to a detailed page with its description, technologies, screenshots and, when available, the source code and the live website.`,
    schemaCategoryCount: (count: number, category: string) => `${count} ${category.toLowerCase()}`,
  },
  nav: { main: 'Main', home: 'home', work: 'work', contact: 'contact', homeAria: 'Mathys Girault — home', switchTo: 'Version française' },
  footer: { label: 'Footer', rights: 'Web developer in Montpellier. All rights reserved.' },
  home: {
    intro: 'Introduction',
    logoAlt: 'Mathys Girault logo',
    hello: 'I’m Mathys,',
    role: 'Junior Web Developer',
    based: 'Based in Montpellier, France',
    pitch:
      'Passionate about web development, internet, and IT in general. Modern, functional, and streamlined design to bring your unique projects to life.',
    myProjects: ['My', 'Projects'],
    seeProject: (title: string) => `See project: ${title}`,
  },
  clock: {
    aria: (time: string) => `Current time in Paris: ${time}`,
    late: 'Shall we catch up later? 🕺😴',
    free: 'Free to chat 😎',
  },
  skills: {
    title: 'Skills and technologies',
    learning: 'currently learning',
    head: '3D head model reacting to the skills (click it!)',
  },
  contact: {
    section: 'Contact',
    name: 'Name',
    namePlaceholder: 'Name :',
    email: 'Email',
    emailPlaceholder: 'Email :',
    message: 'Message',
    messagePlaceholder: 'Message :',
    send: 'SEND',
    sending: 'SENDING…',
    sent: 'SENT ✓',
    sentText: 'I’ll get back to you very soon!',
    errors: {
      nameShort: 'At least 2 characters',
      nameLong: '50 characters max',
      email: 'Invalid email address',
      messageShort: 'At least 10 characters',
      messageLong: '2000 characters max',
    },
    failed: 'Oops, the message could not be sent. Please try again later.',
    throttled: 'Too many messages — please wait a moment before sending another one.',
  },
  projects: {
    title: 'PROJECTS',
    subtitle: 'Personal, professional and academic web development projects.',
    filterCategory: 'Filter by category',
    filterYear: 'Filter by year',
    all: 'All',
    allYears: 'All years',
    year: 'Year:',
    yearAll: 'all',
    none: 'No projects found',
    discover: 'Discover',
    shown: (n: number) => `${n} project${n > 1 ? 's' : ''} shown`,
    preview: (title: string, category: string) => `${title} — ${category} project preview`,
  },
  categories: { personal: 'Personal', professional: 'Professional', academic: 'Academic' },
  project: {
    back: '← Back',
    next: 'Next',
    nextTo: (title: string) => `Next: ${title}`,
    nextProject: 'Next project',
    featured: '★ Featured',
    categoryProject: (category: string) => `${category} project`,
    technologies: 'Technologies',
    about: 'About the project',
    screenshots: (title: string) => `Screenshots of ${title}`,
    screenshot: (title: string, n: number) => `${title} — screenshot ${n}`,
    github: (title: string) => `Source code of ${title} on GitHub (opens in a new tab)`,
    live: 'Live Demo →',
    liveAria: (title: string) => `Live demo of ${title} (opens in a new tab)`,
    untranslated: '',
  },
  gallery: {
    enlarge: (alt: string) => `Enlarge: ${alt}`,
    close: 'Close',
    previous: 'Previous image',
    next: 'Next image',
    show: (n: number) => `Show image ${n}`,
    of: (n: number, total: number) => `image ${n} of ${total}`,
  },
  notFound: {
    title: 'This page doesn’t exist',
    text: 'The page you are looking for may have been moved or deleted.',
    home: 'Home',
    projects: 'See my projects',
  },
  error: { title: 'Oops', text: 'Something went wrong. Please try again.', retry: 'Try again', home: 'Home' },
}

export type Dictionary = typeof en

const fr: Dictionary = {
  meta: {
    jobTitle: 'Développeur Web Junior',
    homeTitle: 'Mathys Girault — Développeur Web Junior à Montpellier',
    homeDescription:
      'Portfolio de Mathys Girault, développeur web full-stack junior basé à Montpellier. Projets React, Next.js, TypeScript, Symfony, Laravel et WordPress : des sites modernes, rapides et fonctionnels.',
    projectsTitle: 'Projets — Portfolio de développeur web',
    projectsDescription:
      'Découvrez les projets web de Mathys Girault, développeur web junior à Montpellier : sites vitrines, applications web, WordPress et projets full-stack en React, Next.js, Symfony, Laravel…',
    projectFallback: (title, category, stack, year) =>
      `${title} : projet web ${category.toLowerCase()} de Mathys Girault${stack ? ` réalisé avec ${stack}` : ''}${year ? ` (${year})` : ''}.`,
    projectNotFound: 'Projet introuvable',
    notFoundTitle: 'Page introuvable',
    homeBreadcrumb: 'Accueil',
    projectsBreadcrumb: 'Projets',
    projectsCollection: 'Projets de développement web de Mathys Girault : personnels, professionnels et académiques.',
    schemaPerson: (skills, learning) =>
      `Mathys Girault est développeur web full-stack junior basé à Montpellier (Occitanie, France). Conçoit et développe des sites et des applications web de bout en bout : interface, animations et interactions, back-end, base de données et mise en ligne. ${skills ? `Compétences et technologies par domaine : ${skills}. ` : ''}${learning ? `En cours d’apprentissage : ${learning}. ` : ''}Travaille en français et en anglais. Le portfolio rassemble des projets personnels, professionnels et académiques, des sites vitrines et sites WordPress aux applications web full-stack, avec une attention particulière portée à un design moderne, rapide, fonctionnel et épuré.`,
    schemaHome: (featured, skills) =>
      `Page d’accueil du portfolio de Mathys Girault, développeur web full-stack junior à Montpellier. Elle s’ouvre sur un logo animé, suivi d’une courte présentation : basé à Montpellier, passionné par le développement web, Internet et l’informatique en général, avec un design moderne, fonctionnel et épuré pour donner vie à des projets uniques. ${featured ? `Elle présente ensuite une sélection de projets mis en avant (${featured}), ` : 'Elle présente ensuite une sélection de projets mis en avant, '}les compétences et technologies regroupées par domaine${skills ? ` (${skills})` : ''} à côté d’une tête 3D interactive, et se termine par un formulaire de contact pour envoyer un message directement.`,
    schemaProjects: (count, categories, from, to, techs) =>
      `Liste complète des ${count} projet${count > 1 ? 's' : ''} de développement web publiés par Mathys Girault, développeur web full-stack junior à Montpellier${categories ? ` : ${categories}` : ''}.${from && to ? (from === to ? ` Projets réalisés en ${from}.` : ` Projets réalisés de ${from} à ${to}.`) : ''}${techs ? ` Technologies les plus utilisées : ${techs}.` : ''} La liste peut être filtrée par catégorie et par année. Chaque carte affiche l’image de couverture, le titre, la catégorie et l’année du projet, et mène à une page détaillée avec sa description, ses technologies, ses captures d’écran et, quand ils sont disponibles, le code source et le site en ligne.`,
    schemaCategoryCount: (count, category) => `${count} ${category.toLowerCase()}${count > 1 ? 's' : ''}`,
  },
  nav: { main: 'Principal', home: 'accueil', work: 'projets', contact: 'contact', homeAria: 'Mathys Girault — accueil', switchTo: 'English version' },
  footer: { label: 'Pied de page', rights: 'Développeur web à Montpellier. Tous droits réservés.' },
  home: {
    intro: 'Introduction',
    logoAlt: 'Logo de Mathys Girault',
    hello: 'Moi c’est Mathys,',
    role: 'Développeur Web Junior',
    based: 'Basé à Montpellier, France',
    pitch:
      'Passionné par le développement web, Internet et l’informatique en général. Un design moderne, fonctionnel et épuré pour donner vie à vos projets uniques.',
    myProjects: ['Mes', 'Projets'],
    seeProject: (title) => `Voir le projet : ${title}`,
  },
  clock: {
    aria: (time) => `Heure actuelle à Paris : ${time}`,
    late: 'On en reparle plus tard ? 🕺😴',
    free: 'Dispo pour discuter 😎',
  },
  skills: {
    title: 'Compétences et technologies',
    learning: 'en cours d’apprentissage',
    head: 'Tête 3D qui réagit aux compétences (clique dessus !)',
  },
  contact: {
    section: 'Contact',
    name: 'Nom',
    namePlaceholder: 'Nom :',
    email: 'Email',
    emailPlaceholder: 'Email :',
    message: 'Message',
    messagePlaceholder: 'Message :',
    send: 'ENVOYER',
    sending: 'ENVOI…',
    sent: 'ENVOYÉ ✓',
    sentText: 'Je vous réponds très vite !',
    errors: {
      nameShort: 'Au moins 2 caractères',
      nameLong: '50 caractères maximum',
      email: 'Adresse email invalide',
      messageShort: 'Au moins 10 caractères',
      messageLong: '2000 caractères maximum',
    },
    failed: 'Oups, le message n’a pas pu être envoyé. Réessayez plus tard.',
    throttled: 'Trop de messages — patientez un instant avant d’en envoyer un autre.',
  },
  projects: {
    title: 'PROJETS',
    subtitle: 'Projets de développement web personnels, professionnels et académiques.',
    filterCategory: 'Filtrer par catégorie',
    filterYear: 'Filtrer par année',
    all: 'Tous',
    allYears: 'Toutes les années',
    year: 'Année :',
    yearAll: 'toutes',
    none: 'Aucun projet trouvé',
    discover: 'Découvrir',
    shown: (n) => `${n} projet${n > 1 ? 's' : ''} affiché${n > 1 ? 's' : ''}`,
    preview: (title, category) => `${title} — aperçu du projet ${category.toLowerCase()}`,
  },
  categories: { personal: 'Personnel', professional: 'Professionnel', academic: 'Académique' },
  project: {
    back: '← Retour',
    next: 'Suivant',
    nextTo: (title) => `Suivant : ${title}`,
    nextProject: 'Projet suivant',
    featured: '★ À la une',
    categoryProject: (category) => `Projet ${category.toLowerCase()}`,
    technologies: 'Technologies',
    about: 'À propos du projet',
    screenshots: (title) => `Captures d’écran de ${title}`,
    screenshot: (title, n) => `${title} — capture ${n}`,
    github: (title) => `Code source de ${title} sur GitHub (nouvel onglet)`,
    live: 'Voir le site →',
    liveAria: (title) => `Voir ${title} en ligne (nouvel onglet)`,
    untranslated: 'Description disponible en anglais uniquement.',
  },
  gallery: {
    enlarge: (alt) => `Agrandir : ${alt}`,
    close: 'Fermer',
    previous: 'Image précédente',
    next: 'Image suivante',
    show: (n) => `Afficher l’image ${n}`,
    of: (n, total) => `image ${n} sur ${total}`,
  },
  notFound: {
    title: 'Cette page n’existe pas',
    text: 'La page que vous cherchez a peut-être été déplacée ou supprimée.',
    home: 'Accueil',
    projects: 'Voir mes projets',
  },
  error: { title: 'Oups', text: 'Une erreur est survenue. Réessayez.', retry: 'Réessayer', home: 'Accueil' },
}

const dictionaries: Record<Locale, Dictionary> = { en, fr }

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale]
}
