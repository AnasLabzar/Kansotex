/**
 * Content for the service pages linked from the footer (FAQ, delivery, samples, care guide).
 * Every fact here comes from the CGV, the sample modal, product sheets or blog articles already on the site.
 * Keep it in sync with app/[locale]/cgv and components/PDPSampleModal.tsx.
 */

export type Localized = { fr: string; en: string };

export type InfoSection = {
  heading: Localized;
  paragraphs: Localized[];
  bullets?: Localized[];
};

export type InfoLink = { href: string; label: Localized };

export type InfoFaq = { question: Localized; answer: Localized };

export type InfoPage = {
  slug: "faq" | "livraison" | "echantillons" | "guide";
  kicker: Localized;
  title: Localized;
  metaTitle: Localized;
  metaDescription: Localized;
  intro: Localized;
  image: string;
  tone: string;
  sections: InfoSection[];
  faqs?: InfoFaq[];
  links: InfoLink[];
};

const CONTACT = { phone: "+212 5 24 20 09 96", phonePro: "+212 6 61 09 09 50", email: "contact@kansotex.com", emailPro: "pro@kansotex.com" };

export const FAQS: InfoFaq[] = [
  {
    question: { fr: "Livrez-vous partout au Maroc ?", en: "Do you deliver everywhere in Morocco?" },
    answer: {
      fr: "Oui. Nos commandes partent de notre pôle logistique de Marrakech (Al Massar, Route de Safi). La livraison est offerte sur tout le territoire marocain pour les commandes éligibles, en 24 h à 72 h selon la destination.",
      en: "Yes. Orders ship from our logistics hub in Marrakech (Al Massar, Route de Safi). Delivery is free across Morocco for eligible orders, within 24 to 72 hours depending on the destination.",
    },
  },
  {
    question: { fr: "Puis-je recevoir un échantillon avant de commander un tissu ?", en: "Can I get a sample before ordering a fabric?" },
    answer: {
      fr: "Oui. Nous envoyons un échantillon au format A4 avec lisière, expédié sous 24 h à 48 h partout au Maroc. Son montant est entièrement déduit de votre commande au mètre.",
      en: "Yes. We send an A4 sample with its selvedge, shipped within 24 to 48 hours anywhere in Morocco. Its cost is fully deducted from your fabric order.",
    },
  },
  {
    question: { fr: "Faites-vous de la confection sur mesure ?", en: "Do you make bespoke pieces?" },
    answer: {
      fr: "Oui. Rideaux doublés, voilages, coussins d'assise déhoussables et banquettes d'extérieur sont confectionnés à vos mesures dans notre manufacture d'Al Massar à Marrakech. Chaque pièce est contrôlée avant emballage. Demandez un devis en ligne.",
      en: "Yes. Lined curtains, sheers, removable seat cushions and outdoor banquettes are made to your measurements in our Al Massar workshop in Marrakech. Every piece is checked before packing. Request a quote online.",
    },
  },
  {
    question: { fr: "Travaillez-vous avec les hôtels, riads et architectes d'intérieur ?", en: "Do you work with hotels, riads and interior designers?" },
    answer: {
      fr: `Oui. Notre Espace Pro accompagne hôtels, riads, architectes et décorateurs : échantillons, conseil coloris, métrages et suivi de projet. Contact dédié : ${CONTACT.emailPro} ou ${CONTACT.phonePro}.`,
      en: `Yes. Our Trade space supports hotels, riads, architects and decorators: samples, colour advice, yardage and project follow-up. Dedicated contact: ${CONTACT.emailPro} or ${CONTACT.phonePro}.`,
    },
  },
  {
    question: { fr: "Où se trouve votre showroom et quels sont vos horaires ?", en: "Where is your showroom and when is it open?" },
    answer: {
      fr: "Notre showroom et atelier se trouvent au 983 Al Massar, Route de Safi, Marrakech 40100. Ils sont ouverts du lundi au samedi, de 9 h à 19 h.",
      en: "Our showroom and workshop are at 983 Al Massar, Route de Safi, Marrakech 40100. They are open Monday to Saturday, 9 am to 7 pm.",
    },
  },
  {
    question: { fr: "Quels moyens de paiement acceptez-vous ?", en: "Which payment methods do you accept?" },
    answer: {
      fr: "Espèces, carte bancaire et virement bancaire. Les prix peuvent être affichés en dirhams, euros ou dollars.",
      en: "Cash, bank card and bank transfer. Prices can be displayed in dirhams, euros or US dollars.",
    },
  },
  {
    question: { fr: "La couleur d'un tissu peut-elle varier d'une commande à l'autre ?", en: "Can a fabric's colour vary between orders?" },
    answer: {
      fr: "De légères variations de nuance peuvent exister d'un bain de teinture à l'autre, c'est le propre des fibres naturelles. Pour un même projet, commandez la totalité du métrage en une fois afin de recevoir un seul lot.",
      en: "Slight shade differences can occur from one dye lot to the next, as with all natural fibres. For one project, order the full yardage at once so it comes from a single lot.",
    },
  },
  {
    question: { fr: "Comment calculer le métrage de tissu pour mes rideaux ?", en: "How do I work out how much fabric my curtains need?" },
    answer: {
      fr: "Mesurez la largeur du rail et la hauteur sous plafond, puis appliquez le coefficient d'ampleur de la tête choisie. Notre guide de l'atelier détaille la formule et les erreurs à éviter ; notre équipe peut aussi chiffrer le métrage pour vous lors du devis.",
      en: "Measure the rail width and the drop, then apply the fullness ratio of the heading you choose. Our workshop guide explains the formula and the mistakes to avoid; our team can also work out the yardage for you in the quote.",
    },
  },
  {
    question: { fr: "Vos tissus outdoor résistent-ils au soleil de Marrakech ?", en: "Do your outdoor fabrics stand up to the Marrakech sun?" },
    answer: {
      fr: "Nos toiles outdoor sont en acrylique teint dans la masse, traitées déperlantes et anti-moisissures. Exemple : la toile Capri atteint une solidité à la lumière de 7/8 (ISO 105-B02) et 45 000 cycles Martindale.",
      en: "Our outdoor fabrics are solution-dyed acrylic with water-repellent and anti-mould finishes. For example, the Capri fabric reaches lightfastness grade 7/8 (ISO 105-B02) and 45,000 Martindale rubs.",
    },
  },
];

export const INFO_PAGES: Record<InfoPage["slug"], InfoPage> = {
  faq: {
    slug: "faq",
    kicker: { fr: "Questions fréquentes", en: "Frequently asked questions" },
    title: { fr: "FAQ Kansotex", en: "Kansotex FAQ" },
    metaTitle: { fr: "FAQ : livraison, échantillons, sur-mesure", en: "FAQ: delivery, samples, bespoke orders" },
    metaDescription: {
      fr: "Livraison au Maroc, échantillons A4, confection sur mesure, Espace Pro, showroom à Marrakech : les réponses de la maison Kansotex.",
      en: "Delivery in Morocco, A4 samples, bespoke making, trade service, Marrakech showroom: answers from the Kansotex textile house.",
    },
    intro: {
      fr: "Les réponses aux questions que nos clients, particuliers comme professionnels, nous posent le plus souvent.",
      en: "Answers to the questions our private and trade clients ask us most often.",
    },
    image: "/gallery/accompagnement-equipe-kansotex.jpg",
    tone: "#4A4036",
    sections: [],
    faqs: FAQS,
    links: [
      { href: "/devis", label: { fr: "Demander un devis", en: "Request a quote" } },
      { href: "/blog/comment-mesurer-calculer-metrage-rideaux-sur-mesure", label: { fr: "Calculer un métrage de rideaux", en: "Work out curtain yardage" } },
      { href: "/contact", label: { fr: "Nous contacter", en: "Contact us" } },
    ],
  },
  livraison: {
    slug: "livraison",
    kicker: { fr: "Service", en: "Service" },
    title: { fr: "Livraison & retours", en: "Delivery & returns" },
    metaTitle: { fr: "Livraison au Maroc en 24 à 72 h", en: "Delivery across Morocco in 24–72 h" },
    metaDescription: {
      fr: "Expédition depuis Marrakech, livraison offerte partout au Maroc pour les commandes éligibles, en 24 à 72 h. Suivi de commande et assistance Kansotex.",
      en: "Shipped from Marrakech, free delivery across Morocco for eligible orders within 24 to 72 hours. Order tracking and Kansotex support.",
    },
    intro: {
      fr: "Chaque commande est préparée et contrôlée dans notre pôle logistique de Marrakech avant de partir chez vous.",
      en: "Every order is prepared and checked in our Marrakech logistics hub before it leaves for you.",
    },
    image: "/gallery/Kansotex-logistique-shipping.jpg",
    tone: "#3F4636",
    sections: [
      {
        heading: { fr: "Délais et zones", en: "Timing and coverage" },
        paragraphs: [
          {
            fr: "Les expéditions partent de Marrakech (983 Al Massar, Route de Safi). Comptez 24 h à 72 h selon la destination au Maroc. La livraison est offerte sur tout le territoire marocain pour les commandes éligibles.",
            en: "Orders ship from Marrakech (983 Al Massar, Route de Safi). Allow 24 to 72 hours depending on your destination in Morocco. Delivery is free across Morocco for eligible orders.",
          },
        ],
      },
      {
        heading: { fr: "Confection sur mesure", en: "Bespoke pieces" },
        paragraphs: [
          {
            fr: "Les rideaux, coussins et banquettes confectionnés à vos mesures sont fabriqués dans notre manufacture d'Al Massar. Le délai de fabrication vous est indiqué sur votre devis, puis la pièce est contrôlée avant emballage.",
            en: "Curtains, cushions and banquettes made to your measurements are produced in our Al Massar workshop. The making time is stated on your quote, and each piece is checked before packing.",
          },
        ],
      },
      {
        heading: { fr: "Suivi, retours et réclamations", en: "Tracking, returns and claims" },
        paragraphs: [
          {
            fr: `Pour suivre une commande ou signaler un problème à la réception, contactez notre bureau technique au ${CONTACT.phonePro} ou à ${CONTACT.email} en indiquant votre numéro de commande. Les conditions applicables sont détaillées dans nos conditions générales de vente.`,
            en: `To track an order or report a problem on delivery, contact our technical office on ${CONTACT.phonePro} or at ${CONTACT.email} with your order number. The applicable terms are set out in our terms and conditions of sale.`,
          },
        ],
      },
    ],
    links: [
      { href: "/cgv", label: { fr: "Conditions générales de vente", en: "Terms and conditions" } },
      { href: "/faq", label: { fr: "Questions fréquentes", en: "FAQ" } },
    ],
  },
  echantillons: {
    slug: "echantillons",
    kicker: { fr: "Service", en: "Service" },
    title: { fr: "Échantillons de tissus", en: "Fabric samples" },
    metaTitle: { fr: "Échantillons de tissus A4, livrés en 24–48 h", en: "A4 fabric samples, delivered in 24–48 h" },
    metaDescription: {
      fr: "Commandez un échantillon A4 de nos tissus d'ameublement, lin et toiles outdoor. Expédié sous 24 à 48 h au Maroc, montant déduit de votre commande.",
      en: "Order an A4 sample of our upholstery, linen and outdoor fabrics. Shipped within 24–48 hours in Morocco, cost deducted from your order.",
    },
    intro: {
      fr: "Voir le grain, toucher la main et juger la couleur à la lumière du jour : l'échantillon est la meilleure façon de choisir un tissu.",
      en: "See the weave, feel the hand and judge the colour in daylight: a sample is the best way to choose a fabric.",
    },
    image: "/gallery/linen_fabric_closeup_1791052926029.jpg",
    tone: "#5C534A",
    sections: [
      {
        heading: { fr: "Ce que vous recevez", en: "What you receive" },
        paragraphs: [],
        bullets: [
          { fr: "Un format A4 généreux avec lisière, pour évaluer le grain, le tombé et la couleur à la lumière naturelle.", en: "A generous A4 piece with selvedge, to judge weave, drape and colour in natural light." },
          { fr: "Une expédition express partout au Maroc sous 24 h à 48 h.", en: "Express shipping anywhere in Morocco within 24 to 48 hours." },
          { fr: "Un montant 100 % déductible de votre commande finale au mètre.", en: "A cost that is 100% deducted from your final fabric order." },
        ],
      },
      {
        heading: { fr: "Comment commander", en: "How to order" },
        paragraphs: [
          {
            fr: `Sur chaque fiche tissu, le bouton « Échantillon » prépare votre demande par WhatsApp ou par e-mail avec la référence du tissu. Vous pouvez aussi écrire à ${CONTACT.email}. Professionnels : ${CONTACT.emailPro} pour des envois groupés sur un projet.`,
            en: `On every fabric page, the "Sample" button prepares your request by WhatsApp or email with the fabric reference. You can also write to ${CONTACT.email}. Trade clients: ${CONTACT.emailPro} for grouped samples on a project.`,
          },
        ],
      },
    ],
    links: [
      { href: "/products", label: { fr: "Voir les tissus", en: "Browse fabrics" } },
      { href: "/pro", label: { fr: "Espace Pro", en: "Trade space" } },
    ],
  },
  guide: {
    slug: "guide",
    kicker: { fr: "Conseils de l'atelier", en: "Workshop advice" },
    title: { fr: "Guide d'entretien", en: "Care guide" },
    metaTitle: { fr: "Guide d'entretien : velours, lin, tissus outdoor", en: "Care guide: velvet, linen, outdoor fabrics" },
    metaDescription: {
      fr: "Les gestes de l'atelier Kansotex pour entretenir velours, lin lavé et toiles outdoor face au soleil, au sable et à la piscine de Marrakech.",
      en: "Kansotex workshop advice on caring for velvet, washed linen and outdoor fabrics against Marrakech sun, sand and pool water.",
    },
    intro: {
      fr: "Bien entretenu, un beau tissu dure des années. Voici les gestes que nous recommandons. Suivez toujours en priorité les indications de la fiche produit.",
      en: "Well cared for, a good fabric lasts for years. Here is what we recommend. The care instructions on each product page always come first.",
    },
    image: "/gallery/tissus-haut-de-gamme.jpg",
    tone: "#2F2C28",
    sections: [
      {
        heading: { fr: "Velours", en: "Velvet" },
        paragraphs: [],
        bullets: [
          { fr: "Brossez chaque semaine dans le sens du poil avec une brosse souple en soies naturelles, pour chasser la poussière fine.", en: "Brush weekly along the pile with a soft natural-bristle brush to remove fine dust." },
          { fr: "Sur une tache fraîche, épongez sans frotter, puis saupoudrez de Terre de Sommières et brossez après quelques heures.", en: "On a fresh spill, blot without rubbing, then sprinkle Terre de Sommières and brush it off after a few hours." },
          { fr: "Défroissez à la vapeur, à environ 15 cm du tissu ; jamais de fer chaud posé à plat.", en: "Steam about 15 cm away from the fabric; never press a hot iron flat on velvet." },
        ],
      },
      {
        heading: { fr: "Lin lavé", en: "Washed linen" },
        paragraphs: [
          {
            fr: "Le lin lavé garde une texture légèrement froissée qui ne demande pas de repassage appliqué. Pour des rideaux, choisissez un lin déjà lavé (stabilisé) afin d'éviter le retrait au premier lavage.",
            en: "Washed linen keeps a softly crumpled texture that needs no careful ironing. For curtains, choose a pre-washed (stabilised) linen to avoid shrinkage at the first wash.",
          },
        ],
      },
      {
        heading: { fr: "Tissus et coussins outdoor", en: "Outdoor fabrics and cushions" },
        paragraphs: [],
        bullets: [
          { fr: "Brossez le sable et la poussière régulièrement ; rincez à l'eau claire après un été au bord de la piscine.", en: "Brush off sand and dust regularly; rinse with clean water after a summer by the pool." },
          { fr: "Respectez la température de lavage de la fiche produit (30 °C pour la toile Capri) et n'utilisez jamais de chlore.", en: "Follow the washing temperature on the product page (30 °C for the Capri fabric) and never use bleach." },
          { fr: "Pour les assises en plein soleil, préférez les teintes claires : les tons très foncés chauffent fortement l'été.", en: "For seats in full sun, prefer light colours: very dark shades get very hot in summer." },
        ],
      },
    ],
    links: [
      { href: "/blog/entretenir-nettoyer-velours-poussière-marrakech", label: { fr: "Guide complet du velours", en: "Full velvet care guide" } },
      { href: "/blog/guide-tissus-outdoor-marrakech-riads-rooftops", label: { fr: "Guide des tissus outdoor", en: "Outdoor fabrics guide" } },
    ],
  },
};
