#!/usr/bin/env node
/* Kids Activities v0.2 - source-specific scrapers + quality/scoring artifacts */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const { execFileSync } = require('child_process');
const cheerio = require('cheerio');

const TZ = 'Europe/Zurich';
const FAMILY = {
  andy: { name: 'Andy', age: 6, tags: ['science', 'culture', 'sport', 'water', 'food', 'indoor', 'discovery'] },
  lennon: { name: 'Lennon', age: 4, tags: ['animals', 'nature', 'outdoor', 'discovery'] },
  johan: { name: 'Johan', tags: ['sport', 'outdoor', 'mountain', 'nature', 'science', 'culture', 'food'] },
  daisy: { name: 'Daisy', tags: ['walk', 'mountain', 'cosy', 'culture', 'indoor', 'food'] }
};
const LOCATION_KM_FROM_YVERDON = {
  'yverdon-les-bains': 0,
  yverdon: 0,
  // More specific than "grandson" — must be tested before it so the substring
  // match doesn't collapse Fontaines-sur-Grandson onto Grandson (5 km).
  'fontaines-sur-grandson': 7,
  grandson: 5,
  concise: 13,
  yvonand: 10,
  orbe: 12,
  vallorbe: 23,
  champvent: 8,
  chavornay: 13,
  pomy: 4,
  chamblon: 4,
  mathod: 8,
  'essert-pittet': 15,
  'la sarraz': 15,
  'sainte-croix': 23,
  'cheseaux-noreaz': 5,
  'cheseaux-noréaz': 5,
  'romainmotier': 20,
  'romainmôtier': 20,
  mollendruz: 32,
  echallens: 18,
  assens: 22,
  bercher: 15,
  sottens: 21,
  sugnen: 14,
  sugnens: 14,
  'poliez-pittet': 19,
  froideville: 28,
  goumoens: 18,
  'goumoens-la-ville': 18,
  lausanne: 39,
  morat: 38,
  murten: 38,
  'münchenwiler': 40,
  muenchenwiler: 40,
  avenches: 30,
  salavaux: 33,
  'vully-les-lacs': 34,
  vallamand: 34,
  'mur (vully)': 35,
  chabrey: 33,
  constantine: 35,
  montmagny: 32,
  'villars-le-grand': 30,
  bellerive: 36,
  cudrefin: 42,
  // Parc naturel régional Jura vaudois (Vallée de Joux / Jura-Nord vaudois)
  'mont-la-ville': 28,
  'l\'isle': 30,
  'le pont': 33,
  'l\'abbaye': 35,
  'le sentier': 42,
  'le chenit': 45,
  'le brassus': 48,
  // Vallée de Joux Tourisme localities (Lac de Joux / Jura vaudois) not already listed
  'le lieu': 40,
  'le solliat': 44,
  'l\'orient': 44,
  'les esserts-de-rive': 40,
  'saint-cergue': 60,
  'saint cergue': 60,
  'st-cergue': 60,
  givrine: 62,
  'la givrine': 62,
  payerne: 25,
  'corcelles-pres-payerne': 27,
  'corcelles-près-payerne': 27,
  // Office des Vins Vaudois agenda — vignoble vaudois (Côtes de l'Orbe / Bonvillars
  // proches d'Yverdon, Lavaux / La Côte / Chablais plus lointains).
  bonvillars: 8,
  villeneuve: 62,
  yens: 40,
  vullierens: 42,
  epesses: 52,
  fechy: 42,
  'féchy': 42,
  begnins: 55,
  // Swiss Wine Vaud (ex-OVV) communes seen live 2026-10 not yet mapped.
  tolochenaz: 46,
  'corcelles-payerne': 27,
  'crans vd': 66,
  'crans-pres-celigny': 66,
  yvorne: 72,
  'saint-prex': 52,
  cully: 50,
  rolle: 50,
  riex: 51,
  'estavayer-le-lac': 22,
  estavayer: 22,
  'praz (vully)': 35,
  praz: 35,
  vully: 35,
  morges: 48,
  // Commune d'Oron (Jorat / Lavaux-Oron, TASK-204) : ~38-42 km d'Yverdon par la route
  // villages d'abord : le locationText mentionne « commune d'Oron », `oron` doit venir en dernier
  palezieux: 38,
  ecoteaux: 41,
  maracon: 39,
  chatillens: 38,
  'les tavernes': 42,
  essertes: 41,
  vuibroye: 43,
  'oron-la-ville': 40,
  'oron-le-chatel': 40,
  oron: 40,
  neuchatel: 39,
  neuchâtel: 39,
  // Buskers Festival de Neuchâtel: rue/vieille ville de Neuchâtel + volet
  // dominical familial à La Ramée (plage/rive du lac), à Marin-Epagnier.
  'marin-epagnier': 44,
  marin: 44,
  // Laténium — Parc et musée d'archéologie, Espace Paul Vouga, à Hauterive (NE),
  // sur la rive nord du lac de Neuchâtel entre Neuchâtel-ville et Marin-Epagnier.
  hauterive: 37,
  fribourg: 55,
  // Jura & Trois-Lacs (J3L) — communes en scope du rayon Yverdon (rive sud du lac /
  // Broye / Val-de-Travers). Distances routières approx. depuis les coordonnées géo
  // de l'agenda J3L (≈ vol d'oiseau × 1.3).
  cheyres: 15,
  buttes: 18,
  fleurier: 19,
  motiers: 19,
  'môtiers': 19,
  boveresse: 21,
  noiraigue: 26,
  // Val-de-Travers (vallon.info) — villages du fond du vallon non déjà listés.
  // Distances routières approx. depuis Yverdon (col de la Clusette / tunnel).
  'val-de-travers': 22,
  couvet: 22,
  travers: 24,
  'les verrieres': 28,
  'les verrières': 28,
  'la cote-aux-fees': 30,
  'la côte-aux-fées': 30,
  'les bayards': 28,
  fetigny: 27,
  'fétigny': 27,
  bevaix: 30,
  cortaillod: 31,
  gletterens: 34,
  'la chaux-du-milieu': 34,
  'les charbonnieres': 36,
  'les charbonnières': 36,
  colombier: 35,
  auvernier: 37,
  portalban: 38,
  peseux: 39,
  // Vaudfamille (agenda famille cantonal) — communes Nord vaudois / Broye / Gros-de-Vaud
  // en scope observées ou proches, non déjà listées. Distances routières approx. depuis
  // Yverdon. Sert au géo-scoping du scraper vaudfamille (rayon <= 35 km) + scoring aval.
  vuiteboeuf: 12,
  'champ-pittet': 5,
  baulmes: 12,
  bavois: 14,
  suchy: 12,
  'valeyres-sous-rances': 15,
  'forel-sur-lucens': 22,
  'forel sur lucens': 22,
  lucens: 20,
  moudon: 27,
  'etagnieres': 26,
  'étagnières': 26,
  bournens: 30,
  pampigny: 33,
  // Cossonay (Gros-de-Vaud, chef-lieu de district au sud de La Sarraz) — agenda
  // communal JEvents. Distance routière approx. depuis Yverdon (~8 km au sud de
  // La Sarraz). Le hameau d'Allens fait partie de la commune → résolu via city Cossonay.
  cossonay: 24,
  geneve: 85,
  genève: 85,
  // Terre&Nature (agenda nature/terroir romand) — localités rencontrées dans le flux,
  // proches ET lointaines. Les lointaines sont listées exprès: sans entrée connue une
  // commune inconnue retombe sur « distance inconnue » (score 10), soit MIEUX qu'une
  // commune connue-lointaine (score 5). Distances routières approx. depuis Yverdon.
  'jorat-mézières': 30,
  'jorat-mezieres': 30,
  'le locle': 55,
  tolochenaz: 48,
  'saint-george': 50,
  veytaux: 65,
  'les paccots': 65,
  charmey: 70,
  'château-d’œx': 85,
  'chateau-d\'oex': 85,
  'vers-l\'eglise': 90,
  'vers-l’eglise': 90,
  'saint-maurice': 95,
  'saignelégier': 95,
  saignelegier: 95,
  'saint-leonard': 115,
  'saint-léonard': 115,
  'le châble': 120,
  'le chable': 120,
  'evolène': 130,
  evolene: 130,
  'val d’hérens': 130,
  'val d\'herens': 130,
  // Vignoble / terroir neuchâtelois (neuchatelVinsTerroir, TASK-204 2026-09-27).
  vaumarcus: 17,
  boudry: 32,
  cressier: 45,
  chaumont: 46,
  cernier: 47,
  'le landeron': 50,
  'chaux-de-fonds': 62,
  'chaux de fonds': 62,
  bulle: 75
};
const SOURCES = {
  grandson: {
    url: 'https://www.grandson.ch/vie-locale/agenda-des-manifestations/',
    kind: 'communal-agenda'
  },
  yverdon: {
    url: 'https://yverdonlesbainsregion.ch/agenda/',
    kind: 'tourism-agenda'
  },
  ovv: {
    // Office des Vins Vaudois — agenda du vignoble vaudois (caves ouvertes, bars à
    // vins, balades gourmandes, portes ouvertes, fêtes du terroir). Fit fort avec le
    // signal La Dérivée / terroir / familles; couvre les 6 régions AOC dont les Côtes
    // de l'Orbe / Bonvillars, proches d'Yverdon. Depuis 2026-09, `ovv.ch/agenda`
    // redirige (301) vers le site Odoo « Swiss Wine Vaud » ci-dessous.
    url: 'https://www.swisswinevaud.ch/event',
    baseUrl: 'https://www.swisswinevaud.ch',
    maxPages: 15,
    kind: 'wine-region-terroir-agenda'
  },
  emoi: {
    url: 'https://www.emoi.ch/agenda-culturel',
    apiUrl: 'https://geocity.ch/rest/agenda',
    domain: 'agenda_culture',
    kind: 'official-yverdon-cultural-geocity-agenda'
  },
  yverdonVille: {
    url: 'https://www.yverdon-les-bains.ch/medias/agenda',
    apiUrl: 'https://geocity.ch/rest/agenda',
    // Official Ville d'Yverdon-les-Bains Geocity agendas. `agenda_culture` is
    // intentionally excluded: it is the same domain already harvested by `emoi`.
    // `agenda_jardins` is exposed by the site but currently empty; it is kept so
    // future content is picked up automatically without code changes.
    themes: [
      { domain: 'agenda_sports', label: 'Sport & activité physique', page: 'https://www.yverdon-les-bains.ch/sports-et-activite-physique/agenda' },
      { domain: 'agenda_jecos', label: 'Jeunesse & cohésion sociale', page: 'https://www.yverdon-les-bains.ch/votre-commune/les-services-de-ladministration/jeunesse/agenda' },
      { domain: 'agenda_jardins', label: 'Jardins & nature en ville', page: 'https://www.yverdon-les-bains.ch/medias/agenda' }
    ],
    kind: 'official-city-geocity-agenda'
  },
  infomaniakYverdon: {
    url: 'https://infomaniak.events/fr-ch/yverdon-les-bains',
    kind: 'ticketing-agenda'
  },
  agendaCh: {
    url: 'https://agenda.ch/fr/s/jsresults?where=Yverdon-les-Bains&distance=20000&search_form=true',
    kind: 'appointment-directory-probe'
  },
  laDerivee: {
    url: 'https://www.laderivee.ch/page/programme',
    apiUrl: 'https://admin.laderivee.ch/api/supermassive/event/segment/5',
    kind: 'summer-cultural-place'
  },
  orbe: {
    url: 'https://www.orbe.ch/agenda-manifestations.%20html',
    apiUrl: 'https://geocity.ch/rest/agenda',
    kind: 'geocity-communal-agenda'
  },
  vallorbe: {
    // Fenêtre datumVon/datumBis glissante recalculée à chaque run (voir `iwebRangeUrl`) : l'URL figée expirait.
    url: 'https://www.vallorbe.ch/agenda',
    kind: 'iweb-communal-agenda'
  },
  sainteCroix: {
    // Fenêtre datumVon/datumBis recalculée à chaque run (voir `iwebRangeUrl`) : l'URL figée expirait.
    url: 'https://www.sainte-croix.ch/evenements',
    baseUrl: 'https://www.sainte-croix.ch',
    kind: 'iweb-communal-cultural-agenda'
  },
  champvent: {
    url: 'https://champvent.ch/actualite',
    manifestationsUrl: 'https://champvent.ch/manifestations',
    olderUrl: 'https://champvent.ch/index.php?p=1_9&pid=2',
    baseUrl: 'https://champvent.ch',
    kind: 'communal-news-and-manifestations'
  },
  echallens: {
    url: 'https://www.echallens.ch/vivre-a-echallens/manifestations/calendrier-des-manifestations/flat.html',
    baseUrl: 'https://www.echallens.ch',
    kind: 'jcalpro-communal-manifestations-agenda'
  },
  echallensTourisme: {
    url: 'https://echallens-tourisme.ch/evenements/',
    baseUrl: 'https://echallens-tourisme.ch',
    kind: 'regional-tourism-events-agenda'
  },
  tempsLibre: {
    url: 'https://www.tempslibre.ch/romandie/evenements/ce-week-end',
    kind: 'romandie-cultural-weekend-agenda'
  },
  theatreDuPassage: {
    url: 'https://www.theatredupassage.ch/abonnements/passdecouverte/passfamille',
    listUrl: 'https://www.theatredupassage.ch/accueil/liste',
    baseUrl: 'https://www.theatredupassage.ch',
    kind: 'official-family-theatre-agenda'
  },
  lePommier: {
    url: 'https://lepommier.ch/event/?type=SmV1bmUgcHVibGlj',
    baseUrl: 'https://lepommier.ch',
    kind: 'official-young-audience-theatre-agenda'
  },
  theatreBennoBesson: {
    url: 'https://www.theatrebennobesson.ch/jeunepublic',
    baseUrl: 'https://www.theatrebennobesson.ch',
    kind: 'official-young-audience-theatre-agenda'
  },
  echandole: {
    url: 'https://echandole.ch/',
    baseUrl: 'https://echandole.ch',
    kind: 'official-theatre-family-agenda'
  },
  leProgrammeVaudKids: {
    url: 'https://vd.leprogramme.ch/spectacle-enfants',
    baseUrl: 'https://vd.leprogramme.ch',
    kind: 'vaud-child-family-theatre-aggregator'
  },
  neuchatelVille: {
    // RETIRÉ (TASK-233, 2026-09-01) — plus branché dans collectAll(). Deux raisons:
    //   1. Time out systématique au garde 90 s (Culturoscope + fetch détail par
    //      événement — classe TASK-228) → 0 event et run rallongé.
    //   2. Couverture Neuchâtel-ville désormais absorbée par `j3l` (anneau lac 40 km +
    //      allowlist littoral), qui tourne sur le backend DMO Neuchâtel Tourisme et
    //      ramène le lac en une seule requête GeoJSON rapide.
    // Config + parseurs (`extractNeuchatelVilleListings`) conservés pour la fixture-test
    // et une éventuelle réactivation ciblée si j3l venait à manquer un pan de la ville.
    url: 'https://www.neuchatelville.ch/sortir-et-decouvrir/agenda',
    baseUrl: 'https://www.neuchatelville.ch',
    kind: 'official-city-culturoscope-agenda',
    retired: true
  },
  avenches: {
    url: 'https://www.avenches.ch/fr/Z14820/agenda-des-manifestations',
    // The MyCity Tourism React app exposes the full agenda as JSON via the
    // `?_format=json` variant of the page id (the page bundle sets
    // window.jsonPath to this URL). One request returns the whole upcoming
    // list (`end: "end"`), so no pagination is needed.
    apiUrl: 'https://www.avenches.ch/fr/Z14820?_format=json',
    baseUrl: 'https://www.avenches.ch',
    kind: 'mycity-tourism-broye-events-agenda'
  },
  valleeDeJoux: {
    url: 'https://www.myvalleedejoux.ch/fr/Z14737/agenda-des-evenements',
    // Vallée de Joux Tourisme runs on the same MyCity Tourism CMS as `avenches`
    // (Z-code page ids, React app). The full agenda is exposed as JSON via the
    // `?_format=json` variant of the agenda page id; one request returns the whole
    // upcoming list (`end: "end"`), so no pagination is needed. Same event shape as
    // avenches (`dates.start`/`dates.end` in YYYY/MM/DD, `location` town string,
    // `categories[].label`). Time/price/age live only on the P-code detail pages,
    // so they are filled by the generic conditional-enrichment layer.
    apiUrl: 'https://www.myvalleedejoux.ch/fr/Z14737?_format=json',
    baseUrl: 'https://www.myvalleedejoux.ch',
    kind: 'mycity-tourism-vallee-de-joux-events-agenda'
  },
  fribourgTerroir: {
    url: 'https://fribourg.ch/fr/terroir-fribourg/agenda/',
    // FribourgRégion (ex fribourgregion.ch -> fribourg.ch) is an Understrap
    // WordPress site. The `event` post type is exposed on the public WP REST
    // API. The canton-wide list is 845 events, so we scope by the `region`
    // taxonomy to the two Broye / lakeside areas that fit Johan's terroir /
    // Lac de Morat / Estavayer-Payerne taste (regions 182 + 194); event dates,
    // times, prices and venue live only on the detail pages (`#horaires`,
    // `#tarifs`, `#description`), so each scoped event is enriched from its page.
    apiUrl: 'https://fribourg.ch/fr/wp-json/wp/v2/event',
    regions: { 182: 'Estavayer-le-Lac / Payerne (Broye)', 194: 'Région Lac de Morat (Morat / Vully)' },
    baseUrl: 'https://fribourg.ch',
    kind: 'fribourgregion-wp-rest-broye-lac-events'
  },
  payerne: {
    url: 'https://www.payerne.ch/manifestations/',
    baseUrl: 'https://www.payerne.ch',
    // www.payerne.ch serves a valid DigiCert leaf but omits its intermediate
    // from the TLS handshake, and the host blocks outbound port-80 AIA fetching,
    // so Node fetch and plain curl both fail to build the chain. We keep TLS
    // verification ON by passing a shipped chain bundle (the DigiCert Global G2
    // TLS RSA SHA256 2020 CA1 intermediate + DigiCert Global Root G2) to
    // curl --cacert instead of disabling verification with -k.
    caBundle: 'assets/payerne-digicert-chain.pem',
    kind: 'communal-manifestations-broye-agenda'
  },
  vullyLesLacs: {
    // Commune de Vully-les-Lacs (Vaud, Broye-Vully): lakeside/vineyard terroir
    // village agenda, distinct from the Fribourg-canton `fribourgTerroir` and the
    // Broye tourism `avenches`/`payerne` sources. Strong La Dérivée / caves-ouvertes
    // / free-festival taste fit (Vully blues, openair plage de Salavaux, Gâteaux du
    // Vully, marché printanier, VullyRun). I-Web CMS: the agenda renders as static
    // Bootstrap `.media` cards paginated at `/agenda/<page>` — upcoming events use a
    // `<span>day</span>monthAbbrev` date (no year, chronological ascending) while past
    // events switch to a `<span>dd.m.</span>YYYY` format, so upcoming events are read
    // until the first past-format card. There is no per-event detail page, so events
    // use a stable hash fragment of the agenda page as URL and keep the card's
    // flyer/info link in officialSources.
    url: 'https://vully-les-lacs.ch/agenda',
    baseUrl: 'https://vully-les-lacs.ch',
    kind: 'iweb-communal-vully-lakeside-agenda'
  },
  murtenMorat: {
    // Ville de Morat / Stadt Murten (bilingue, rive du lac de Morat): agenda
    // communal officiel des manifestations. Ville touristique lacustre médiévale —
    // fort ancrage La Dérivée / festivals gratuits / famille (Stadtfest Murten,
    // Open Air Kino, Freilicht-Theater «Murten 1476», Murtenlauf, Brocante,
    // Spielfest famille, marchés de Noël/Saint-Martin). Distinct du `fribourgTerroir`
    // (couche tourisme cantonale, régions 182+194) car ce sont les manifestations
    // communales de la Ville, et distinct de `vullyLesLacs`/`payerne`/`avenches`.
    // CMS I-Web comme Sainte-Croix/Vallorbe: la page `/anlaesseaktuelles` expose la
    // charge utile JSON `#anlassList[data-entities]` (id, name+lien `/_rte/anlass/<id>`,
    // ort, lokalitaet, datumVon/datumBis en epoch ms, organisator). Chaque événement
    // utilise sa page de détail `/_rte/anlass/<id>` comme URL stable et est enrichi
    // (heure «HH.MM Uhr», prix, description en allemand).
    url: 'https://www.murten-morat.ch/anlaesseaktuelles',
    baseUrl: 'https://www.murten-morat.ch',
    kind: 'iweb-communal-morat-lakeside-agenda'
  },
  chavornay: {
    // Commune de Chavornay (Nord vaudois, ~13 km d'Yverdon, sur la plaine de l'Orbe
    // entre Orbe et Yverdon) : agenda communal officiel des manifestations. Commune
    // encore non couverte (distincte de `orbe`/`grandson`/`champvent`), avec un vrai
    // volet famille/jeunesse/village — programme d'activités été EJED (enfance
    // jeunesse), café contact & créatif, marché villageois, fêtes et manifestations
    // locales — bon fit famille / village / terroir (signal de goût Johan). Même CMS
    // I-Web que `murtenMorat`/`sainteCroix`/`vallorbe` : la page `/anlaesseaktuelles`
    // expose la charge utile JSON `#anlassList[data-entities]` (id, name+lien, ort,
    // lokalitaet, datumVon/datumBis en epoch ms, organisator). Chaque événement utilise
    // sa page de détail `/anlaesseaktuelles/<id>` (le lien brut `/_rte/anlass/<id>`
    // redirige 301 vers cette forme canonique) comme URL stable et est enrichi
    // (description, prix « entrée libre »/CHF, horaire éventuel depuis le corps FR).
    // Distinct de `j3l` (agenda touristique régional) : ce sont les manifestations
    // communales (dont civiques) portées par la Commune ; le dédup URL/reco en aval
    // absorbe d'éventuels recoupements avec la couche tourisme.
    url: 'https://www.chavornay.ch/anlaesseaktuelles',
    baseUrl: 'https://www.chavornay.ch',
    kind: 'iweb-communal-nord-vaudois-agenda'
  },
  laSauge: {
    // Centre-Nature BirdLife de La Sauge (La Sauge 1588 Cudrefin, VD), sur la rive
    // NE du lac de Neuchâtel entre les réserves du Fanel et de Cudrefin, au coeur de
    // la Grande Cariçaie. Fort ancrage La Dérivée / plein-air / lac / nature en
    // famille (activités mensuelles pour tous: «Ça grouille dans la mare !»,
    // «Dimanche nature», camps enfants, chauves-souris, EuroBirdwatch, journée de la
    // biodiversité). Distinct des sources existantes: c'est un centre-nature, pas une
    // commune ni la couche tourisme cantonale — Cudrefin/Estavayer côté événements
    // n'exposent pas cet agenda (fribourgTerroir 182 couvre le tourisme, pas La Sauge).
    // Page Drupal: l'agenda est un corps HTML rédigé à la main, une section
    // `div.collapse[id=<mois>]` par mois (juin→novembre), chaque événement délimité
    // par un `<hr>` avec `<h4>` date+horaire, `<p><strong>` titre, `<p>` description,
    // `<p><i>` liens (Pour en savoir plus / inscription / Prix). Pas de page de détail
    // par événement, donc chaque événement utilise un fragment `#sha(titre|date)`
    // stable de la page agenda et conserve le lien «Pour en savoir plus» en
    // officialSources. L'année de base vient de «programme annuel YYYY».
    url: 'https://www.birdlife.ch/fr/content/la-sauge-agenda',
    baseUrl: 'https://www.birdlife.ch',
    kind: 'nature-center-birdlife-lakeside-family-agenda'
  },
  parcJuraVaudois: {
    // Parc naturel régional Jura vaudois — programme d'activités (excursions,
    // visites, ateliers) dans la Vallée de Joux / Jura-Nord vaudois (Le Sentier,
    // Le Chenit, Mont-la-Ville, Saint-Cergue, Col de la Givrine…). ~19-30 sorties
    // guidées nature/paysage/terroir par an, en petits groupes, souvent en famille
    // (balade de l'herboriste, potager, chauves-souris, brame du cerf, champignons,
    // contes d'hiver autour du feu, âne, refuges forestiers gourmands). Fort ancrage
    // La Dérivée / plein-air / découverte / terroir, et région DISTINCTE des sources
    // existantes (aucune couvre le Parc Jura vaudois / Vallée de Joux).
    // Plateforme: le site tourne sur le réseau suisse des parcs (angebote.paerke.ch).
    // La page /fr/activites est un listing statique `#posts-list a.mozaic-link`, une
    // carte par activité avec `.date` (JJ.MM, sans année), `.time` (HH:MM > HH:MM),
    // `.location` et un `<h3>` titre; chaque carte lie une page de détail stable
    // `/fr/loisir/<id>` (description, «Lieu de rendez-vous» avec NPA+localité, «Prix»
    // avec tarifs adulte/enfant). Le listing est trié chronologiquement, donc les
    // années sont résolues dans l'ordre (assignParcJuraVaudoisYears).
    url: 'https://parcjuravaudois.ch/fr/activites',
    baseUrl: 'https://parcjuravaudois.ch',
    kind: 'regional-nature-park-family-activities-agenda'
  },
  champPittet: {
    // Centre Pro Natura de Champ-Pittet (Cheseaux-Noréaz, 5 km d'Yverdon), le grand
    // centre nature famille au bord de la Grande Cariçaie / lac de Neuchâtel: ateliers
    // enfants, sentiers découverte, expos (intérieures & extérieures), bibliothèque
    // mobile, bain de forêt, Fête des familles. Fort ancrage La Dérivée / plein-air /
    // nature / lac / famille. Distinct des sources existantes: `emoi` ne surface qu'un
    // sous-ensemble Geocity de Champ-Pittet, `laSauge` est l'autre centre nature (rive
    // NE, Cudrefin); ce site officiel expose l'agenda complet de Champ-Pittet.
    // Plateforme: listing Drupal `.cards__wrapper a.card` (une carte par événement:
    // `.card__date` start/end + `.card__title` + `.card__tags` catégorie), paginé via
    // `?page=N` ("Les entrées a-b de N sont affichées"). Chaque carte lie une page de
    // détail `/fr/<slug>` qui embarque un schema.org Event (JSON-LD name/description +
    // offers) et un champ visible "Heure HH:MM - HH:MM" en heure LOCALE (les dates
    // JSON-LD sont en UTC, à ne pas utiliser telles quelles). Les dates de la carte
    // (query-string startDate/endDate DD.MM.YYYY) sont numériques et sans ambiguïté.
    url: 'https://www.pronatura-champ-pittet.ch/fr/agenda',
    baseUrl: 'https://www.pronatura-champ-pittet.ch',
    kind: 'nature-center-pronatura-lakeside-family-agenda'
  },
  buskers: {
    // Buskers Festival de Neuchâtel (demandé par Johan 2026-08-06): le plus ancien
    // festival de musique & arts de la rue de Suisse (depuis 1990), chaque été dans
    // la vieille ville / zone piétonne de Neuchâtel — déambulation, cirque, concerts,
    // modèle "chapeau"/soutien participatif (programme vendu CHF 10, spectacles de rue
    // gratuits) → fort ancrage La Dérivée / plein-air / famille. Comprend un volet
    // dominical familial à La Ramée (plage/rive du lac à Marin-Epagnier). La home
    // WordPress/Elementor mélange plusieurs éditions (textes 2023/2025 résiduels), donc
    // la source lit la page /programme/horaires/ qui porte l'édition courante DATÉE avec
    // l'année ("Du mardi 11 au samedi 15 août 2026 …", "Dimanche 16 août à la Ramée à
    // Marin de 11h00 à 18h00"). Les horaires par artiste ne sont pas en ligne (uniquement
    // dans le programme papier payant), donc l'extraction reste au niveau festival:
    // l'événement principal (rue de Neuchâtel, multi-jours) + la journée La Ramée.
    url: 'https://www.buskersfestival.ch/programme/horaires/',
    baseUrl: 'https://www.buskersfestival.ch',
    kind: 'street-arts-festival-neuchatel-agenda'
  },
  neuchatelStreetFood: {
    // Neuchâtel Street Food Festival (raté 30.08.2026, signalé par Johan): festival
    // street-food au bord du lac de Neuchâtel (Place du Port), chaque fin d'été
    // (édition 2026: 27–30 août). Fort fit goût Johan — street-food, plein-air,
    // lacustre, convivial/famille — et **entrée libre** (FAQ du site: « L'entrée
    // est-elle gratuite? Oui »). Site Squarespace: la home porte l'édition courante
    // DATÉE dans un hero H2 ("DU 27 AU 30 AOÛT 2026", ou un « du 30 août au 2
    // septembre 2027 » à cheval sur deux mois) + un bloc "Lieu … Horaires
    // d'ouverture", le tout en HTML statique (pas de JS à exécuter). La source lit ce
    // hero → un événement festival par édition; l'année à 4 chiffres est REQUISE, ce
    // qui isole l'édition courante. Une fois l'édition passée / hors saison elle
    // retourne 0 event, et capte automatiquement la prochaine édition dès que la date
    // est mise à jour. Neuchâtel-ville est hors du rayon géo 25 km (~38 km), mais
    // comme buskers c'est une source festival explicitement demandée par Johan.
    url: 'https://www.neuchatelstreetfoodfest.ch/',
    baseUrl: 'https://www.neuchatelstreetfoodfest.ch',
    kind: 'squarespace-street-food-festival-neuchatel'
  },
  castrum: {
    // Le Castrum (demandé par Johan 2026-08-06): festival pluridisciplinaire
    // d'Yverdon-les-Bains depuis 1979, chaque été au cœur historique (esplanade du
    // Château / castrum romain, Place Pestalozzi) — arts de la scène, cirque, concerts,
    // installations, ateliers, déambulations, DJ sets, **majoritairement gratuit** →
    // excellent fit La Dérivée / plein-air / famille, en plein centre-ville d'Yverdon
    // (donc 0 km). Le site est un front SvelteKit + back Payload: la page /programme
    // expose un endpoint devalue `/programme/__data.json` propre — chaque événement
    // porte titre, slug, catégorie, booking et une liste de sessions {location,
    // startDate, endDate} en **UTC** (converties DST-aware vers Europe/Zurich). L'édition
    // courante est datée par sa liste de sessions, donc quand une nouvelle édition est
    // publiée la source la capte automatiquement (et retourne 0 event hors saison).
    url: 'https://le-castrum.ch/programme/__data.json',
    baseUrl: 'https://le-castrum.ch',
    eventBase: 'https://le-castrum.ch/programme/',
    kind: 'sveltekit-payload-festival-agenda-yverdon'
  },
  j3l: {
    // Jura & Trois-Lacs (J3L) — agenda régional touristique du Pays des Trois-Lacs
    // (Pays de Neuchâtel, canton du Jura, Bienne-Seeland, Grand Chasseral, Lac de
    // Morat/Estavayer-le-Lac, Nord vaudois). Système MyCity Tourism: la page /agenda
    // embarque une GeoJSON FeatureCollection dans `#list-data` (~1600 manifestations)
    // avec, par événement, coordonnées géo, ville, région, catégorie, description et
    // dateFrom/dateTo — pas de pagination ni de JS à exécuter, tout est en clair.
    // Le canton entier est trop large (task warning « over-broad canton coverage »),
    // donc la source est **géo-restreinte** à deux anneaux à vol d'oiseau autour
    // d'Yverdon (J3L_YVERDON):
    //   1. Anneau général `radiusKm` (30 km): Nord vaudois + rive sud du lac de
    //      Neuchâtel / Broye / Val-de-Travers proches, toutes villes confondues.
    //   2. Anneau lac `lakeshoreRadiusKm` (40 km): étendu jusqu'à Neuchâtel-ville et
    //      son littoral, mais **uniquement** pour les villes de la liste lacustre
    //      `lakeshoreCities` (Neuchâtel, Hauterive, St-Blaise, Cornaux, Cudrefin, Le
    //      Landeron, Marin, littoral NE…). Cela ramène Neuchâtel-ville et les fêtes du
    //      lac (type Street Food Festival) — dans les goûts de Johan (lacustre) — sans
    //      rouvrir l'over-broad: les Montagnes neuchâteloises (La Chaux-de-Fonds, Le
    //      Locle), le Val-de-Ruz et le Jura/Bienne du même anneau 30-40 km restent
    //      exclus car hors allowlist. TASK-233 (2026-09-01): pivot « agrégateurs
    //      d'abord » — neuchateltourisme.ch tourne sur le MÊME backend MyCity Tourism
    //      que j3l (mêmes pages Z10818, assets static.j3l.ch), donc élargir j3l EST
    //      l'intégration de l'agrégateur DMO Neuchâtel Tourisme (pas de source séparée
    //      redondante). Absorbe et remplace l'ancienne source `neuchatelVille`
    //      (Culturoscope, retirée: time out 90 s récurrent — TASK-228). Le dédup
    //      recommendationKey (titre+date+ville) en aval absorbe les recoupements avec
    //      `castrum`/`payerne`/`fribourgTerroir`/`latenium` (Hauterive).
    url: 'https://www.j3l.ch/fr/Z10818/a-faire/manifestations/agenda',
    baseUrl: 'https://www.j3l.ch',
    radiusKm: 30,
    lakeshoreRadiusKm: 40,
    // Villes du littoral neuchâtelois / rive du lac gardées dans l'anneau 30-40 km.
    // Testé sur la longitude vol d'oiseau; volontairement sans La Chaux-de-Fonds / Le
    // Locle / Val-de-Ruz / Valangin (montagnes, hors goût lacustre) qui tombent aussi
    // dans 30-40 km mais restent exclus.
    lakeshoreCities: /neuch[aâ]tel|hauterive|st[- ]?blaise|saint[- ]?blaise|cornaux|cudrefin|le\s?landeron|\bmarin\b|saint[- ]?aubin|bevaix|boudry|colombier|auvernier|cortaillod|b[oô]le|peseux|serri[èe]res|vaumarcus|gorgier|chez[- ]?le[- ]?bart|monruz|la\s?coudre/i,
    kind: 'regional-tourism-geojson-agenda-geoscoped-lakeshore'
  },
  grandsonChateau: {
    // Château de Grandson — agenda propre du château (Place du Château, 1422 Grandson,
    // ~5 km d'Yverdon). Distinct de la source `grandson` (agenda de la COMMUNE de
    // Grandson): ici c'est le programme événementiel du château médiéval lui-même —
    // Fête Médiévale, ateliers enfants (« Mon armoirie à moi »), spectacles jeune public
    // (« La Légende du Chevalier Vert »), visites guidées gratuites mensuelles, Journée
    // des châteaux suisses, concerts dans les caves, cafés scientifiques. Fort ancrage
    // famille / patrimoine / plein-air (esplanade + cour du château) → bon fit La Dérivée.
    // Plateforme: WordPress (thème Tailwind "grandson-theme", Antistatique). La page
    // /agenda/ rend des cartes statiques (grille `grid-cols-[1fr_2fr_1fr]`) portant titre,
    // date FR (jour unique, week-end « X et Y », liste « 12, 16, 19 et 23 », ou range
    // « du X au Y »), horaire « HHhMM - HHhMM », et des tags mêlant catégorie / public
    // (« Dès 8 ans », « Tout public ») / prix (« Gratuit »). Chaque carte lie une page
    // de détail `/agenda/<slug>/` (Yoast JSON-LD description + encart « Informations
    // pratiques » Date/Horaires/Tarifs + lien billetterie/organisateur externe).
    url: 'https://chateau-grandson.ch/agenda/',
    baseUrl: 'https://chateau-grandson.ch',
    kind: 'wordpress-castle-family-heritage-agenda'
  },
  maisonAilleurs: {
    // Maison d'Ailleurs — musée de la science-fiction, de l'utopie et des voyages
    // extraordinaires (Place Pestalozzi 14, Yverdon-les-Bains, ~0 km). Institution
    // familiale phare d'Yverdon avec une vraie programmation « ATELIER KIDS » (BD,
    // création, crea-lab en libre-service l'été), des soirées immersives (Horror Night),
    // vernissages/expos et journées anniversaire familiales → fort ancrage science /
    // culture / découverte pour Andy & famille, distinct de toutes les sources agenda
    // touristiques (n'y figure pas). Plateforme WordPress: le custom post type
    // `activites` est exposé proprement en clair via l'API REST
    // `/wp-json/wp/v2/activites`. Les champs ACF ne passent pas par REST, mais chaque
    // activité porte sa date dans le SLUG (`<titre>-JJ-MM-AAAA`, ou range même mois
    // `<titre>-J1-J2-MM-AAAA`) — anchor déterministe — et le corps HTML porte les lignes
    // structurées date FR / horaire (« 14h-16h », « Départ à 19h30 ») / public (« Enfants
    // dès 8 ans », « Tout public ») / prix (« CHF 20.- par enfant », « Accès libre »).
    // Le corps sert à enrichir horaire/âge/prix; le slug fait foi pour la date.
    url: 'https://ailleurs.ch/wp-json/wp/v2/activites?per_page=100&_fields=slug,link,title,content,type_activites',
    baseUrl: 'https://ailleurs.ch',
    kind: 'wordpress-rest-museum-family-activities-yverdon'
  },
  latenium: {
    // Laténium — Parc et musée d'archéologie de Neuchâtel (Espace Paul Vouga, 2068
    // Hauterive, sur la rive nord du lac de Neuchâtel, ~37 km d'Yverdon). Plus grand
    // musée archéologique de Suisse + parc archéologique en plein air au bord du lac.
    // Vraie programmation famille/plein-air à fort fit: « Dimanche malin » (tous les
    // dimanches, activité créative pour familles, gratuite pour les enfants), « Sous le
    // toit du passé » (visites guidées gratuites mensuelles), visites d'expo, ateliers,
    // spectacles, concerts et grands week-ends gratuits (25 ans, concours de cabanes,
    // food trucks dans le parc) → culture / patrimoine / lac / famille. DISTINCT de
    // `museeYverdon`/`maisonAilleurs` (musées d'Yverdon) et de `neuchatelVille` (agenda
    // Ville de Neuchâtel / Culturoscope, URLs différentes → dédup URL en aval sans
    // collision). Plateforme WordPress + Polylang: le custom post type `event` est exposé
    // en clair via l'API REST `/wp-json/wp/v2/event`, avec un champ top-level `start_date`
    // (`YYYY-MM-DD`, fait foi pour la date) et le corps `content.rendered` qui porte la
    // phrase date+horaire FR (« Dimanche 13 décembre de 14h à 16h30 », « à 11h45 ») + le
    // prix (« visite gratuite », « entrée au musée payante »). `lang=fr` filtre proprement
    // les doublons Polylang (it/en/de) → une seule requête, pas d'enrichissement détail.
    url: 'https://latenium.ch/wp-json/wp/v2/event?per_page=100&lang=fr&_fields=id,slug,link,title,content,excerpt,start_date',
    baseUrl: 'https://latenium.ch',
    kind: 'wordpress-rest-archaeology-museum-family-agenda-neuchatel'
  },
  museeYverdon: {
    // Musée d'Yverdon et région (MY) — musée d'histoire/archéologie régionale logé dans
    // le Château d'Yverdon-les-Bains (Place Pestalozzi 11, ~0 km). Collections du
    // Néolithique à l'époque moderne + antiquités égyptiennes (momie ptolémaïque), centre
    // d'info sur les palafittes UNESCO. Vraie programmation famille: expos adaptées aux
    // enfants, ateliers, visites, et grands rendez-vous gratuits (Journée des châteaux
    // suisses, Nuit des musées). Fort ancrage culture/patrimoine/famille pour Yverdon,
    // DISTINCT de Maison d'Ailleurs (`maisonAilleurs`, musée SF) et de l'agenda culturel
    // touristique (`emoi`/`yverdonVille` listent surtout l'agenda Ville, pas le programme
    // propre du musée). Plateforme: WordPress (thème twentig/Gutenberg, WooCommerce). La
    // page /agenda/ rend des cartes statiques `.event-card` (titre, label date FR sans
    // année « <jour> <date> <mois>, HHhMM-HHhMM », extrait) liant `/event/<slug>/`. Chaque
    // fiche détail porte un encart `.event-infos` structuré (Date/heure, `Lieu:`, `Prix:`)
    // + un corps `.entry-content-main`. Pas de plugin Events Calendar / REST événements —
    // scraping HTML cartes + enrichissement fiche.
    url: 'https://musee-yverdon-region.ch/agenda/',
    baseUrl: 'https://musee-yverdon-region.ch',
    kind: 'wordpress-museum-agenda-yverdon'
  },
  bibliothequeYverdon: {
    // Bibliothèque publique et scolaire d'Yverdon-les-Bains (BPS) — la médiathèque
    // municipale (Rue de la Plaine / Maison des Terreaux, ~0 km d'Yverdon). Vraie
    // programmation jeune public et famille: « Le Coffre à histoires » (heure du conte
    // hebdo, relâche en août + vacances scolaires), lectures/performances, expositions
    // (Égypte), activités hors les murs (Champ-Pittet), cafés-conversation. Fort fit
    // culture/famille/jeune-public, et régulièrement des rendez-vous à La Dérivée (Quai
    // de Nogent) — signal de goût Johan direct. DISTINCT de `emoi`/`yverdonVille` (agenda
    // culturel de la Ville, pas le programme propre de la bibliothèque) et de `museeYverdon`
    // / `maisonAilleurs` (musées). Plateforme: TYPO3 CMS, plugin « news ». La page
    // /activites rend des cartes statiques `div.list-article` portant un `a[title]` vers
    // `/activites/detail/<slug>` — le title attr porte la DATE FR (`DD.MM.YYYY | Titre`
    // jour unique, ou `Du DD.MM(.YYYY)? au DD.MM.YYYY | Titre` range) + la rubrique
    // `.news-list-category` (« Activités jeunes » / « Activités adultes ») + un extrait
    // `[itemprop=description]`. Les fiches détail portent le corps `[itemprop=articleBody]`
    // avec horaire/prix/lieu en texte libre (« Dimanche 15 août / 19h00 / Gratuit », « Aura
    // lieu à La Dérivée »). Les items evergreen sans date concrète (heure du conte) sont
    // proprement ignorés.
    url: 'https://bibliotheque.yverdon.ch/activites',
    baseUrl: 'https://bibliotheque.yverdon.ch',
    kind: 'typo3-news-library-agenda-yverdon'
  },
  cacy: {
    // CACY — Centre d'art contemporain d'Yverdon-les-Bains (Place Pestalozzi, dans
    // l'Hôtel de Ville, ~0 km d'Yverdon). Institution culturelle permanente de la Ville
    // (membre de l'association Patrimoine Vivant avec Maison d'Ailleurs, Musée d'Yverdon,
    // MuMode, Pro Natura, co-organisatrice de la Nuit des musées). Programmation famille /
    // grand public à fort fit goût Johan: vernissages et finissages GRATUITS, visites
    // commentées, visites « hors les murs » et EN PLEIN AIR de l'art dans l'espace public,
    // ateliers, entrée libre systématique. DISTINCT de `museeYverdon` (musée d'histoire),
    // `maisonAilleurs` (musée SF) et de l'agenda culturel touristique (`emoi`/`yverdonVille`
    // listent l'agenda Ville, pas le programme propre du CACY) — la dédup URL + clé de
    // recommandation en aval absorbe tout recouvrement éventuel avec `emoi`. Plateforme:
    // TYPO3 CMS + plugin `news` (tx_news), même famille que `bibliothequeYverdon` /
    // `neuchatelVille`. La page /agenda rend des cartes `div.news.list-article` portant un
    // `a[title]` (= titre de l'événement) vers `/agenda/detail?tx_news_pi1[news]=<id>` et un
    // `[itemprop=description]` (= ligne date FR + lieu, ex. « Jeudi 17 septembre à 18h |
    // DÉPART DU CACY »). Chaque fiche détail porte `h1[itemprop=headline]`, le même
    // teaser-text daté, et un corps `[itemprop=articleBody]` (description libre + « Entrée
    // libre »). Pas d'année dans les dates FR → année inférée (rollover si la date tombe
    // trop loin dans le passé). Scraping HTML cartes + enrichissement fiche.
    url: 'https://www.centre-art-yverdon.ch/agenda',
    baseUrl: 'https://www.centre-art-yverdon.ch',
    kind: 'typo3-news-contemporary-art-centre-agenda-yverdon'
  },
  laMarive: {
    // La Marive — grande salle de spectacles / centre de congrès d'Yverdon-les-Bains
    // (au bord du lac, Quai de Nogent, ~1 km du centre → 0 km distance Yverdon).
    // Programmation grand public à fort fit famille : spectacles, concerts, théâtre,
    // danse (ballets « Le Lac des Cygnes »), cirque, humour, illusion « dès 6 ans »,
    // souvent « GRATUIT pour les moins de 7 ans ». DISTINCT de `cacy` (art contemporain),
    // `theatreBennoBesson` / `echandole` (autres scènes yverdonnoises) et de l'agenda Ville
    // (`emoi` / `yverdonVille` listent l'agenda touristique, pas le programme propre de la
    // salle) — dédup URL + clé de recommandation en aval absorbent tout recouvrement.
    // Plateforme : TYPO3 CMS + plugin `news` (tx_news), MÊME famille que `cacy` /
    // `bibliothequeYverdon` / `neuchatelVille` → réutilisation du pattern. La page
    // /manifestations rend des cartes `div.gym-list-item` avec `.gym-list-cat` (catégorie),
    // `.gym-list-date` (date `DD-MM-YYYY`, ANNÉE présente → pas d'inférence), un `h2 > a`
    // (titre + lien `/manifestations/manifestations-details?tx_news_pi1[news]=<id>`). La fiche
    // détail porte un bloc `.gym-single-additional-info` (« Date : DD.MM.YYYY au DD.MM.YYYY
    // Horaire : HH:MM ») + un `.gym-single-date` (description libre : durée, âge conseillé,
    // gratuité enfants). Scraping HTML cartes + enrichissement fiche pour l'heure et l'âge.
    url: 'https://lamarive.ch/manifestations',
    baseUrl: 'https://lamarive.ch',
    kind: 'typo3-news-spectacle-venue-agenda-yverdon'
  },
  vaudTourisme: {
    // Vaud.ch — agenda officiel des manifestations du Canton de Vaud (Vaud
    // Promotion / SIT touristique cantonal). AGRÉGATEUR À HAUT RENDEMENT (priorité
    // stratégique TASK-233 : colonne vertébrale plutôt que sites de village) : ~1460
    // manifestations couvrant d'un coup des centaines d'organisateurs (festivals,
    // marchés, terroir/caves, expos, spectacles, fêtes) — exactement le type de
    // signal La Dérivée / famille / plein-air recherché.
    // Backend : WordPress + widget carto (localhub.ch). Deux endpoints admin-ajax
    // publics (POST) sur `ajaxUrl` :
    //   • `fetch_events_map` → JSON {data.items:[{id:"<ulid>-0", title, category,
    //     lat, lng, slug, image}]} pour TOUTES les manifestations (coordonnées →
    //     géo-restriction fiable). Pas de date dans ce flux.
    //   • `search_events` (data_type=events, version_2, start/end=YYYY-MM-DD,
    //     posts_limit, lang=fr) → JSON {content:"<cartes HTML>", total} filtré par
    //     PLAGE DE DATES. Les cartes portent data-id (= ulid sans suffixe), titre
    //     (h3), catégorie (.event-cat), lieu/DMO (.location) et l'URL de fiche FR
    //     `/tourisme/tous-les-evenements/<slug>`. Pas de date explicite sur la carte,
    //     mais le filtre start=end=jour est EXACT (vérifié : lun 12, w-e 176, etc.).
    // Stratégie d'extraction : (1) charger l'index carto une fois pour les coords ;
    // (2) interroger `search_events` jour par jour sur un horizon borné → reconstituer
    // la date exacte de chaque manifestation ; (3) fusionner les jours contigus d'un
    // même id en une plage {startDate,endDate} ; (4) jointure sur l'id → géo-restriction
    // haversine autour d'Yverdon. Le canton est trop large (Lausanne ~29 km inonderait
    // le pool de ~500 spectacles), donc rayon 25 km : couvre Nord vaudois + Broye +
    // bord Vallée de Joux (Payerne 23, Vallorbe 22, Estavayer 17, Orbe/Grandson/
    // Yvonand/Sainte-Croix/Échallens) et exclut Lausanne/Morges/Montreux. Niveau date
    // (pas d'heure/prix au listing, comme `j3l`/`avenches`).
    ajaxUrl: 'https://www.vaud.ch/wp/wp-admin/admin-ajax.php',
    referer: 'https://www.vaud.ch/tourisme/tous-les-evenements/',
    baseUrl: 'https://www.vaud.ch',
    radiusKm: 25,
    horizonDays: 21,
    kind: 'official-canton-vaud-tourism-events-aggregator'
  },
  terreNature: {
    // Terre&Nature — hebdomadaire romand (fondé 1898) « agriculture, nature, terroir,
    // jardin et loisirs verts ». Son agenda est un AGRÉGATEUR ROMAND CURATÉ, retenu
    // au titre de la priorité stratégique TASK-233 (agrégateurs d'abord), et surtout
    // le plus proche du SIGNAL DE GOÛT de Johan (La Dérivée / terroir / plein air) :
    // marchés bio & artisanat, fêtes de village et du terroir, gratiferia, bains de
    // forêt, labyrinthes de maïs, sentiers gourmands, expos nature — c'est-à-dire la
    // veine que les agendas DMO (`vaudTourisme`, `j3l`, `fribourgTerroir`) noient
    // dans les spectacles et que les agendas communaux ne voient qu'à l'échelle d'un
    // village. Volume modeste (~37 fiches roulantes) mais très haut rapport signal/bruit.
    // Backend : WordPress 6.9 exposant publiquement le CPT `agenda` en REST
    // (`/wp-json/wp/v2/agenda`, taxonomie `themes-agenda`). L'index REST donne
    // id/slug/link/title/excerpt mais PAS la date ni le lieu (champs ACF non exposés,
    // `acf: []`) → la fiche HTML est la source d'autorité :
    //   • ligne de date  : `.text-tn-dark-green` avant le `<h1>`
    //     (« Du mardi 22 au dimanche 27 septembre 2026 »)
    //   • ligne de lieu  : `.text-tn-dark-green` après le `<h1>` (« Orbe (VD) »)
    //   • corps `.wysiwyg` : paragraphe « infos pratiques » (horaire, tarif/gratuité)
    //     et liens « Plus de renseignements » vers le site de l'organisateur.
    // Géo : la fiche ne donne qu'une commune + un canton (pas de coordonnées), donc
    // le scoping passe par le gazetteer `LOCATION_KM_FROM_YVERDON` (rayon 45 km =
    // palier « day-trip raisonnable » du scoring aval, le corpus étant trop petit
    // pour justifier 25 km) ; une commune inconnue n'est gardée que si son canton est
    // limitrophe (VD/FR/NE) — VS/GE/JU/BE sont écartés d'office.
    // robots.txt : aucune interdiction IA (bloc « Contexte IA » explicite), mais
    // `Crawl-delay: 5` → lecture des fiches par petits lots espacés.
    url: 'https://www.terrenature.ch/agenda/',
    apiUrl: 'https://www.terrenature.ch/wp-json/wp/v2/agenda',
    baseUrl: 'https://www.terrenature.ch',
    radiusKm: 45,
    nearCantons: ['VD', 'FR', 'NE'],
    maxDetails: 45,
    detailBatchSize: 3,
    detailPauseMs: 500,
    kind: 'romandie-nature-terroir-curated-agenda-aggregator'
  },
  neuchatelVinsTerroir: {
    // Neuchâtel Vins et Terroir (NVT) — interprofession cantonale vins & terroir
    // (Cernier). Son agenda est l'AGRÉGATEUR du vignoble neuchâtelois : Caves
    // Ouvertes neuchâteloises (« de Vaumarcus au Landeron », ~40 domaines), Fête des
    // Vendanges, Marché du terroir au Mycorama (poney/ateliers enfants, entrée
    // libre), Grande torrée de Chaumont, dégustations Non Filtré / Œil de Perdrix.
    // Fit « caves ouvertes / terroir » explicite de Johan, et la rive nord du lac que
    // `ovv` (vignoble VAUDOIS) ne voit pas. Volume faible (~15 fiches) mais signal fort.
    // Backend : WordPress 7 + FacetWP. Le CPT `event` est exposé en REST mais SANS
    // date ni lieu (`acf: []`) → la page `/agenda/` est la source d'autorité : une
    // seule page (FacetWP `total_pages: 1`, événements à venir uniquement), une carte
    // `.grid-item` par événement avec ligne de date, `<h4>` titre, corps Gutenberg,
    // lieu à côté de l'icône `fa-map-marker`, et le lien de fiche
    // `/evenement/<slug>/` présent dans un <a> COMMENTÉ (la fiche répond bien en 200).
    // Pas de fetch de fiche nécessaire. robots.txt : `Allow: /`, aucune règle IA.
    url: 'https://neuchatel-vins-terroir.ch/agenda/',
    baseUrl: 'https://neuchatel-vins-terroir.ch',
    // 48 km (et non les 45 de terreNature) : le Littoral + Val-de-Ruz (Cernier,
    // Chaumont ~46-47 km) tiennent dedans ; Rolle (50), Le Landeron (50), La
    // Chaux-de-Fonds (62), Bulle (75) en sont exclus. Les Caves Ouvertes, annoncées
    // « dans tout le canton », sont gardées à part (voir neuchatelVinsTerroirPlace).
    radiusKm: 48,
    kind: 'neuchatel-wine-terroir-interprofession-agenda'
  },
  lucens: {
    // Commune de Lucens (Broye-Vully / Jorat, ~20 km d'Yverdon) — agenda « Evènements » de la
    // commune : société de développement (expo art & peinture, marchés locaux), harmonie
    // (concerts de Sainte-Cécile, loto), gym, ateliers, soirées villageoises. Fit village/terroir
    // modéré (la majorité des items sont des soirées de sociétés locales ; les déchets / poste
    // mobile sont écartés). Plateforme : CMS **Quicksite** (generator `CMS - Quicksite`, utilisé par
    // de nombreuses communes vaudoises — motif réutilisable pour d'autres communes, p. ex. Oron
    // utilise sa variante Elasticsearch, non couverte ici). La page `/agenda?dtmFrom=JJ.MM.AAAA&
    // dtmTo=JJ.MM.AAAA` rend des cartes `div.card-style2` (lien `/N<id>/<slug>.html`, deux
    // `.date-holder` jour+mois abrégé+année = début/fin, `h3.card-title`, résumé) avec un bouton
    // « Afficher plus » qui charge les pages suivantes via
    // `/qsPortal/Ajax/get.asp?Ajax=getnode&NoLimitPage=1&N=<node>&page=<n>&dtmFrom=…&dtmTo=…`
    // (`data-pagecount` = nombre de pages, `lngCurrentNodeFK` = node). Les fiches détail portent
    // `abbr.dtstart[title=AAAA-MM-JJ]` / `abbr.dtend[title]`, `.strPlace .location`,
    // `.memDescription` (+ `.memXmlArticle`, souvent des affiches PNG sans texte).
    url: 'https://www.lucens.ch/agenda',
    baseUrl: 'https://www.lucens.ch',
    kind: 'quicksite-commune-agenda-lucens'
  },
  romainmotier: {
    // Commune de Romainmôtier-Envy (Jura vaudois / Vallon du Nozon, ~20 km d'Yverdon) — agenda
    // « Actualité & manifestations » du site communal. Fit terroir/village fort : **Les Sonnailles**
    // (foire populaire automnale, 80+ exposants, monde campanaire, musique, animations), Repair
    // Café du Vallon du Nozon (objets, jouets, vélos — familles), distribution des sapins de Noël
    // sur la place du Bourg (vin chaud, friandises). Site WordPress (robots.txt : `Crawl-delay: 10`
    // → un seul GET par run, aucune fiche détail). Toute la page `/actualite-manifestations/agenda/`
    // est un accordéon `ul.accordion > li.item#post-<id>` : `span.date` « JJ.MM.AAAA » ou
    // « JJ.MM.AAAA – JJ.MM.AAAA », `h4` titre, `span.city`, puis `.dropdown` = description complète
    // (l'heure n'existe que dans le texte libre : « dès 10h30 »). Pas d'URL par événement → URL
    // stable `…/agenda/#post-<id>`. Le filtre de dates du formulaire (aujourd'hui → +3 mois) n'est pas
    // appliqué côté serveur : les événements 2027-2028 (Sonnailles) sont bien présents.
    // Écartés : fermetures du bureau communal, après-midi des aînés (PDF), séances du Conseil.
    url: 'https://romainmotier.ch/actualite-manifestations/agenda/',
    baseUrl: 'https://romainmotier.ch',
    kind: 'wordpress-accordion-commune-agenda-romainmotier'
  },
  oron: {
    // Commune d'Oron (Palézieux, Oron-la-Ville, Ecoteaux, Maracon, Les Tavernes… ~40 km d'Yverdon) —
    // agenda « Evènements » communal : concerts de Noël (chœurs), soirées annuelles de sociétés,
    // repas partage / après-midis des aînés, conférences, loto. Fit village modéré ; ~3/4 des
    // items viennent des clubs seniors Fil d'Argent / Palme d'Or (écartés, hors cible enfants), ainsi que les
    // placeholders « à préciser / à définir » et les assemblées générales.
    // CMS **Quicksite** variante Elasticsearch : la page `/agenda` ne contient aucune carte statique,
    // le JS `/coreapi/elasticsearch/projects/oron25/assets/js/elasticsearch.js` appelle en **GET**
    // `/coreapi/elasticsearch/projects/oron25/event/search?q=&elasticsearchNode=18&
    // elasticsearchPagesize=100&elasticsearchNodetype=71&elasticsearchSort=date_asc&
    // elasticsearchView=event` (les clés = `$.param($context.data())`, donc camelCase ; en POST → 405,
    // avec des clés `node=…` → « Veuillez saisir un critère »). Fragment HTML : cartes `div.card`
    // (`data-qsedit-editnode=<id>`, jour + mois en lettres SANS année, `a[title]` → `https://www.oron.ch/n<id>`,
    // `<p>` organisateur, `.card-footer` « Village - Salle »). L'année manque partout : on la lit dans
    // l'iCal `/coreapi/events/ical/<id>/x` (`DTSTART;VALUE=DATE:AAAAMMJJ`). La fiche `/n<id>` (301 →
    // `/N<id>/<slug>.html`) apporte l'heure (`fa-clock` : « 17h00 - 19h00 », « dès 14h00 »), le mail,
    // le site web. robots.txt : seul `/qsPortal/Home.asp?C=18` est interdit (pas coreapi, pas /agenda).
    url: 'https://www.oron.ch/agenda',
    baseUrl: 'https://www.oron.ch',
    kind: 'quicksite-elasticsearch-commune-agenda-oron'
  },
  explorit: {
    // EXPLORiT — centre de loisirs et de découvertes pour enfants d'Yverdon-les-Bains (Y-Parc,
    // Avenue des Découvertes 1, ~0 km) : Kindercity (jeux 0-8 ans), Sciencity, Cinestudio (5
    // salles), Kids Club (camps de vacances 4-12 ans), La Fabrica STEAM, restaurants, marchés
    // de Noël/Nouvel An familiaux. Fit très fort pour Lennon (4 ans) et Andy : les camps de
    // vacances (relâches / Pâques / été / automne, CHF 95.–/jour) et les fêtes familiales n'étaient
    // relayés par aucune autre source (seul le marché de Noël ressortait via `yverdon`).
    // Site WordPress + billetterie **Ticketack** (robots.txt `Allow: /`). Deux pages :
    // (1) `/evenements-a-explorit/` → cartes `.tkt_program_event` (chaque carte est rendue
    // plusieurs fois pour les carrousels → dédup par URL `/events/<slug>/`) avec `.date`
    // (« Le 13 décembre 2026 10:00 », « Du 3 décembre 2026 20:30 » = première séance d'une série),
    // `.title`, `.free-text-1 .text`; la fiche détail `/events/<slug>/` porte `.synopsis .text`
    // (programme, « de 10h à 18h », tarifs). (2) `/kidsclub/camps-vacances-yverdon/` → texte libre
    // « Dates des camps : Relâches : du lundi 8 au 12 février 2027 Pâques : … Eté : … Automne : … »,
    // prix par jour / semaine, horaires, âge 4-12 ans → un événement multi-jours par période.
    // Les événements adultes (Ladies Night, humour) restent dans la source : le scoring tranche.
    url: 'https://explorit.ch/evenements-a-explorit/',
    campsUrl: 'https://explorit.ch/kidsclub/camps-vacances-yverdon/',
    kind: 'ticketack-family-leisure-centre-yverdon'
  },
  lanterneMagique: {
    // La Lanterne Magique (club d'Yverdon, enfants 6-12 ans) + La Petite Lanterne (4-6 ans) —
    // ciné-clubs pour enfants au Cinéma Bel-Air (Place Bel-Air 6, Yverdon, ~0 km). DEMANDE
    // EXPLICITE de Johan (2026-10-28) : fit très fort pour Lennon (4 ans) et Andy. Deux sites
    // WordPress statiques, aucune API : (1) `lanterne-magique.org/clubs/yverdon-les-bains/`
    // porte l'horaire du club (« mercredi : 13:30/15:30 »), la liste COMPLÈTE des 8 séances
    // de la saison (`li.liste_dates`, une icône `audio-description` par séance adaptée), le
    // film de la PROCHAINE séance seulement (`Prochaine séance` → titre + date) et le tarif
    // (abonnement CHF 40.– les 8 séances) ; (2) `petitelanterne.org/cinemas/yverdon-les-bains/`
    // liste les « prochaines projections » (`article.seance-*` : `<date>` jour/mois/année HH:MM,
    // `<h3>Séance <thème></h3>`, sous-titre, lien billetterie) + tarifs CHF 10.–/5.– et portes
    // 10h30. Une occurrence par date. DISTINCT des agendas touristiques (aucun ne relaie le
    // ciné-club) ; la dédup URL/clé de recommandation en aval absorbe tout recouvrement avec
    // `leProgrammeVaudKids`. Les séances Lanterne Magique non annoncées n'ont pas de film :
    // titre générique (le film n'est publié qu'à l'approche de la séance).
    url: 'https://www.lanterne-magique.org/clubs/yverdon-les-bains/',
    petiteUrl: 'https://www.petitelanterne.org/cinemas/yverdon-les-bains/',
    baseUrl: 'https://www.lanterne-magique.org',
    kind: 'cinema-kids-club-lanterne-magique-yverdon'
  },
  sunsetJazz: {
    // Festival « Sunset Jazz » d'Estavayer-le-Lac (Broye / Lac de Neuchâtel,
    // ~22 km d'Yverdon) : jazz de rue estival dans le Bourg médiéval, organisé
    // par le Comité de cafetiers-restaurateurs du Bourg avec la Commune —
    // 2 soirées + une matinée, 5 lieux emblématiques (rues et places de la
    // vieille ville), 8 groupes, concerts plein air, ambiance festive et
    // conviviale, accès libre. Fort fit famille / plein-air / La Dérivée.
    // Saisonnier (été) : la page programme est réutilisée d'une édition à
    // l'autre, l'intérêt est de capter les prochaines éditions. DISTINCT de
    // `fribourgTerroir` (agenda DMO cantonal) : c'est la page programme propre
    // de la Commune (`estavayer.ch`, TYPO3) qui porte le détail heure/lieu/
    // groupe par jour. Structure statique : section <h1>Programmation</h1>, une
    // colonne `.col-md-4` par jour avec un <h3>Jour DD mois AAAA</h3> et un
    // accordéon dont chaque `.accordion-item` porte le lieu (bouton) et le
    // créneau « HH:MM - HH:MM: Artiste » (corps). Une requête HTML, pas d'API.
    url: 'https://www.estavayer.ch/culture-loisirs-sports/manifestations/programmation-sunset-jazz',
    baseUrl: 'https://www.estavayer.ch',
    kind: 'typo3-static-festival-programme-estavayer'
  },
  chateauLaSarraz: {
    // Château de La Sarraz (La Sarraz, Jura-Nord vaudois, ~15 km d'Yverdon) :
    // château médiéval habité + Musée du Cheval, propre programmation culturelle
    // et familiale au coeur du bourg — concerts « Jeudis du Château » (cour /
    // plein-air estival), Schumanniade, Salon du terroir (Balthazar Festival),
    // fête médiévale, ateliers/visites patrimoine. Fort fit famille / patrimoine
    // / plein-air / terroir (signal de goût Johan). DISTINCT de tout : aucune
    // source existante ne relaie l'agenda propre du château. Plateforme : WordPress
    // + plugin « The Events Calendar » (Tribe) qui expose une API REST publique
    // renvoyant tout en JSON structuré (titre, dates locales Europe/Zurich via
    // *_date_details, all_day, venue.city, cost_details, description HTML,
    // categories/tags) — une requête, pas de scraping HTML ni d'enrichissement.
    url: 'https://chateau-lasarraz.ch/events/',
    apiUrl: 'https://chateau-lasarraz.ch/wp-json/tribe/events/v1/events',
    baseUrl: 'https://chateau-lasarraz.ch',
    kind: 'wordpress-the-events-calendar-rest-chateau-lasarraz'
  },
  pomy: {
    // Commune de Pomy (village du Nord vaudois, ~4 km d'Yverdon, sur le coteau
    // au sud-est de la ville) : agenda communal des manifestations publiques —
    // fête de la pomme de la Fanfare, marché de Noël, repas intergénérationnel,
    // week-end du Jeûne de la Jeunesse, soirées de gym, + votations/élections.
    // Bon fit village / famille / terroir (signal de goût Johan), commune encore
    // NON couverte (distincte de chavornay/champvent/grandson/orbe). Plateforme :
    // WordPress + « The Events Calendar » (Tribe) qui expose l'API REST publique
    // /wp-json/tribe/events/v1/events (même pattern que chateauLaSarraz). Le
    // calendrier brut est saturé de réservations de salles et d'entraînements de
    // clubs (salle-polyvalente, réservations-poméranne, salle-du-levant), donc on
    // scope STRICTEMENT à la catégorie « autres-evenements » = vraies
    // manifestations publiques du village.
    url: 'https://pomy.ch/evenements/',
    apiUrl: 'https://pomy.ch/wp-json/tribe/events/v1/events',
    baseUrl: 'https://pomy.ch',
    category: 'autres-evenements',
    kind: 'wordpress-the-events-calendar-rest-pomy'
  },
  chamblon: {
    // Commune de Chamblon (village du Nord vaudois, ~4 km d'Yverdon, sur la
    // colline à l'ouest de la ville) : agenda communal des manifestations —
    // séances du Conseil général, sortie des aînés, fêtes/manifestations du
    // village. Commune encore NON couverte (distincte de pomy/chavornay/
    // champvent/grandson/orbe). Plateforme : WordPress + « The Events Calendar »
    // (Tribe) exposant l'API REST publique /wp-json/tribe/events/v1/events (même
    // pattern que chateauLaSarraz/pomy). Calendrier léger (pas de saturation de
    // réservations de salles comme Pomy) et sans taxonomie catégories → on prend
    // tout l'agenda à venir sans scoping de catégorie. venue est un tableau vide
    // quand absent → ville par défaut Chamblon.
    url: 'https://chamblon.ch/events/',
    apiUrl: 'https://chamblon.ch/wp-json/tribe/events/v1/events',
    baseUrl: 'https://chamblon.ch',
    kind: 'wordpress-the-events-calendar-rest-chamblon'
  },
  mathod: {
    // Commune de Mathod (village viticole/agricole du Nord vaudois, ~8 km au
    // sud-ouest d'Yverdon, sur la plaine de l'Orbe entre Yverdon et Orbe) :
    // agenda communal des manifestations — fêtes de village (ex. « Fête de
    // l'Eglise de Mathod »), séances officielles, votations. Commune encore
    // NON couverte (distincte de pomy/chamblon/chavornay/champvent/grandson/
    // orbe). Plateforme : WordPress + « The Events Calendar » (Tribe) exposant
    // l'API REST publique /wp-json/tribe/events/v1/events (même pattern que
    // chateauLaSarraz/pomy/chamblon, en www.). Calendrier léger → on prend tout
    // l'agenda à venir sans scoping de catégorie (les events publics sont taggés
    // « Officiel » comme la fête de l'église). venue est un objet Tribe (sans
    // city ici) → ville par défaut Mathod.
    url: 'https://www.mathod.ch/events/',
    apiUrl: 'https://www.mathod.ch/wp-json/tribe/events/v1/events',
    baseUrl: 'https://www.mathod.ch',
    kind: 'wordpress-the-events-calendar-rest-mathod'
  },
  cossonay: {
    // Commune de Cossonay (chef-lieu du district du Gros-de-Vaud, ~24 km au sud
    // d'Yverdon, sur la colline dominant la plaine de la Venoge, reliée par le
    // funiculaire depuis la gare CFF) : agenda communal des manifestations —
    // fêtes de village en Vieille-Ville (CossGrill, Fête du 1er août à Allens),
    // marchés, vide-greniers, ciné plein-air (TCS Ciné drive-in), portes ouvertes
    // de jardins, soirées jeux. Bon fit famille / terroir / plein-air estival.
    // Commune encore NON couverte (distincte de la-sarraz/chavornay/orbe/echallens).
    // Plateforme : Joomla + composant « JEvents » — PAS d'API REST propre (l'export
    // ICS renvoie 403/500), mais l'agenda est rendu côté serveur : les pages
    // /agenda/month.calendar/YYYY/MM/DD/- listent des liens de fiche
    // /agenda/icalrepeat.detail/YYYY/MM/DD/<id>/-/<slug> (la DATE de l'occurrence
    // est dans l'URL, fiable), et chaque fiche expose `.jev_evdt_title`,
    // `.jev_evdt_summary` (« Jour DD Mois YYYY, HH:MM - HH:MM »), `.jev_evdt_location`
    // (« Lieu <adresse> ») et `.jev_evdt_desc`. JEvents éclate les événements
    // multi-jours en une fiche par jour → chaque occurrence est un event daté.
    // Ville par défaut Cossonay (agenda mono-commune, hameaux inclus).
    url: 'https://www.cossonay.ch/agenda/',
    baseUrl: 'https://www.cossonay.ch',
    monthUrl: 'https://www.cossonay.ch/agenda/month.calendar',
    kind: 'joomla-jevents-cossonay-communal-agenda'
  },
  fontaines: {
    // Commune de Fontaines-sur-Grandson (village viticole/agricole du Nord vaudois,
    // ~7 km au nord-ouest d'Yverdon, sur le coteau au-dessus de Grandson) : agenda
    // communal des manifestations — fêtes de village récurrentes (Potirons en fête
    // fin octobre, St-Nicolas début décembre) → bon fit famille / terroir. Commune
    // encore NON couverte et DISTINCTE de la commune de Grandson (source `grandson`).
    // Plateforme : Joomla + composant « JEvents », comme Cossonay, mais monté sous
    // /index.php/calendrier/ (month.calendar + icalrepeat.detail). Pas d'API REST ;
    // l'agenda est rendu côté serveur et la DATE de l'occurrence est dans l'URL de la
    // fiche → réutilise le pattern JEvents générique (extractCossonayListings +
    // parseJEventsDetail). Fiches minimalistes (titre + date), ville par défaut
    // Fontaines-sur-Grandson.
    url: 'https://www.fontaines-sur-grandson.ch/index.php/calendrier/list.events/-',
    baseUrl: 'https://www.fontaines-sur-grandson.ch',
    monthUrl: 'https://www.fontaines-sur-grandson.ch/index.php/calendrier/month.calendar',
    kind: 'joomla-jevents-fontaines-communal-agenda'
  },
  valDeTravers: {
    // Val-de-Travers — agenda régional « vallon.info » (Neuchâtel, ~19-26 km d'Yverdon
    // côté Val-de-Travers : Môtiers, Fleurier, Couvet, Travers, Noiraigue, Boveresse,
    // Buttes…). Pays de l'Absinthe, vallon jurassien : festivals, marchés terroir, fêtes
    // de village, expos plein-air (Art'Môtiers), nature (Ferme Robert / Creux du Van),
    // vraie programmation famille (« Boom pour les enfants », Nuit de la Chauve-souris) →
    // bon fit La Dérivée / plein-air / terroir. DISTINCT de `j3l` (rayon géo-scopé 30 km
    // autour d'Yverdon qui n'atteint que les villages VdT les plus proches et exclut le
    // fond du vallon) : vallon.info est l'agenda propre et exhaustif du Val-de-Travers.
    // Plateforme WordPress + plugin EventON : la page /agenda/ embarque, par événement,
    // un box `.eventon_list_event` avec `data-time="startUnix-endUnix"` (epoch s, DST-aware
    // via iwebTimestampToZurichIso) + un schema.org Event (JSON-LD name/description/
    // startDate/image) + la localisation (`data-location_name`/`data-location_address`
    // avec NPA+village). L'agenda est saturé de séances de cinéma (Colisée, un seul id
    // répété) et de matchs de foot de ligue (FC Val-de-Travers) : on écarte le cinéma
    // (URL/lieu) et on filtre les types via l'API REST publique wp/v2/ajde_events
    // (event_type 1275=cinéma, 78=sports) pour ne garder que les vraies manifestations
    // famille/culture/terroir. Fenêtre = mois courant + événements en cours (multi-jours),
    // rafraîchie à chaque run.
    url: 'https://vallon.info/agenda/',
    apiUrl: 'https://vallon.info/wp-json/wp/v2/ajde_events',
    baseUrl: 'https://vallon.info',
    kind: 'wordpress-eventon-valdetravers-regional-agenda'
  },
  vaudfamille: {
    // Vaudfamille — « le site des familles dans le canton de Vaud » : agenda
    // familial cantonal (spectacles, ateliers, expos, fermes, contes, sorties
    // nature) avec, chose rare parmi nos sources, une VRAIE évidence d'âge par
    // événement (label `.dphage` : « 4 - 10 ans », « dès 6 ans », « Tout public »).
    // Distinct des DMO/communes : agenda éditorialisé famille, souvent des lieux/
    // activités non relayés ailleurs. Portail qsPortal (QuickSite) : la page
    // /N600040/agenda-spectacles-loisirs-trocs.html est un formulaire GET
    // (dtmFrom/dtmTo en DD.MM.YYYY + `search=Rechercher`) qui rend côté serveur
    // des cartes `.list-item` (href fiche, `.dphage` âge, `abbr.date-from|date-to`
    // en YYYY-MM-DD date-level, `.summary` titre, `p>small` lieu-nom, `.location`
    // « Ville - détail »), paginées via `Page_0`. L'agenda est CANTONAL (~1000
    // events, surtout Lausanne/Riviera/Genève) → on GÉO-SCOPE côté scraper au
    // rayon Nord vaudois/Broye/Gros-de-Vaud (estimateDistanceKm <= 35 km) et on
    // borne fenêtre + pages ; les lieux hors table de distances sont écartés
    // (gap documenté). Dates date-level sans heure (heure/prix éventuels sur la
    // fiche, laissés à la couche d'enrichissement conditionnel en aval).
    url: 'https://www.vaudfamille.ch/N600040/agenda-spectacles-loisirs-trocs.html',
    baseUrl: 'https://www.vaudfamille.ch',
    kind: 'qsportal-vaud-family-agenda'
  },
  manualJohan: {
    url: 'manual://johan/kids-activities',
    kind: 'local-human-curated-source',
    dataFile: 'data/manual-events.json'
  },
  prioritizedTheatreCandidates: {
    url: 'file://data/source-candidates.json',
    kind: 'local-prioritized-source-candidates'
  }
};

const TAG_FR = {
  animals: 'animaux', nature: 'nature', outdoor: 'plein air', walk: 'balade', discovery: 'découverte',
  culture: 'culture', indoor: 'intérieur', science: 'science', food: 'food/cuisine', cosy: 'cosy',
  sport: 'sport', water: 'eau', mountain: 'montagne'
};

function clean(s = '') { return String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }
function stripLead(s = '') { return clean(s).replace(/^>\s*/, ''); }
function htmlToText(html = '') { return clean(cheerio.load(`<main>${html || ''}</main>`)('main').text()); }
function sha(s) { return crypto.createHash('sha1').update(s).digest('hex').slice(0, 12); }
function canonicalUrl(href, base) { try { return new URL(href, base).toString().replace(/#.*$/, ''); } catch { return ''; } }
function uniqBy(arr, keyFn) { const seen = new Set(); return arr.filter(x => { const k = keyFn(x); if (seen.has(k)) return false; seen.add(k); return true; }); }

async function fetchHtml(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'user-agent': 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)' } });
    if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

const MONTHS = {
  janvier: '01', janv: '01', février: '02', fevrier: '02', févr: '02', fevr: '02', mars: '03', avril: '04', avr: '04', mai: '05', juin: '06',
  juillet: '07', juil: '07', août: '08', aout: '08', septembre: '09', sept: '09', sep: '09', octobre: '10', oct: '10', novembre: '11', nov: '11', décembre: '12', decembre: '12', déc: '12', dec: '12'
};
const MONTH_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');

function parseFrenchDate(text, fallbackYear = new Date().getFullYear()) {
  const t = clean(text).toLowerCase();
  const m = t.match(new RegExp(`(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)?\\s*(\\d{1,2})\\s+(${MONTH_RE})\\.?(?:\\s+(\\d{4}))?`, 'i'));
  if (!m) return null;
  const day = m[1].padStart(2, '0');
  const month = MONTHS[m[2].toLowerCase()];
  const year = m[3] || String(fallbackYear);
  return `${year}-${month}-${day}`;
}

function parseNumericDate(text, fallbackYear = new Date().getFullYear()) {
  const m = clean(text).match(/(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?/);
  if (!m) return null;
  let y = m[3] || String(fallbackYear); if (y.length === 2) y = `20${y}`;
  return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

function parseTime(text, date = '') {
  const m = clean(text).match(/(?:^|\D)(\d{1,2})\s*h(?:\s*(\d{2}))?/i);
  if (!m) return null;
  const hour = Number(m[1]);
  if (hour > 23) return null;
  return `${m[1].padStart(2, '0')}:${(m[2] || '00').padStart(2, '0')}:00${zurichOffsetForDate(date)}`;
}

function isoDate(date, timeText = '') {
  if (!date) return null;
  const time = parseTime(timeText, String(date).slice(0, 10));
  return time ? `${date}T${time}` : date;
}

function parseInfomaniakDateRange(text, fallbackYear = new Date().getFullYear()) {
  const t = clean(text).toLowerCase();
  const range = t.match(/du\s+(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)?\s*(\d{1,2})\s*(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)?\s+au\s+(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)?\s*(\d{1,2})\s+(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)(?:\s+(\d{4}))?/i);
  if (range) {
    const year = range[5] || String(fallbackYear);
    const startMonth = MONTHS[range[2] || range[4]];
    const endMonth = MONTHS[range[4]];
    const startDate = isoDate(`${year}-${startMonth}-${range[1].padStart(2, '0')}`, text);
    const endDate = `${year}-${endMonth}-${range[3].padStart(2, '0')}`;
    return { startDate, endDate };
  }
  const single = parseFrenchDate(t, fallbackYear);
  return { startDate: isoDate(single, text), endDate: null };
}

function nextWeekendWindow(now = new Date()) {
  // Use local-ish UTC math; sufficient for date filtering artifacts. Current cron provides UTC, output labels Zurich.
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = d.getUTCDay();
  const daysToSat = (6 - day + 7) % 7 || 7;
  const sat = new Date(d); sat.setUTCDate(d.getUTCDate() + daysToSat);
  const mon = new Date(sat); mon.setUTCDate(sat.getUTCDate() + 2);
  const fri = new Date(sat); fri.setUTCDate(sat.getUTCDate() - 1);
  return { start: sat.toISOString().slice(0,10), endExclusive: mon.toISOString().slice(0,10), friday: fri.toISOString().slice(0,10) };
}

// Friday-evening extension (2026-09-23, Johan): many fêtes/afterworks (e.g. Last
// Friday at Sports 5) start Friday evening and were dropped by the Sat–Sun window.
// An event that starts on the Friday before the window at/after this hour is kept
// and tagged « vendredi soir ». Date-only Friday entries stay out (could be daytime).
const FRIDAY_EVENING_FROM_HOUR = 17;
function windowFriday(window) {
  if (!window || !window.start) return null;
  if (window.friday) return window.friday;
  const sat = new Date(`${window.start}T12:00:00Z`);
  if (sat.getUTCDay() !== 6) return null;
  sat.setUTCDate(sat.getUTCDate() - 1);
  return sat.toISOString().slice(0, 10);
}
function isFridayEveningEvent(e, window) {
  const fri = windowFriday(window);
  if (!fri || !e || !e.startDate || String(e.startDate).slice(0, 10) !== fri) return false;
  const m = String(e.startDate).match(/T(\d{2}):/);
  return !!m && Number(m[1]) >= FRIDAY_EVENING_FROM_HOUR;
}

function eventId(e) { return `${e.source}-${sha(`${e.url}|${e.startDate || ''}|${e.title}`)}`; }
function titleKey(title = '') {
  return clean(title).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\b(2026|grandson|morat|du|de|des|la|le|les|a|au|aux|et|en)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
function recommendationKey(e) {
  const t = titleKey(e.title);
  const date = (e.startDate || '').slice(0,10);
  const city = (e.city || '').toLowerCase();
  if (/charles/.test(t) && /opera/.test(t)) return `opera-charles|${city}`;
  return `${t.split(' ').slice(0, 6).join(' ')}|${date}|${city}`;
}

function inferTags(text) {
  const t = clean(text).toLowerCase();
  const tags = new Set();
  const addIf = (tag, re) => { if (re.test(t)) tags.add(tag); };
  addIf('nature', /nature|biodivers|for[êe]t|prairie|haie|verger|jardin|lac|sentier|coteau|plein air/);
  addIf('animals', /insect|hirondelle|nichoir|animaux|faune|oiseaux|cheval|poney/);
  addIf('outdoor', /plein air|balade|visite|sentier|lac|parcours|coteau|jardin|sport|bouge/);
  addIf('culture', /mus[ée]e|th[ée][âa]tre|conte|lecture|bibli|expo|op[ée]ra|spectacle|historique|artisan|march[ée]/);
  addIf('science', /science|robot|tech|atelier|exp[ée]rience scientifique/);
  addIf('food', /food|go[ûu]ter|cuisine|march[ée]|terroir|\bcaf[ée]\b|\bth[ée]\b|salon de th[ée]/);
  addIf('cosy', /cosy|\bcaf[ée]\b|\bth[ée]\b|salon de th[ée]|doux|artisan|d[ée]coration/);
  addIf('sport', /sport|bouge|course|grimpe|escalade|tennis|gym|danse/);
  addIf('water', /\b(eau|lac|piscine|baignade|aquatique|bateau|nautique)\b/);
  addIf('walk', /balade|marche|sentier|visite|promenade|parcours/);
  addIf('mountain', /montagne|alpage|sommet|jura|sainte-croix/);
  addIf('indoor', /bibli|th[ée][âa]tre|expo|salle|mus[ée]e|op[ée]ra|salon de th[ée]/);
  addIf('discovery', /d[ée]couverte|exploration|observation|parcours|atelier/);
  return [...tags];
}

function parseAge(ageText, text = '') {
  const s = clean(`${ageText} ${text}`).toLowerCase();
  const range = s.match(/(\d{1,2})\s*(?:-|à|a)\s*(\d{1,2})\s*ans/);
  if (range) return { ageMin: +range[1], ageMax: +range[2], ageText: ageText || range[0] };
  const min = s.match(/d[èe]s\s*(\d{1,2})\s*ans|à partir de\s*(\d{1,2})\s*ans/);
  if (min) return { ageMin: +(min[1] || min[2]), ageMax: null, ageText: ageText || min[0] };
  if (/tout public|famille|enfants?|dès la naissance|n[ée] pour lire/.test(s)) return { ageMin: null, ageMax: null, ageText: ageText || 'tout public / famille' };
  return { ageMin: null, ageMax: null, ageText: ageText || '' };
}

function cityFromLocation(text, fallback = '') {
  const t = clean(text);
  for (const c of ['Yverdon-les-Bains', 'Yverdon', 'Grandson', 'Concise', 'Lausanne', 'Sainte-Croix', 'Yvonand', 'Vallorbe', 'Orbe', 'Neuchâtel', 'Neuchatel', 'Cheseaux-Noréaz', 'Romainmôtier', 'Marin-Epagnier', 'Marin']) {
    if (new RegExp(c, 'i').test(t)) return c === 'Yverdon' ? 'Yverdon-les-Bains' : c;
  }
  return fallback;
}

function normalizeEvent(partial) {
  const description = clean(partial.description || partial.rawSnippet || '').slice(0, 700);
  const age = parseAge(partial.ageText || '', `${partial.title} ${description}`);
  const tags = partial.tags?.length ? partial.tags : inferTags(`${partial.title} ${description} ${partial.locationText || ''}`);
  const event = {
    id: '', source: partial.source, title: clean(partial.title), startDate: partial.startDate || null, endDate: partial.endDate || null,
    locationName: clean(partial.locationName || partial.locationText || ''), locationText: clean(partial.locationText || partial.locationName || ''),
    city: partial.city || cityFromLocation(`${partial.locationName || ''} ${partial.locationText || ''}`, partial.source === 'grandson' ? 'Grandson' : ''),
    url: partial.url, description, ageMin: age.ageMin, ageMax: age.ageMax, ageText: age.ageText,
    priceText: clean(partial.priceText || ''), tags,
    status: partial.status || 'confirmed',
    confidenceStatus: partial.confidenceStatus || partial.status || 'confirmed',
    sourceProvenance: partial.sourceProvenance || partial.provenance || '',
    officialSources: partial.officialSources || [],
    sourceFiles: partial.sourceFiles || [],
    manualEntryId: partial.manualEntryId || '',
    evidence: clean(partial.evidence || partial.rawSnippet || `${partial.title} ${description}`).slice(0, 1200)
  };
  event.id = eventId(event);
  return event;
}

function manualEventUrl(entry, occurrenceIndex) {
  return `manual://johan/kids-activities/${encodeURIComponent(entry.id)}#${occurrenceIndex + 1}`;
}

function loadManualJohanEvents() {
  const file = path.join(__dirname, 'data', 'manual-events.json');
  if (!fs.existsSync(file)) return { events: [], note: 'manual-events.json missing' };
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  const events = [];
  for (const entry of db.entries || []) {
    if (entry.status === 'archived') continue;
    for (const [idx, date] of (entry.dates || []).entries()) {
      events.push(normalizeEvent({
        source: 'manualJohan',
        title: entry.title,
        startDate: date.startDate,
        endDate: date.endDate || null,
        locationName: entry.venue || '',
        locationText: [entry.venue, entry.city].filter(Boolean).join(', '),
        city: entry.city || '',
        url: manualEventUrl(entry, idx),
        description: clean([
          entry.description || '',
          entry.status === 'needs_review' ? 'Source fournie par Johan — détails à confirmer avant recommandation ferme.' : '',
          entry.notes || ''
        ].filter(Boolean).join(' ')),
        ageText: entry.ageText || '',
        priceText: entry.priceText || '',
        tags: entry.tags || [],
        status: entry.status || 'candidate',
        confidenceStatus: entry.status || 'candidate',
        manualEntryId: entry.id || '',
        sourceFiles: entry.sourceFiles || [],
        officialSources: entry.officialSources || [],
        sourceProvenance: clean([entry.source || 'Johan', ...(entry.sourceFiles || []), ...(entry.officialSources || [])].filter(Boolean).join(' | ')),
        evidence: clean([
          `Source manuelle Johan (${entry.status || 'candidate'})`,
          entry.ocrEvidence || '',
          entry.sourceFiles && entry.sourceFiles.length ? `Fichiers: ${entry.sourceFiles.join(', ')}` : '',
          entry.notes || ''
        ].filter(Boolean).join(' | '))
      }));
    }
  }
  const stats = (db.entries || []).reduce((acc, e) => {
    acc.statusCounts[e.status || 'candidate'] = (acc.statusCounts[e.status || 'candidate'] || 0) + 1;
    acc.entries += 1;
    acc.occurrences += (e.dates || []).length;
    if ((e.officialSources || []).length) acc.officiallySourced += 1;
    return acc;
  }, { entries: 0, occurrences: 0, officiallySourced: 0, statusCounts: {} });
  return { events, note: `${events.length} manual occurrence(s) loaded from ${path.relative(process.cwd(), file)}`, diagnostics: stats };
}

function loadPrioritizedSourceCandidates() {
  const file = path.join(__dirname, 'data', 'source-candidates.json');
  if (!fs.existsSync(file)) return { events: [], note: 'source-candidates.json missing' };
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  const active = (db.sources || []).filter(s => s.status !== 'rejected');
  return {
    events: [],
    note: `${active.length} prioritized local/web source candidate(s) loaded from ${path.relative(process.cwd(), file)}`,
    diagnostics: {
      generatedAt: db.updatedAt || null,
      topCandidates: active.slice(0, 8).map(s => ({ id: s.id, name: s.name, status: s.status, priority: s.priority, url: s.url }))
    }
  };
}

function bestDetailText($, title = '') {
  const candidates = $('main,#main,.site-main,.entry-content,.post-content,.content,.content-area,body')
    .map((_, el) => clean($(el).text())).get()
    .filter(t => t.length > 80);
  const relevant = candidates
    .filter(t => /Organisation|Lieu|Horaires|Prix/i.test(t) && (!title || t.toLowerCase().includes(title.toLowerCase().slice(0, 20))))
    .sort((a,b) => a.length - b.length);
  return relevant[0] || candidates.sort((a,b) => a.length - b.length)[0] || '';
}

function extractAfter(label, text, stopLabels) {
  const re = new RegExp(`(?:^|\\s)${label.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}(?:\\s|$)`, 'i');
  const m = re.exec(text);
  if (!m) return '';
  let tail = text.slice(m.index + m[0].length).trim();
  let stop = tail.length;
  for (const s of stopLabels) {
    const sm = new RegExp(`(?:^|\\s)${s.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}(?:\\s|$)`, 'i').exec(tail);
    if (sm && sm.index > 0 && sm.index < stop) stop = sm.index;
  }
  return clean(tail.slice(0, stop));
}

function grandsonMonthUrls(now = new Date(), horizonMonths = 6) {
  const urls = [];
  let y = now.getUTCFullYear();
  let m = now.getUTCMonth() + 1;
  for (let i = 0; i < horizonMonths; i++) {
    urls.push(`${SOURCES.grandson.url}?mois=${m}&annee=${y}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return urls;
}

function extractGrandsonCalendarOccurrences(html, pageUrl) {
  const $ = cheerio.load(html);
  const url = new URL(pageUrl);
  const month = String(url.searchParams.get('mois') || (new Date().getUTCMonth() + 1)).padStart(2, '0');
  const year = url.searchParams.get('annee') || String(new Date().getUTCFullYear());
  const occurrences = [];
  $('table.agenda tr').each((i, tr) => {
    if (!$(tr).hasClass('cal-texte')) return;
    const dayCells = $(tr).prev('tr').children('td').map((_, td) => clean($(td).text())).get();
    $(tr).children('td').each((cellIdx, td) => {
      const day = Number(dayCells[cellIdx]);
      if (!day || $(td).hasClass('gris')) return;
      const date = `${year}-${month}-${String(day).padStart(2, '0')}`;
      $(td).find('a[href*="/agenda/"]').each((_, a) => {
        const title = stripLead($(a).text());
        const eventUrl = canonicalUrl($(a).attr('href'), SOURCES.grandson.url);
        if (title.length > 5 && eventUrl) occurrences.push({ title, url: eventUrl, date });
      });
    });
  });
  if (occurrences.length) return uniqBy(occurrences, x => `${x.url}|${x.date}`);

  return uniqBy($('a[href*="/agenda/"]').map((_, a) => ({
    title: stripLead($(a).text()), url: canonicalUrl($(a).attr('href'), SOURCES.grandson.url), date: null
  })).get().filter(x => x.title.length > 5 && !/agenda des manifestations|ajouter mon/i.test(x.title)), x => x.url);
}

function parseGrandsonDetail(html, fallback = {}) {
  const $ = cheerio.load(html);
  const title = stripLead(fallback.title || $('meta[property="og:title"]').attr('content') || $('title').text()).replace(/\s+[–-]\s+Grandson.*/, '');
  const mainText = clean($('.container .content').first().text()) || bestDetailText($, title);
  const detailDate = parseFrenchDate(mainText, 2026) || parseNumericDate(mainText, 2026);
  const horaires = extractAfter('Horaires', mainText, ['Prix', 'Contact', 'Organisation', 'Retour']);
  const location = extractAfter('Lieu', mainText, ['Horaires', 'Durée', 'Prix', 'Contact', 'Organisation', 'Retour']);
  const price = extractAfter('Prix', mainText, ['Contact', 'Organisation', 'Retour']);
  const org = extractAfter('Organisation', mainText, ['Lieu', 'Horaires', 'Prix', 'Contact', 'Retour']);
  const orgIdx = mainText.indexOf('Organisation');
  const lieuIdx = mainText.indexOf('Lieu');
  const desc = orgIdx > 0 ? mainText.slice(0, orgIdx) : (lieuIdx > 0 ? mainText.slice(0, lieuIdx) : mainText);
  const date = fallback.date || detailDate;
  const ageText = /familles?|enfants?|dès\s+\d+\s+ans|jeux|ludique|bibli|conte/i.test(mainText) ? 'famille / enfants mentionnés' : '';
  return normalizeEvent({
    source: 'grandson', title, startDate: isoDate(date, horaires), locationName: org || location.split(/\s+Rue\s+|\s+Route\s+/)[0],
    locationText: location || 'Grandson', city: cityFromLocation(location, 'Grandson'), url: fallback.url,
    description: desc.replace(title, '').replace(/^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+\d{1,2}\s+\w+\s+\d{4}/i, ''),
    priceText: price, ageText, rawSnippet: mainText,
    evidence: clean([title, date, horaires, location, price, desc].filter(Boolean).join(' | '))
  });
}

async function scrapeGrandson() {
  const source = 'grandson';
  const occurrences = [];
  for (const url of grandsonMonthUrls(new Date(), 6)) {
    const html = await fetchHtml(url);
    occurrences.push(...extractGrandsonCalendarOccurrences(html, url));
  }
  const detailCache = new Map();
  const events = [];
  for (const occ of uniqBy(occurrences, x => `${x.url}|${x.date || ''}`)) {
    try {
      if (!detailCache.has(occ.url)) detailCache.set(occ.url, await fetchHtml(occ.url));
      events.push(parseGrandsonDetail(detailCache.get(occ.url), occ));
    } catch (e) {
      events.push({ source, title: occ.title, url: occ.url, error: e.message });
    }
  }
  return events.filter(e => !e.error);
}

function parseYverdonListing(parentText, anchorText, url) {
  const evidence = clean(parentText || anchorText);
  const date = parseFrenchDate(evidence, 2026);
  const city = cityFromLocation(evidence, 'Yverdon-les-Bains');
  let title = clean(anchorText);
  if (!title || title.length < 4) {
    title = evidence
      .replace(new RegExp(`^\\d{1,2}\\s+(${MONTH_RE})\\.?(?:\\s+\\d{1,2}\\s+(${MONTH_RE})\\.?)?`, 'i'), '')
      .replace(new RegExp(`${city}$`, 'i'), '')
      .trim();
  }
  return normalizeEvent({
    source: 'yverdon', title, startDate: isoDate(date, evidence), locationText: city, city, url,
    description: evidence, evidence
  });
}

function extractFrenchDates(text, fallbackYear = 2026) {
  const out = [];
  const re = new RegExp(`(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)?\\s*\\d{1,2}\\s+(?:${MONTH_RE})\\.?(?:\\s+\\d{4})?`, 'ig');
  for (const m of clean(text).matchAll(re)) {
    const date = parseFrenchDate(m[0], fallbackYear);
    if (date) out.push(date);
  }
  return [...new Set(out)];
}

function parseYverdonDetail(html, url, fallback = {}) {
  const $ = cheerio.load(html);
  const title = clean($('h1').first().text()) || fallback.anchorText || fallback.title;
  const textBlocks = $('.elementor-widget-text-editor').map((_, el) => clean($(el).text())).get().filter(Boolean);
  const dateFields = $('.jet-listing-dynamic-field__content').map((_, el) => clean($(el).text()).replace(/^[-–]\s*/, '')).get().filter(Boolean);
  const start = parseFrenchDate(dateFields[0] || fallback.parentText || '', 2026) || parseFrenchDate(fallback.parentText || '', 2026);
  const end = parseFrenchDate(dateFields[1] || '', 2026);
  const titleIdx = textBlocks.findIndex(t => t === title);
  const detailBlocks = textBlocks.filter((t, i) => i !== titleIdx && !/^(Dates|Contactez-nous|Suivez-nous|Inscrivez-vous|Un site de l’Association)/i.test(t));
  const city = textBlocks.find(t => /^(Yverdon-les-Bains|Grandson|Sainte-Croix|Orbe|Vallorbe|Concise|Yvonand)$/i.test(t)) || cityFromLocation(`${fallback.parentText || ''} ${textBlocks.join(' ')}`, 'Yverdon-les-Bains');
  const cityIdx = textBlocks.indexOf(city);
  const org = cityIdx >= 3 ? textBlocks[cityIdx - 3] : '';
  const street = cityIdx >= 2 ? textBlocks[cityIdx - 2] : '';
  const zip = cityIdx >= 1 ? textBlocks[cityIdx - 1] : '';
  const locationText = clean([org, street, zip, city].filter(Boolean).join(', ')) || city;
  const mainDescription = detailBlocks.slice(0, 2).filter(t => t !== org && t !== street && t !== zip && t !== city).join(' — ');
  const practicalBlock = detailBlocks.find(t => /CHF|gratuit|entrée|prix|pass|réservation|inscription|horaires?|dates?\s+2026|informations? sur/i.test(t) && t !== mainDescription) || '';
  const evidence = clean([title, dateFields.join(' '), mainDescription, locationText, practicalBlock].filter(Boolean).join(' | '));
  const recurrenceDates = practicalBlock && /dates?\s+2026|samedi|dimanche|vendredi|jeudi|mercredi|mardi|lundi/i.test(practicalBlock)
    ? extractFrenchDates(practicalBlock, 2026).filter(d => d >= (start || '0000-00-00') && (!end || d <= end))
    : [];
  const dates = recurrenceDates.length >= 2 ? recurrenceDates : [start].filter(Boolean);
  const priceMatch = practicalBlock.match(/(?:CHF\s*\d+(?:[.,]\d+)?|entrée libre|prix libre|pass[^.]+CHF\s*\d+(?:[.,]\d+)?)/i);
  const priceText = priceMatch ? clean(priceMatch[0]) : (/(?:gratuit(?:e|es)?\s+et\s+ouvert(?:e|es)?s?\s+à\s+tous|accès\s+gratuit|entrée\s+gratuite)/i.test(`${mainDescription} ${practicalBlock}`) ? 'Gratuit / ouvert à tous' : '');
  return dates.map(date => normalizeEvent({
    source: 'yverdon', title, startDate: isoDate(date, `${mainDescription} ${practicalBlock}`), endDate: recurrenceDates.length >= 2 ? null : end,
    locationName: org || city, locationText, city, url,
    description: mainDescription || fallback.parentText || title,
    priceText,
    ageText: /petits et grands|famille|enfants?|atelier|animations/i.test(`${mainDescription} ${practicalBlock}`) ? 'famille / enfants mentionnés' : '',
    evidence
  }));
}

async function scrapeYverdon() {
  const source = 'yverdon';
  const html = await fetchHtml(SOURCES.yverdon.url, 35000);
  const $ = cheerio.load(html);
  const links = uniqBy($('a[href*="/evenement/"]').map((_, a) => {
    const anchorText = stripLead($(a).text());
    const parentText = clean($(a).closest('.jet-listing-grid__item,.elementor-widget,.e-con,article,div').text());
    return { anchorText, parentText, url: canonicalUrl($(a).attr('href'), SOURCES.yverdon.url) };
  }).get().filter(x => x.url && (x.anchorText || x.parentText) && !/^fr$|^de$|^español$/i.test(x.anchorText)), x => x.url).slice(0, 80);

  const events = [];
  // Widened batch 8→16 (TASK-228): this WordPress/Elementor site serves detail
  // pages slowly, and 80 links in batches of 8 pinned the source at ~90s (the old
  // guard boundary). 16-wide halves the number of sequential rounds so the source
  // finishes well under the timeout even when other sources run concurrently.
  for (let i = 0; i < links.length; i += 16) {
    const batch = links.slice(i, i + 16);
    const results = await Promise.all(batch.map(async link => {
      try {
        const detailHtml = await fetchHtml(link.url, 30000);
        const detailEvents = parseYverdonDetail(detailHtml, link.url, link);
        return detailEvents.length ? detailEvents : [parseYverdonListing(link.parentText, link.anchorText, link.url)];
      } catch (e) {
        try {
          return [parseYverdonListing(link.parentText, link.anchorText, link.url)];
        } catch {
          return [{ source, title: link.anchorText || link.parentText, url: link.url, error: e.message }];
        }
      }
    }));
    events.push(...results.flat());
  }
  return events.filter(e => !e.error);
}


function emoiEventUrl(id) {
  return `${SOURCES.emoi.url}#/event/${id}`;
}

function parseGeocityArray(value) {
  if (Array.isArray(value)) return value.map(clean).filter(Boolean).join(', ');
  return clean(value || '');
}

async function fetchEmoiJson(url, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)',
        accept: 'application/json',
        referer: SOURCES.emoi.url
      }
    });
    if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Shared normalizer for any Geocity (`geocity.ch/rest/agenda`) detail record.
// EMOI, Orbe and the Ville d'Yverdon agendas all share this exact schema.
function buildGeocityEvent(raw, opts) {
  const publics = parseGeocityArray(raw.publics);
  const genre = parseGeocityArray(raw.genre_evenement);
  const location = clean(raw.location_details || opts.fallbackLocation);
  const detailText = clean([
    raw.summary,
    raw.schedule,
    raw.pricing,
    publics,
    genre,
    raw.organizer_name,
    raw.website,
    raw.organizer_website
  ].filter(Boolean).join(' | '));
  const ageText = /familles?|jeune public|enfants?|tout public/i.test(publics)
    ? publics
    : (/familles?|jeune public|enfants?|tout public|jeux|atelier|animation|parcours|ludique/i.test(`${raw.title || ''} ${detailText}`) ? 'famille / enfants mentionnés' : publics);
  const tags = inferTags(`${raw.title || ''} ${detailText} ${genre}`);
  if (/tous publics|familles?|jeune public/i.test(publics) && !tags.includes('discovery')) tags.push('discovery');
  const officialSources = [raw.website, raw.organizer_website].filter(Boolean);
  return normalizeEvent({
    source: opts.source,
    title: raw.title,
    startDate: raw.starts_at || null,
    endDate: raw.ends_at || null,
    locationName: location.split(',')[0],
    locationText: location,
    city: cityFromLocation(location, opts.defaultCity),
    url: opts.url,
    description: clean([raw.summary, raw.schedule].filter(Boolean).join(' — ')),
    priceText: raw.pricing || '',
    ageText,
    tags,
    officialSources,
    sourceProvenance: opts.sourceProvenance,
    evidence: clean([
      raw.title,
      raw.starts_at && `début ${raw.starts_at}`,
      raw.ends_at && `fin ${raw.ends_at}`,
      location,
      raw.pricing && `prix ${raw.pricing}`,
      publics && `public ${publics}`,
      genre && `genre ${genre}`,
      raw.organizer_name && `organisateur ${raw.organizer_name}`,
      raw.website && `site ${raw.website}`,
      opts.extraEvidence,
      raw.summary
    ].filter(Boolean).join(' | '))
  });
}

function parseEmoiEvent(feature) {
  const raw = feature?.properties || feature || {};
  return buildGeocityEvent(raw, {
    source: 'emoi',
    url: emoiEventUrl(raw.id),
    fallbackLocation: 'Yverdon-les-Bains et région',
    defaultCity: 'Yverdon-les-Bains',
    sourceProvenance: 'EMOI agenda culturel officiel via Geocity agenda_culture API'
  });
}

// Geocity detail records are fetched in parallel batches. The old sequential loop
// (97 ids x ~0.7s + a 301 hop on the listing URL) sat at ~70s idle and went past
// the 90s per-source guard under concurrent load, so `emoi` returned 0 events on
// every run since mid-September (TASK-204 2026-10-11). `deadlineMs` makes the
// extractor return what it has instead of being cut by the guard and losing all.
async function fetchGeocityDetails(ids, { apiUrl, concurrency = 8, deadlineMs = 70000, timeoutMs = 20000, build, onError }) {
  const started = Date.now();
  const out = [];
  const skipped = [];
  for (let i = 0; i < ids.length; i += concurrency) {
    if (Date.now() - started > deadlineMs) { skipped.push(...ids.slice(i)); break; }
    const batch = ids.slice(i, i + concurrency);
    const results = await Promise.all(batch.map(async id => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const detail = await fetchEmoiJson(`${apiUrl}/${id}`, timeoutMs);
          return build(detail?.properties || detail || {}, id);
        } catch (e) {
          if (attempt === 1) return onError ? onError(id, e) : { error: e.message };
        }
      }
    }));
    out.push(...results);
  }
  return { events: out.filter(e => e && !e.error), skipped };
}

async function scrapeEmoi() {
  const ids = [];
  // Trailing slash: `/rest/agenda?...` answers 301 -> `/rest/agenda/?...`.
  let nextUrl = `${SOURCES.emoi.apiUrl}/?domain=${SOURCES.emoi.domain}&page=1&page_size=50`;
  for (let page = 0; nextUrl && page < 10; page++) {
    const payload = await fetchEmoiJson(nextUrl, 30000);
    for (const feature of payload.features || []) {
      const id = feature?.properties?.id;
      if (id) ids.push(id);
    }
    nextUrl = payload.next || '';
  }
  const { events, skipped } = await fetchGeocityDetails([...new Set(ids)], {
    apiUrl: SOURCES.emoi.apiUrl,
    build: raw => parseEmoiEvent({ properties: raw })
  });
  if (skipped.length) console.warn(`emoi: deadline reached, ${skipped.length} detail records skipped`);
  return events;
}

function yverdonVilleEventUrl(id, themePage) {
  // Geocity widgets address a single event via a hash fragment on the host page.
  return `${themePage}#/event/${id}`;
}

async function scrapeYverdonVille() {
  const source = 'yverdonVille';
  const events = [];
  for (const theme of SOURCES.yverdonVille.themes) {
    // Collect the listing ids for this themed agenda (paginated).
    const ids = [];
    let nextUrl = `${SOURCES.yverdonVille.apiUrl}?domain=${theme.domain}&page=1&page_size=50`;
    for (let page = 0; nextUrl && page < 10; page++) {
      let payload;
      try {
        payload = await fetchEmoiJson(nextUrl, 30000);
      } catch (e) {
        events.push({ source, title: `Yverdon ${theme.domain} listing`, url: theme.page, error: e.message });
        break;
      }
      for (const feature of payload.features || []) {
        const id = feature?.properties?.id;
        if (id) ids.push(id);
      }
      nextUrl = payload.next || '';
    }
    // Fetch event details in parallel batches instead of one-by-one. The old
    // sequential loop over up to ~500 ids (25s each) always blew the per-source
    // guard and returned 0 events (TASK-228); batching keeps it well within the
    // window while still self-limiting to avoid hammering the Geocity API.
    const uniqueIds = [...new Set(ids)].slice(0, 120);
    for (let i = 0; i < uniqueIds.length; i += 8) {
      const batch = uniqueIds.slice(i, i + 8);
      const results = await Promise.all(batch.map(async id => {
        try {
          const detail = await fetchEmoiJson(`${SOURCES.yverdonVille.apiUrl}/${id}`, 20000);
          const raw = detail?.properties || detail || {};
          return buildGeocityEvent(raw, {
            source,
            url: yverdonVilleEventUrl(id, theme.page),
            fallbackLocation: 'Yverdon-les-Bains',
            defaultCity: 'Yverdon-les-Bains',
            sourceProvenance: `Ville d'Yverdon-les-Bains agenda officiel (${theme.label}) via Geocity ${theme.domain} API`,
            extraEvidence: `agenda ${theme.label}`
          });
        } catch (e) {
          return { source, title: `Yverdon-les-Bains event ${id}`, url: yverdonVilleEventUrl(id, theme.page), error: e.message };
        }
      }));
      events.push(...results);
    }
  }
  return events.filter(e => !e.error);
}

function parseInfomaniakListing(text, url) {
  const evidence = clean(text);
  const prefixes = /^(Bientôt complet|Dernière chance|Nouveau|Complet)\s+/i;
  const stripped = evidence.replace(prefixes, '');
  const dateMatch = stripped.match(/(?:Du\s+)?(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+\d{1,2}\s+(?:au\s+(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+\d{1,2}\s+)?(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)(?:\s+-\s+\d{1,2}h\d{0,2})?/i);
  const dateText = dateMatch ? dateMatch[0] : '';
  const title = clean(dateMatch ? stripped.slice(0, dateMatch.index) : stripped.split(/\s+A partir de\s+/i)[0]).slice(0, 140);
  const afterDate = dateMatch ? stripped.slice(dateMatch.index + dateText.length) : stripped;
  const priceMatch = afterDate.match(/A partir de\s+[^.]+\.-/i);
  const locationText = clean(priceMatch ? afterDate.slice(0, priceMatch.index) : '').replace(/^[-–]\s*/, '');
  const priceText = priceMatch ? clean(priceMatch[0]) : '';
  const description = clean(priceMatch ? afterDate.slice(priceMatch.index + priceText.length) : afterDate).replace(/^(Famille|Théâtre et arts vivants|Musique|Spectacle)\s*$/i, '');
  const dates = parseInfomaniakDateRange(dateText, 2026);
  const city = cityFromLocation(locationText, 'Yverdon-les-Bains');
  return normalizeEvent({
    source: 'infomaniak-yverdon', title, startDate: dates.startDate, endDate: dates.endDate,
    locationName: locationText.split(/\s+-\s+/)[0], locationText, city, url,
    description, priceText, evidence
  });
}

async function scrapeInfomaniakYverdon() {
  const source = 'infomaniak-yverdon';
  const html = await fetchHtml(SOURCES.infomaniakYverdon.url, 20000);
  const $ = cheerio.load(html);
  const links = uniqBy($('a[href*="/events/"]').map((_, a) => ({
    text: stripLead($(a).text()), url: canonicalUrl($(a).attr('href'), SOURCES.infomaniakYverdon.url)
  })).get().filter(x => x.url && x.text && /\b(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\b/i.test(x.text)), x => x.url).slice(0, 60);

  const events = [];
  for (const link of links) {
    try {
      events.push(parseInfomaniakListing(link.text, link.url));
    } catch (e) {
      events.push({ source, title: link.text, url: link.url, error: e.message });
    }
  }
  return events.filter(e => !e.error);
}

function extractAgendaChProfiles(html, baseUrl = 'https://agenda.ch/fr/s') {
  const $ = cheerio.load(html);
  const profileLinks = uniqBy($('a[href*="/fr/s/"]').map((_, a) => ({
    title: stripLead($(a).text()),
    url: canonicalUrl($(a).attr('href'), baseUrl)
  })).get().filter(x => x.url && x.title && !/^\d+$/.test(x.title)), x => x.url);
  const pageText = clean($('body').text());
  const appointmentSignals = [
    /prenez rendez-vous|prendre rendez-vous|rendez-vous en ligne/i.test(pageText),
    /th[ée]rapeute|ost[ée]opathe|physioth[ée]rapeute|coach|coiffeur|institut de beaut[ée]/i.test(pageText),
    /disponibilit[ée]s|s[ée]ances/i.test(pageText)
  ].filter(Boolean).length;
  const eventSignals = /\b(év[ée]nement|manifestation|spectacle|concert|festival|billetterie)\b/i.test(pageText);
  return { profileLinks, appointmentSignals, eventSignals, title: clean($('title').text()) };
}

async function scrapeAgendaCh() {
  const source = 'agenda-ch';
  const urls = [
    SOURCES.agendaCh.url,
    'https://agenda.ch/fr/s/jsresults?what=Enfants&where=Yverdon-les-Bains&distance=20000&search_form=true',
    'https://agenda.ch/fr/s/jsresults?what=Atelier&where=Yverdon-les-Bains&distance=20000&search_form=true',
    'https://agenda.ch/fr/s/jsresults?what=Sport&where=Yverdon-les-Bains&distance=20000&search_form=true'
  ];
  const probes = [];
  for (const url of urls) {
    const html = await fetchHtml(url, 20000);
    const extracted = extractAgendaChProfiles(html, url);
    probes.push({ url, ...extracted, sampleProfiles: extracted.profileLinks.slice(0, 5) });
  }
  const exploitableEventPage = probes.some(p => p.eventSignals && p.appointmentSignals < 2);
  return {
    events: [],
    note: exploitableEventPage
      ? 'Agenda.ch probe found event-like wording, but no dated event cards were safely extractable yet.'
      : `Agenda.ch is an appointment/practitioner directory in tested Yverdon queries, not a dated event agenda; ${probes.reduce((n, p) => n + p.profileLinks.length, 0)} practitioner/profile links inspected across ${probes.length} probes.`,
    diagnostics: probes.map(p => ({ url: p.url, title: p.title, profiles: p.profileLinks.length, appointmentSignals: p.appointmentSignals, eventSignals: p.eventSignals, sampleProfiles: p.sampleProfiles }))
  };
}

function extractLaDeriveeApiToken(appJs = '') {
  return appJs.match(/Authorization:\\?"Bearer \\?"\+String\(\\?"([^"\\]+)/)?.[1] || '';
}

function laDeriveeDateTime(date, time, isAllDay = false) {
  if (!date) return null;
  if (isAllDay || !time) return date;
  const m = String(time).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return date;
  return `${date}T${m[1].padStart(2, '0')}:${m[2]}:00${zurichOffsetForDate(String(date).slice(0, 10))}`;
}

function parseLaDeriveeEvent(raw) {
  const tagText = (raw.tags || []).map(t => t.name || t.slug || '').filter(Boolean).join(', ');
  const partnerText = (raw.partners || []).map(p => p.title || p.subtitle || '').filter(Boolean).join(', ');
  const buttonText = (raw.buttons || []).map(b => [b.name, b.url].filter(Boolean).join(': ')).filter(Boolean).join(' | ');
  const description = clean([raw.subtitle, htmlToText(raw.teaser || ''), tagText, partnerText].filter(Boolean).join(' — '));
  const tags = inferTags(`${raw.title || ''} ${description} ${tagText}`).concat(['outdoor', 'culture', 'water']).filter((v, i, a) => a.indexOf(v) === i);
  return normalizeEvent({
    source: 'la-derivee',
    title: raw.title,
    startDate: laDeriveeDateTime(raw.date_start, raw.time_start, raw.is_all_day),
    endDate: raw.date_end || null,
    locationName: 'La Dérivée',
    locationText: 'La Dérivée, Quai de Nogent, Yverdon-les-Bains',
    city: 'Yverdon-les-Bains',
    url: canonicalUrl(`/event/${raw.slug || raw.id}`, 'https://www.laderivee.ch'),
    description,
    priceText: 'Gratuit / buvette estivale (site: centre culturel estival gratuit)',
    ageText: /enfants?|famille|atelier|animation|biblioth/i.test(description) ? 'famille / enfants mentionnés' : '',
    tags,
    evidence: clean([raw.title, raw.subtitle, `date ${raw.date_start}`, raw.time_start && `heure ${raw.time_start}`, tagText && `tags ${tagText}`, partnerText && `partenaires ${partnerText}`, htmlToText(raw.teaser || ''), buttonText].filter(Boolean).join(' | '))
  });
}

async function fetchLaDeriveeApiToken() {
  const html = await fetchHtml(SOURCES.laDerivee.url, 25000);
  const $ = cheerio.load(html);
  const appScript = $('script[src*="pages/_app-"]').attr('src') || $('script[src*="/_app"]').attr('src');
  if (!appScript) throw new Error('La Dérivée: unable to find Next.js _app script for public API token discovery');
  const appJs = await fetchHtml(canonicalUrl(appScript, SOURCES.laDerivee.url), 30000);
  const token = extractLaDeriveeApiToken(appJs);
  if (!token) throw new Error('La Dérivée: unable to extract public API token from _app script');
  return token;
}

async function scrapeLaDerivee() {
  const token = await fetchLaDeriveeApiToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(SOURCES.laDerivee.apiUrl, {
      signal: controller.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)',
        'content-type': 'application/json',
        authorization: `Bearer ${token}`
      }
    });
    if (!res.ok) throw new Error(`${SOURCES.laDerivee.apiUrl} -> HTTP ${res.status}`);
    const rawEvents = await res.json();
    if (!Array.isArray(rawEvents)) throw new Error('La Dérivée API returned non-array payload');
    return rawEvents
      .filter(e => e && e.date_start && e.title && !/d[ée]riv[ée]e\s+ferm[ée]e|ferm[ée]/i.test(`${e.title} ${e.subtitle || ''} ${htmlToText(e.teaser || '')}`))
      .map(parseLaDeriveeEvent);
  } finally {
    clearTimeout(timer);
  }
}

function orbeEventUrl(id) {
  return `${SOURCES.orbe.url}#/event/${id}`;
}

function parseOrbeEvent(feature) {
  const raw = feature?.properties || feature || {};
  const detailText = clean([
    raw.summary,
    raw.location_details,
    raw.schedule,
    raw.pricing,
    raw.publics,
    raw.genre_evenement,
    raw.organizer_name,
    raw.website
  ].filter(Boolean).join(' | '));
  const publics = clean(raw.publics || '');
  const ageText = /familles?|jeune public|enfants?|tout public/i.test(publics)
    ? publics
    : (/familles?|jeune public|enfants?|tout public|jeux|atelier|animation/i.test(`${raw.title || ''} ${detailText}`) ? 'famille / enfants mentionnés' : publics);
  const tags = inferTags(`${raw.title || ''} ${detailText} ${raw.genre_evenement || ''}`);
  if (/familles?|jeune public/i.test(publics) && !tags.includes('discovery')) tags.push('discovery');
  return normalizeEvent({
    source: 'orbe',
    title: raw.title,
    startDate: raw.starts_at || null,
    endDate: raw.ends_at || null,
    locationName: (raw.location_details || '').split(',')[0],
    locationText: raw.location_details || 'Orbe',
    city: 'Orbe',
    url: orbeEventUrl(raw.id),
    description: clean([raw.summary, raw.schedule].filter(Boolean).join(' — ')),
    priceText: raw.pricing || '',
    ageText,
    tags,
    evidence: clean([
      raw.title,
      raw.starts_at && `début ${raw.starts_at}`,
      raw.ends_at && `fin ${raw.ends_at}`,
      raw.location_details,
      raw.pricing && `prix ${raw.pricing}`,
      raw.publics && `public ${raw.publics}`,
      raw.genre_evenement && `type ${raw.genre_evenement}`,
      raw.organizer_name && `organisateur ${raw.organizer_name}`,
      raw.website && `site ${raw.website}`,
      raw.summary
    ].filter(Boolean).join(' | '))
  });
}

async function fetchOrbeJson(url, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)',
        accept: 'application/json',
        referer: SOURCES.orbe.url
      }
    });
    if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function scrapeOrbe() {
  const ids = [];
  let nextUrl = `${SOURCES.orbe.apiUrl}?domain=agenda_orbe&page=1&page_size=50`;
  for (let page = 0; nextUrl && page < 10; page++) {
    const payload = await fetchOrbeJson(nextUrl, 30000);
    for (const feature of payload.features || []) {
      const id = feature?.properties?.id;
      if (id) ids.push(id);
    }
    nextUrl = payload.next || '';
  }
  const events = [];
  for (const id of [...new Set(ids)]) {
    try {
      const detail = await fetchOrbeJson(`${SOURCES.orbe.apiUrl}/${id}`, 25000);
      events.push(parseOrbeEvent(detail));
    } catch (e) {
      events.push({ source: 'orbe', title: `Orbe event ${id}`, url: orbeEventUrl(id), error: e.message });
    }
  }
  return events.filter(e => !e.error);
}


function vallorbeEventUrl(id) {
  return canonicalUrl(`/_rte/anlass/${id}`, 'https://www.vallorbe.ch');
}

function extractVallorbeListings(html) {
  const $ = cheerio.load(html);
  const attr = $('#anlassList').attr('data-entities');
  if (!attr) return [];
  const payload = JSON.parse(attr);
  return (payload.data || []).map(row => {
    const nameHtml = row.name || '';
    const name$ = cheerio.load(nameHtml);
    const link = name$('a').attr('href');
    return {
      id: row.id,
      title: clean(name$.text() || row.name),
      url: vallorbeEventUrl(row.id) || canonicalUrl(link, SOURCES.vallorbe.url),
      startDate: row._datumVon || null,
      endDate: row._datumBis || null,
      locationText: clean(cheerio.load(row.lokalitaet || '').text() || row._ort || 'Vallorbe'),
      city: row._ort || 'Vallorbe',
      organizer: clean(cheerio.load(row.organisator || '').text())
    };
  }).filter(x => x.id && x.title && x.startDate);
}

function parseVallorbeDateTime(text, fallbackDate) {
  const fallbackYear = Number((fallbackDate || '').slice(0, 4)) || new Date().getFullYear();
  const date = parseFrenchDate(text, fallbackYear) || parseNumericDate(text, fallbackYear) || (fallbackDate || '').slice(0, 10);
  return isoDateZurich(date, text);
}

// Heure de fin « 18h30 - 19h30 » → ISO pour un événement d'un seul jour (null sinon).
function parseVallorbeEndTime(dateLine, startIso, fallbackEnd) {
  const m = clean(dateLine).match(/\d{1,2}h\d{0,2}\s*-\s*(\d{1,2})h(\d{0,2})/i);
  const day = (startIso || '').slice(0, 10);
  if (!m || !day || (fallbackEnd && fallbackEnd.slice(0, 10) !== day)) return fallbackEnd || null;
  return isoDateZurich(day, `${m[1]}h${m[2] || '00'}`);
}

// Fiche I-Web : `.icms-lead-container` = lieu (lignes <br>) puis ligne de date ; `.icms-text-container` = description ;
// `.icms-desclist-container dl` = Conditions/Prix ; `.icms-contact-container` = contact. Le texte <main> brut
// embarque menu/pied de page (« Activités en plein air », « Refuges ») qui polluait tags et preuves.
function parseVallorbeStructured($) {
  const root = $('.maincontent').first();
  if (!root.length) return null;
  const leadEl = root.find('.icms-lead-container').first();
  if (!leadEl.length) return null;
  leadEl.find('br').replaceWith('\n');
  const leadLines = leadEl.text().split('\n').map(clean).filter(Boolean);
  const dateRe = new RegExp(`\\d{1,2}\\s+(?:${MONTH_RE})\\.?\\s+\\d{4}`, 'i');
  const dateIdx = leadLines.findIndex(l => dateRe.test(l));
  const dateLine = dateIdx >= 0 ? leadLines[dateIdx] : '';
  const placeLines = dateIdx >= 0 ? leadLines.slice(0, dateIdx) : leadLines;
  const descEl = root.find('.icms-text-container .icms-wysiwyg').first();
  descEl.find('br').replaceWith(' ');
  const desc = clean(descEl.text());
  const fields = {};
  root.find('.icms-desclist-container dl').each((_, dl) => {
    $(dl).find('dt').each((__, dt) => { fields[clean($(dt).text()).toLowerCase()] = clean($(dt).next('dd').text()); });
  });
  const contactEl = root.find('.icms-contact-container').first();
  contactEl.find('br').replaceWith(' | ');
  contactEl.find('a.icms-link-ext').remove();
  const contact = clean(contactEl.text()).replace(/(\|\s*)+$/, '').replace(/\s*\|\s*(\|\s*)+/g, ' | ');
  return { dateLine, placeLines, desc, fields, contact };
}

// Bloc « Conditions » : « Gratuit, pour les enfants dès 5 ans et familles, entrée libre ».
function parseVallorbeConditions(cond = '') {
  const t = clean(cond);
  if (!t) return { priceText: '', ageText: '' };
  const free = t.match(/gratuit[^,.;]*|entr[ée]e libre/i);
  const chf = t.match(/(?:CHF|Fr\.?)\s*\d+[^,;]*/i);
  const ageClause = clean(t.replace(/^gratuit\s*,?\s*/i, '').replace(/,?\s*entr[ée]e libre\s*$/i, ''));
  const ageText = /enfants?|familles?|ados?|adolescents?|\bd[èe]s\s+\d+\s*ans/i.test(ageClause) ? ageClause : '';
  return { priceText: clean((free || chf || [''])[0]), ageText };
}

function parseVallorbeDetail(html, fallback = {}) {
  const $ = cheerio.load(html);
  const structured = parseVallorbeStructured($);
  let title = clean($('main h1.contentTitle, main h1').first().text()) || fallback.title;
  if (!title || /^(Contact|Connexion|Rechercher)$/i.test(title)) title = fallback.title;
  let dateLine = '', location = '', description = '', contact = '', priceField = '', conditionsText = '';
  if (structured) {
    ({ dateLine, contact } = structured);
    location = structured.placeLines.join(', ');
    description = structured.desc;
    priceField = structured.fields.prix || structured.fields.tarif || structured.fields.tarifs || '';
    conditionsText = structured.fields.conditions || '';
  } else {
    // Repli texte brut (structure I-Web inattendue).
    const mainText = bestDetailText($, title) || clean($('main').first().text()) || clean($('body').text());
    const dateLineRe = new RegExp(`\\d{1,2}\\s+(?:${MONTH_RE})\\.?\\s+\\d{4}(?:,?\\s*\\d{1,2}h\\d{0,2}(?:\\s*-\\s*\\d{1,2}h\\d{0,2})?)?`, 'i');
    dateLine = (mainText.match(dateLineRe) || [])[0] || '';
    location = extractAfter('Lieu', mainText, ['Contact', 'Organisateur', 'Organisation', 'Prix', 'Retour']);
    contact = extractAfter('Contact', mainText, ['Organisateur', 'Organisation', 'Prix', 'Retour']);
    priceField = extractAfter('Prix', mainText, ['Contact', 'Organisateur', 'Organisation', 'Retour']);
  }
  location = location || fallback.locationText || 'Vallorbe';
  const organizer = fallback.organizer || '';
  const conditions = parseVallorbeConditions(conditionsText);
  const price = priceField || conditions.priceText || (/entr[ée]e libre|gratuit/i.test(description) ? (description.match(/entr[ée]e libre|gratuit[e]?/i) || [''])[0] : '');
  const evidence = clean([title, dateLine || fallback.startDate, location, organizer, contact, price, conditions.ageText, description].filter(Boolean).join(' | '));
  const startDate = parseVallorbeDateTime(dateLine, fallback.startDate);
  return normalizeEvent({
    source: 'vallorbe',
    title,
    startDate,
    endDate: parseVallorbeEndTime(dateLine, startDate, fallback.endDate),
    locationName: location.split(/Place|Rue|Route|\d{4}/)[0],
    locationText: location,
    city: cityFromLocation(location, fallback.city || 'Vallorbe'),
    url: fallback.url || vallorbeEventUrl(fallback.id),
    description: description || organizer || title,
    priceText: price,
    ageText: conditions.ageText || (/familles?|enfants?|jeunesse|tout public|jeux|atelier|biblioth/i.test(evidence) ? 'famille / enfants mentionnés' : ''),
    evidence
  });
}

function vallorbeFallbackEvent(item) {
  return normalizeEvent({
    source: 'vallorbe', title: item.title, startDate: item.startDate, endDate: item.endDate,
    locationText: item.locationText, city: item.city, url: item.url, description: item.organizer,
    evidence: clean([item.title, item.startDate, item.endDate, item.locationText, item.organizer].filter(Boolean).join(' | '))
  });
}

async function scrapeVallorbe() {
  const html = await fetchHtml(iwebRangeUrl(SOURCES.vallorbe.url), 30000);
  const listings = extractVallorbeListings(html);
  const events = await fetchDetailsBatched(listings, { parse: parseVallorbeDetail, fallback: vallorbeFallbackEvent, label: 'vallorbe' });
  return uniqBy(events.filter(e => e.title && e.startDate && e.url), e => e.id);
}


function sainteCroixEventUrl(id) {
  return canonicalUrl(`/evenements/${id}`, SOURCES.sainteCroix.baseUrl);
}

function iwebTimestampToZurichIso(value) {
  if (!value) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const d = new Date(n);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(d).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  if (parts.hour === '00' && parts.minute === '00') return date;
  return `${date}T${parts.hour}:${parts.minute}:00${zurichOffsetForDate(date)}`;
}

function extractSainteCroixListings(html) {
  const $ = cheerio.load(html);
  const attr = $('#anlassList').attr('data-entities');
  if (!attr) return [];
  const payload = JSON.parse(attr);
  return (payload.data || []).map(row => {
    const name$ = cheerio.load(row.name || '');
    const title = clean(name$.text() || row.name);
    const link = name$('a').attr('href');
    const location = clean(cheerio.load(row.lokalitaet || '').text() || row.lokalitaet || 'Sainte-Croix');
    const organizer = clean(cheerio.load(row.organisator || '').text() || row.organisator || '');
    const startDate = iwebTimestampToZurichIso(row.datumVon || row._datumVon || row['datumVon-sort']);
    const endDate = iwebTimestampToZurichIso(row.datumBis || row._datumBis || row['datumBis-sort']);
    const iconText = clean(row.hauptkategorieId || '').match(/cms-icon-([a-z-]+)/)?.[1] || '';
    return {
      id: row.id,
      title,
      url: sainteCroixEventUrl(row.id) || canonicalUrl(link, SOURCES.sainteCroix.url),
      startDate,
      endDate: endDate && endDate !== startDate ? endDate : null,
      locationText: location,
      city: cityFromLocation(location, 'Sainte-Croix'),
      organizer,
      category: iconText
    };
  }).filter(x => x.id && x.title && x.startDate);
}

// URL de listing I-Web avec fenêtre glissante [aujourd'hui, +12 mois] (format JJ.MM.AAAA).
function iwebRangeUrl(baseUrl, { now = new Date(), months = 12 } = {}) {
  const fmt = d => new Intl.DateTimeFormat('fr-CH', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d).replace(/\//g, '.');
  const end = new Date(now.getTime());
  end.setUTCMonth(end.getUTCMonth() + months);
  return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}datumVon=${fmt(now)}&datumBis=${fmt(end)}`;
}

// Lecture des fiches détail en lots parallèles, 1 retry, deadline douce ; fiche manquante → repli listing.
async function fetchDetailsBatched(items, { parse, fallback, label, concurrency = 8, deadlineMs = 60000, fetchPage = fetchHtml, timeoutMs = 20000 }) {
  const started = Date.now();
  const events = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    if (Date.now() - started > deadlineMs) { events.push(...items.slice(i).map(fallback)); break; }
    events.push(...await Promise.all(batch.map(async item => {
      let lastErr;
      for (let attempt = 0; attempt < 2; attempt++) {
        try { return parse(await fetchPage(item.url, timeoutMs), item); } catch (err) { lastErr = err; }
      }
      console.warn(`[${label}] detail fetch failed for ${item.url}: ${lastErr.message}`);
      return fallback(item);
    })));
  }
  return events;
}

function parseSainteCroixDateTime(text, fallbackDate) {
  const fallbackYear = Number((fallbackDate || '').slice(0, 4)) || new Date().getFullYear();
  const date = parseFrenchDate(text, fallbackYear) || parseNumericDate(text, fallbackYear) || (fallbackDate || '').slice(0, 10);
  return isoDateZurich(date, text);
}

function parseSainteCroixDetail(html, fallback = {}) {
  const $ = cheerio.load(html);
  $('script, style, nav, header, footer').remove();
  const title = clean($('main h1, h1').first().text()) || fallback.title;
  const mainText = clean($('main').first().text()) || clean($('body').text());
  const locationLine = (mainText.match(new RegExp(`(?:${fallback.locationText ? fallback.locationText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : 'Sainte-Croix'})(?:[^|]{0,120}?)(?:\\d{4}\\s+Sainte-Croix)?`, 'i')) || [])[0];
  const location = clean(locationLine || fallback.locationText || 'Sainte-Croix');
  const dateLine = (mainText.match(new RegExp(`\\d{1,2}\\s+(?:${MONTH_RE})\\.?\\s+\\d{4}(?:,?\\s*\\d{1,2}h\\d{0,2})?`, 'i')) || [])[0] || '';
  const price = extractAfter('Prix', mainText, ['Contact', 'Organisateur', 'Organisation', 'Affiche']) || (/entr[ée]e libre|gratuit/i.test(mainText) ? (mainText.match(/entr[ée]e libre|gratuit[e]?/i) || [''])[0] : '');
  const description = clean(mainText
    .replace(/^.*?Contenu principal/i, '')
    .replace(title, '')
    .replace(/Afficher le menu/i, '')
    .replace(dateLine, '')
  ).slice(0, 900);
  const evidence = clean([title, dateLine || fallback.startDate, location, fallback.organizer, fallback.category, price, description].filter(Boolean).join(' | '));
  return normalizeEvent({
    source: 'sainteCroix',
    title,
    startDate: dateLine ? parseSainteCroixDateTime(dateLine, fallback.startDate) : fallback.startDate,
    endDate: fallback.endDate || null,
    locationName: location.split(/Av\.|Avenue|Rue|Route|Place|\d{4}/)[0],
    locationText: location,
    city: cityFromLocation(location, fallback.city || 'Sainte-Croix'),
    url: fallback.url || sainteCroixEventUrl(fallback.id),
    description: description || fallback.organizer || title,
    priceText: price,
    ageText: /familles?|enfants?|jeunesse|tout public|jeux|atelier|cin[ée]|f[êe]te|festival/i.test(evidence) ? 'famille / tout public possible' : '',
    evidence
  });
}

function sainteCroixFallbackEvent(item) {
  return normalizeEvent({
    source: 'sainteCroix', title: item.title, startDate: item.startDate, endDate: item.endDate,
    locationText: item.locationText, city: item.city, url: item.url, description: item.organizer,
    evidence: clean([item.title, item.startDate, item.endDate, item.locationText, item.organizer, item.category].filter(Boolean).join(' | '))
  });
}

async function scrapeSainteCroix() {
  const html = await fetchHtml(iwebRangeUrl(SOURCES.sainteCroix.url), 30000);
  const listings = extractSainteCroixListings(html);
  const events = await fetchDetailsBatched(listings, { parse: parseSainteCroixDetail, fallback: sainteCroixFallbackEvent, label: 'sainteCroix' });
  return uniqBy(events.filter(e => e.title && e.startDate && e.url), e => e.id);
}

function tempsLibrePageUrl(page = 1) {
  return page <= 1 ? SOURCES.tempsLibre.url : `${SOURCES.tempsLibre.url}/${page}`;
}

function extractTempsLibreListings(html, pageUrl = SOURCES.tempsLibre.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('a.container-link[href]').each((_, a) => {
    const href = $(a).attr('href') || '';
    if (!/^\/(vaud|neuch-tel|fribourg|jura|berne-partie-fr|gen-ve|valais)\/(manifestations|juniors|festivals|concerts|expositions|spectacles)\//.test(href)) return;
    const article = $(a).find('article').first();
    if (!article.length) return;
    const url = canonicalUrl(href, pageUrl);
    const title = clean($(a).attr('title') || article.find('h3').first().text());
    const teaser = clean(article.find('.teaser').first().text());
    const category = clean(article.find('.categories').first().text());
    const place = clean(article.find('.place').first().text());
    const dateText = clean(article.find('.exergue.date').first().text());
    const priceText = /gratuit/i.test(article.text()) ? 'Gratuit' : '';
    if (url && title && !/sponsored/.test(url)) listings.push({ url, title, teaser, category, place, dateText, priceText });
  });
  return uniqBy(listings, x => x.url);
}

function parseTempsLibreDate(dateText) {
  const t = clean(dateText);
  const numeric = t.match(/(?:Le|Du)?\s*(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s*(?:-|au|–)\s*(\d{1,2})\.(\d{1,2})\.(\d{4}))?/i);
  if (numeric) {
    const start = `${numeric[3]}-${numeric[2].padStart(2, '0')}-${numeric[1].padStart(2, '0')}`;
    const end = numeric[4] ? `${numeric[6]}-${numeric[5].padStart(2, '0')}-${numeric[4].padStart(2, '0')}` : null;
    return { startDate: start, endDate: end };
  }
  const french = parseFrenchDate(t, new Date().getFullYear());
  return { startDate: french, endDate: null };
}

function parseTempsLibreJsonLd(html) {
  const $ = cheerio.load(html);
  for (const el of $('script[type="application/ld+json"]').toArray()) {
    const raw = $(el).contents().text().trim();
    if (!raw || !raw.includes('Event')) continue;
    try {
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const event = list.find(x => x && (x['@type'] === 'Event' || (Array.isArray(x['@type']) && x['@type'].includes('Event'))));
      if (event) return event;
    } catch {}
  }
  return null;
}

function normalizeTempsLibreDateTime(value) {
  if (!value) return null;
  const s = clean(String(value)).replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return `${s.slice(0, 16)}:00${zurichOffsetForDate(s.slice(0, 10))}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return null;
}

function extractTempsLibreDataLayer(html) {
  const m = html.match(/dataLayer\.push\((\{[\s\S]*?\})\);/);
  if (!m) return {};
  try { return JSON.parse(m[1]); } catch { return {}; }
}

function parseTempsLibreDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const ld = parseTempsLibreJsonLd(html) || {};
  const dataLayer = extractTempsLibreDataLayer(html);
  const title = htmlToText(ld.name || $('h1').first().text() || listing.title);
  const description = htmlToText(ld.description || $('meta[name="description"]').attr('content') || listing.teaser || $('.page h2').first().text());
  const location = ld.location || {};
  const address = typeof location.address === 'string' ? location.address : clean([location.address?.streetAddress, location.address?.postalCode, location.address?.addressLocality].filter(Boolean).join(' '));
  const locationName = clean(location.name || (listing.place || '').replace(/,\s*[^,]+$/, '') || '');
  const locationText = clean([locationName, address || listing.place].filter(Boolean).join(', '));
  const fallbackDates = parseTempsLibreDate(listing.dateText || $('.date').first().text());
  const text = clean($('main').text());
  const detailPrice = /\bgratuit(?:e|s)?\b|entrée libre|accès libre/i.test(`${text} ${listing.priceText}`) ? 'Gratuit / entrée libre' : (listing.priceText || '');
  let ageText = clean((dataLayer.public || []).join(', ') || $('span.title').filter((_, el) => /Age conseillé/i.test($(el).text())).parent().next().text());
  if (/0\s*à\s*5\s*ans/i.test(ageText) && /6\s*à\s*12\s*ans/i.test(ageText)) ageText = '0 à 12 ans';
  const url = clean(ld.url || $('link[rel="canonical"]').attr('href') || listing.url);
  return normalizeEvent({
    source: 'tempsLibre',
    title,
    startDate: normalizeTempsLibreDateTime(ld.startDate) || fallbackDates.startDate,
    endDate: normalizeTempsLibreDateTime(ld.endDate) || fallbackDates.endDate,
    locationName,
    locationText,
    city: cityFromLocation(`${dataLayer.city || ''} ${locationText}`, clean(dataLayer.city || '')),
    url,
    description,
    priceText: detailPrice,
    ageText,
    tags: inferTags(`${title} ${description} ${(dataLayer.pageCategories || []).join(' ')} ${listing.category || ''}`),
    evidence: clean(`TempsLibre ${listing.category || ''}. ${listing.dateText || ''}. ${ageText ? `Public: ${ageText}.` : ''} ${detailPrice ? `Prix: ${detailPrice}.` : ''} ${description} ${text.slice(0, 500)}`)
  });
}

async function scrapeTempsLibre(maxPages = 3) {
  const listings = [];
  for (let page = 1; page <= maxPages; page++) {
    const url = tempsLibrePageUrl(page);
    try {
      const html = await fetchHtml(url, 30000);
      const pageListings = extractTempsLibreListings(html, url);
      if (!pageListings.length) break;
      listings.push(...pageListings);
    } catch (err) {
      console.warn(`[tempsLibre] listing page ${page} failed: ${err.message}`);
      break;
    }
  }
  const events = [];
  for (const listing of uniqBy(listings, x => x.url)) {
    try {
      const html = await fetchHtml(listing.url, 25000);
      events.push(parseTempsLibreDetail(html, listing));
    } catch (err) {
      const dates = parseTempsLibreDate(listing.dateText);
      events.push(normalizeEvent({
        source: 'tempsLibre', title: listing.title, startDate: dates.startDate, endDate: dates.endDate,
        locationText: listing.place, city: cityFromLocation(listing.place), url: listing.url,
        description: listing.teaser, priceText: listing.priceText,
        evidence: `TempsLibre listing fallback: ${listing.dateText} ${listing.place} ${listing.teaser}`
      }));
      console.warn(`[tempsLibre] detail fetch failed for ${listing.url}: ${err.message}`);
    }
  }
  return uniqBy(events.filter(e => e.title && e.url), e => e.id);
}


function lastSundayOfMonth(year, month) {
  const d = new Date(Date.UTC(year, month, 0));
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.getUTCDate();
}

function zurichOffsetForDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return '+02:00';
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  if (month > 3 && month < 10) return '+02:00';
  if (month < 3 || month > 10) return '+01:00';
  if (month === 3) return day >= lastSundayOfMonth(year, 3) ? '+02:00' : '+01:00';
  return day < lastSundayOfMonth(year, 10) ? '+02:00' : '+01:00';
}

function isoDateZurich(date, time = '') {
  if (!date) return null;
  const m = clean(time).match(/(?:^|\D)(\d{1,2})\s*[:h](\d{2})/i) || clean(time).match(/(?:^|\D)(\d{1,2})(?:\s|$)/);
  if (!m) return date;
  const hour = Number(m[1]);
  if (hour > 23) return date;
  const minute = (m[2] || '00').padStart(2, '0');
  return `${date}T${String(hour).padStart(2, '0')}:${minute}:00${zurichOffsetForDate(date)}`;
}



function champventEventLike(text = '') {
  return /f[êe]te|manifest|spectacle|th[ée][âa]tre|tour de romandie|\bvente\b|tracteur|chasse aux|fondue|village|bal|repas|d[îi]ner|jeunesse|concert|programme|soir[ée]e|march[ée]|vin|soutien|enfants?|animation|buvette|gratuit|famille/i.test(clean(text));
}

function parseChampventDateRanges(text, fallbackYear = 2026) {
  const t = clean(text).replace(/1er/g, '1');
  const out = [];
  const pushRange = (startDay, endDay, monthName, year, raw) => {
    const month = MONTHS[clean(monthName).toLowerCase().replace(/\.$/, '')];
    if (!month) return;
    const y = String(year || fallbackYear);
    out.push({ startDate: `${y}-${month}-${String(startDay).padStart(2, '0')}`, endDate: `${y}-${month}-${String(endDay).padStart(2, '0')}`, dateText: clean(raw) });
  };
  const rangeRe = new RegExp(`(?:du\\s+(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)?\\s*)?(\\d{1,2})\\s*(?:-|–|au)\\s*(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)?\\s*(\\d{1,2})\\s+(${MONTH_RE})\\.?(?:\\s+(\\d{4}))?`, 'gi');
  for (const m of t.matchAll(rangeRe)) pushRange(m[1], m[2], m[3], m[4], m[0]);
  const masked = t.replace(rangeRe, ' ');
  const singleRe = new RegExp(`(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)?\\s*(\\d{1,2})\\s+(${MONTH_RE})\\.?(?:\\s+(\\d{4}))?`, 'gi');
  for (const m of masked.matchAll(singleRe)) {
    const month = MONTHS[m[2].toLowerCase().replace(/\.$/, '')];
    if (!month) continue;
    const y = String(m[3] || fallbackYear);
    out.push({ startDate: `${y}-${month}-${m[1].padStart(2, '0')}`, endDate: null, dateText: clean(m[0]) });
  }
  return uniqBy(out, r => `${r.startDate}|${r.endDate || ''}`);
}

function extractChampventNewsListings(html, pageUrl = SOURCES.champvent.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('.itemList').each((_, item) => {
    const title = clean($(item).find('.itemTitle').first().text());
    const status = clean($(item).find('.itemStatus').first().text());
    const description = clean($(item).find('.itemDescription').first().text());
    const href = $(item).find('a[href]').first().attr('href');
    const url = canonicalUrl(href || '', pageUrl);
    if (!title || !url || !champventEventLike(`${title} ${description} ${status}`)) return;
    const fallbackYear = Number((parseFrenchDate(status, 2026) || '2026').slice(0, 4));
    const dateRanges = parseChampventDateRanges(`${title}. ${description}`, fallbackYear);
    listings.push({ title, url, status, description, fallbackYear, dateRanges, provenance: pageUrl });
  });
  return uniqBy(listings, l => l.url);
}

function extractChampventManifestationRows(html, pageUrl = SOURCES.champvent.manifestationsUrl) {
  const $ = cheerio.load(html);
  const rows = [];
  $('ul.koCheckList li').each((_, li) => {
    const text = clean($(li).text());
    const parts = text.split('|').map(clean).filter(Boolean);
    if (parts.length < 2) return;
    const dateText = parts[0];
    const title = parts[1];
    const organizer = parts.slice(2).join(' | ');
    const ranges = parseChampventDateRanges(dateText, 2026);
    for (const range of ranges) rows.push({ title, organizer, dateText, ...range, url: `${pageUrl}#${sha(text)}`, provenance: pageUrl, description: text });
  });
  return rows;
}

function parseChampventNewsDetail(html, listing) {
  const $ = cheerio.load(html);
  $('script,style,svg,noscript').remove();
  const title = clean($('h1.editorjsH1').first().text() || $('h1').first().text() || listing.title);
  const status = clean($('.itemStatus').first().text() || listing.status || '');
  const fallbackYear = Number((parseFrenchDate(status, listing.fallbackYear || 2026) || `${listing.fallbackYear || 2026}`).slice(0, 4));
  const blocks = $('.ce-block__content, .ce-block').map((_, el) => clean($(el).text())).get().filter(Boolean);
  const description = clean(blocks.join(' ') || listing.description || $('main').text()).slice(0, 900);
  const ranges = parseChampventDateRanges(description || `${title}. ${listing.description}`, fallbackYear);
  const dateRanges = ranges.length ? ranges : listing.dateRanges || [];
  const priceText = /gratuit|totalement gratuits?|entr[ée]e libre|sans inscription/i.test(description) ? clean((description.match(/(?:totalement\s+)?gratuits?|entrée libre|sans inscription(?: nécessaire)?/i) || ['Gratuit / sans inscription'])[0]) : '';
  const locationMatch = description.match(/(?:à la|au|aux|lieu|se déroulera(?: au| à la)?)\s+([^\.]{5,120}?(?:Champvent|Saint-Christophe|Essert-sous-Champvent|Villars-sous-Champvent))/i);
  const locationText = clean(locationMatch ? locationMatch[1] : 'Champvent');
  return dateRanges.map((range, idx) => normalizeEvent({
    source: 'champvent', title, startDate: range.startDate, endDate: range.endDate,
    locationName: locationText, locationText, city: /Saint-Christophe/i.test(locationText) ? 'Champvent' : cityFromLocation(locationText, 'Champvent'),
    url: `${listing.url}${idx ? `#${range.startDate}` : ''}`,
    description, ageText: /enfants?|famille/i.test(description) ? 'famille / enfants' : '', priceText,
    sourceProvenance: `Commune de Champvent actualité: ${listing.url}`,
    evidence: clean(`${range.dateText || ''} ${status} ${description}`)
  }));
}

async function scrapeChampvent() {
  const [currentHtml, olderHtml, manifestationsHtml] = await Promise.all([
    fetchHtml(SOURCES.champvent.url, 30000),
    fetchHtml(SOURCES.champvent.olderUrl, 30000).catch(() => ''),
    fetchHtml(SOURCES.champvent.manifestationsUrl, 30000)
  ]);
  const events = extractChampventManifestationRows(manifestationsHtml).map(row => normalizeEvent({
    source: 'champvent', title: row.title, startDate: row.startDate, endDate: row.endDate,
    locationName: 'Champvent', locationText: ['Champvent', row.organizer].filter(Boolean).join(', '), city: 'Champvent', url: row.url,
    description: row.description, ageText: champventEventLike(row.description) && /jeunesse|th[ée][âa]tre|tracteur|vente|village/i.test(row.description) ? 'tout public / village' : '',
    sourceProvenance: `Commune de Champvent manifestations: ${SOURCES.champvent.manifestationsUrl}`,
    evidence: row.description
  }));
  const listings = uniqBy([
    ...extractChampventNewsListings(currentHtml, SOURCES.champvent.url),
    ...(olderHtml ? extractChampventNewsListings(olderHtml, SOURCES.champvent.olderUrl) : [])
  ], l => l.url);
  for (const listing of listings) {
    try {
      const html = await fetchHtml(listing.url, 25000);
      events.push(...parseChampventNewsDetail(html, listing));
    } catch (err) {
      for (const range of listing.dateRanges || []) events.push(normalizeEvent({
        source: 'champvent', title: listing.title, startDate: range.startDate, endDate: range.endDate,
        locationName: 'Champvent', locationText: 'Champvent', city: 'Champvent', url: listing.url,
        description: listing.description, sourceProvenance: `Commune de Champvent actualité listing: ${listing.provenance}`,
        evidence: `${listing.status} ${listing.description}`
      }));
      console.warn(`[champvent] detail fetch failed for ${listing.url}: ${err.message}`);
    }
  }
  return uniqBy(events.filter(e => e.title && e.startDate && e.url), e => recommendationKey(e));
}


// --- Estavayer-le-Lac « Sunset Jazz » -----------------------------------------
// One event per festival day. Each day is its own `.col-md-4` column carrying a
// dated <h3> and an accordion whose items map a venue (button) to a « HH:MM -
// HH:MM: Artiste » line (body). Headers that don't parse to a French date (e.g.
// the closing « Le Comité de cafetiers-restaurateurs ») are skipped.
function extractSunsetJazzDays(html, pageUrl = SOURCES.sunsetJazz.url) {
  const $ = cheerio.load(html);
  const days = [];
  $('h3').each((_, h) => {
    const dateText = clean($(h).text());
    const startDate = parseFrenchDate(dateText);
    if (!startDate) return;
    // The day's programme lives in the same column container as its <h3>.
    const column = $(h).closest('.col-md-4, .col-md-6, .col-md-3, .col-md-12');
    const scope = column.length ? column : $(h).parent();
    const acts = [];
    scope.find('.accordion-item').each((__, item) => {
      const venue = clean($(item).find('.accordion-button, .accordion-header').first().text());
      $(item).find('.accordion-body').each((___, body) => {
        const line = clean($(body).text());
        if (line) acts.push({ venue, line });
      });
    });
    if (acts.length) days.push({ dateText, startDate, acts });
  });
  return uniqBy(days, d => d.startDate);
}

function sunsetJazzEventFromDay(day, pageUrl = SOURCES.sunsetJazz.url) {
  let earliest = null;
  for (const a of day.acts) {
    const m = a.line.match(/(\d{1,2}):(\d{2})/);
    if (!m) continue;
    const hhmm = `${m[1].padStart(2, '0')}:${m[2]}`;
    if (!earliest || hhmm < earliest) earliest = hhmm;
  }
  const startDate = earliest ? isoDateZurich(day.startDate, earliest) : day.startDate;
  const programme = day.acts.map(a => clean(`${a.venue} — ${a.line}`)).join(' ; ');
  return normalizeEvent({
    source: 'sunsetJazz',
    title: `Sunset Jazz Estavayer-le-Lac — ${day.dateText}`,
    startDate,
    endDate: null,
    locationName: 'Le Bourg (vieille ville)',
    locationText: 'Le Bourg (rues et places de la vieille ville), Estavayer-le-Lac',
    city: 'Estavayer-le-Lac',
    url: `${pageUrl}#${day.startDate}`,
    description: clean([
      "Festival Sunset Jazz — concerts de jazz de rue en plein air dans le Bourg médiéval d'Estavayer-le-Lac (Broye / Lac de Neuchâtel).",
      'Organisé par le Comité de cafetiers-restaurateurs du Bourg avec la Commune : plusieurs scènes dans les rues et places emblématiques, spectacle plein air, ambiance festive et conviviale, accès libre.',
      `Programme du jour : ${programme}.`
    ].join(' ')).slice(0, 700),
    ageText: 'tout public / famille',
    priceText: 'Accès libre (concerts de rue dans le Bourg)',
    tags: inferTags('festival spectacle concert musique jazz plein air rue vieille ville estavayer lac famille convivial'),
    sourceProvenance: `Commune d'Estavayer-le-Lac – programmation Sunset Jazz: ${pageUrl}`,
    officialSources: [pageUrl],
    evidence: clean(`${day.dateText} | ${programme}`).slice(0, 1200)
  });
}

async function scrapeSunsetJazz() {
  const html = await fetchHtml(SOURCES.sunsetJazz.url, 30000);
  const days = extractSunsetJazzDays(html);
  const today = new Date().toISOString().slice(0, 10);
  const events = days.map(d => sunsetJazzEventFromDay(d))
    .filter(e => e.title && e.startDate && e.startDate.slice(0, 10) >= today);
  return uniqBy(events, e => recommendationKey(e));
}


function fetchEchallensHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

function echallensMonthUrl(monthDate) {
  return monthDate ? SOURCES.echallens.url + '?date=' + monthDate : SOURCES.echallens.url;
}

function extractEchallensListings(html, pageUrl = SOURCES.echallens.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('#jcl_layout_body .item-event[itemscope], .jcl_layout_flat .item-event[itemscope]').each((_, el) => {
    const $el = $(el);
    const url = canonicalUrl($el.find('meta[itemprop="url"]').attr('content') || $el.find('a.eventtitle[href]').attr('href'), pageUrl);
    const title = clean($el.find('meta[itemprop="name"]').attr('content') || $el.find('a.eventtitle').text() || $el.find('.list-item-title').text());
    let startDate = clean($el.find('meta[itemprop="startDate"]').attr('content') || '');
    if (startDate) startDate = startDate.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
    const dateText = clean($el.find('.date-event').text());
    if (!startDate) {
      const m = dateText.match(/(\d{1,2})-(\d{1,2})-(\d{4})(?:\s+(\d{1,2}:\d{2}))?/);
      if (m) startDate = isoDate(m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'), m[4] || '');
    }
    if (title && startDate && url) listings.push({ title, url, startDate, dateText });
  });
  return uniqBy(listings, x => x.url + '|' + x.startDate);
}

function parseEchallensDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const title = clean($('h1[itemprop="name"]').first().text() || listing.title || $('meta[itemprop="name"]').attr('content'));
  const url = canonicalUrl($('meta[itemprop="url"]').attr('content') || listing.url || SOURCES.echallens.url, SOURCES.echallens.url);
  let startDate = clean($('meta[itemprop="startDate"]').attr('content') || listing.startDate || '').replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const dateText = clean($('.date-event.jcl_event_detail, .date-event').first().text() || listing.dateText || '');
  const endMatch = dateText.match(/-\s*(\d{1,2})[:h](\d{2})\b/);
  const endTime = endMatch ? endMatch[1] + 'h' + endMatch[2] : '';
  const endDate = startDate && endTime ? isoDate(startDate.slice(0, 10), endTime) : null;
  const descHtml = $('.eventdesclarge').first().html() || '';
  const description = clean(htmlToText(descHtml) || $('.eventdesclarge').first().text() || 'Agenda communal des manifestations d’Echallens.');
  const externalLinks = [...html.matchAll(/href=["']([^"']+)["']/gi)].map(m => m[1]).filter(h => /^https?:/i.test(h) && !h.includes('echallens.ch'));
  if (!externalLinks.length && /Vélo Club|vcechallens/i.test(html)) externalLinks.push('https://vcechallens.ch/larandodesbles/');
  const priceText = clean((description.match(/(?:entrée libre|gratuit(?:e|s)?|[0-9]+\s*(?:CHF|fr\.?|-))/i) || [''])[0]);
  const ageText = /enfants?|famille|jeunesse|tout public/i.test(title + ' ' + description) ? 'tout public / famille' : '';
  return normalizeEvent({
    source: 'echallens', title, startDate, endDate, locationName: 'Echallens', locationText: 'Echallens', city: 'Echallens', url,
    description, ageText, priceText, tags: inferTags(title + ' ' + description + ' Echallens'),
    sourceProvenance: 'Commune d’Echallens calendrier des manifestations (' + (dateText || listing.dateText || startDate) + ')',
    officialSources: [url, ...externalLinks].filter(Boolean),
    evidence: clean([dateText, listing.dateText, description, externalLinks.join(' ')].filter(Boolean).join(' | '))
  });
}

async function scrapeEchallens() {
  const monthStarts = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(2026, 5 + i, 1));
    monthStarts.push(d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-01');
  }
  const listingMap = new Map();
  for (const month of monthStarts) {
    const pageUrl = echallensMonthUrl(month === '2026-06-01' ? null : month);
    const html = fetchEchallensHtml(pageUrl, 30000);
    for (const item of extractEchallensListings(html, pageUrl)) listingMap.set(item.url + '|' + item.startDate, item);
  }
  return uniqBy([...listingMap.values()].map(listing => normalizeEvent({
    source: 'echallens', title: listing.title, startDate: listing.startDate, endDate: null,
    locationName: 'Echallens', locationText: 'Echallens', city: 'Echallens', url: listing.url,
    description: 'Agenda communal des manifestations d’Echallens. Détail officiel à consulter via la fiche de l’événement.',
    ageText: /halte estivale|jeunesse|famille|enfants?/i.test(listing.title) ? 'tout public / famille' : '',
    tags: inferTags(listing.title + ' Echallens manifestation village culture sport marché'),
    sourceProvenance: 'Commune d’Echallens calendrier des manifestations listing (' + (listing.dateText || listing.startDate) + ')',
    officialSources: [listing.url],
    evidence: clean([listing.dateText, listing.title, listing.url].filter(Boolean).join(' | '))
  })).filter(e => e.title && e.startDate && e.url), e => e.id);
}

// Year-less dates ("12 décembre") get the nearest plausible year instead of a hard-coded
// one: the current year, or the next one when the date is > 60 days in the past.
function inferYearForDayMonth(month, day, now = new Date()) {
  const y = now.getUTCFullYear();
  const candidate = Date.UTC(y, Number(month) - 1, Number(day));
  return candidate < now.getTime() - 60 * 86400000 ? y + 1 : y;
}

function parseEchallensTourismeDateRange(text, fallbackYear = null, now = new Date()) {
  const t = clean(text).toLowerCase();
  const D = '(\\d{1,2})(?:er)?';
  const M = '(' + MONTH_RE + ')\\.?';
  const iso = (y, m, d) => `${y}-${m}-${String(d).padStart(2, '0')}`;
  // "Du 31 décembre 2026 au 1 janvier 2027", "Du 20 au 22 novembre 2026", "du 2 octobre 2025 au 31 décembre 2027"
  const range = t.match(new RegExp(`${D}\\s*(?:${M})?\\s*(\\d{4})?\\s+au\\s+${D}\\s+${M}(?:\\s+(\\d{4}))?`, 'i'));
  if (range) {
    const endMonth = MONTHS[range[5].toLowerCase()];
    const startMonth = range[2] ? MONTHS[range[2].toLowerCase()] : endMonth;
    const endYear = Number(range[6] || fallbackYear || inferYearForDayMonth(endMonth, range[4], now));
    const startYear = range[3] ? Number(range[3]) : (Number(startMonth) > Number(endMonth) ? endYear - 1 : endYear);
    return { startDate: iso(startYear, startMonth, range[1]), endDate: iso(endYear, endMonth, range[4]) };
  }
  // Two complete dates glued together by the card markup: "19 février 202720 février 2027"
  const full = [...t.matchAll(new RegExp(`${D}\\s+${M}\\s+(\\d{4})`, 'gi'))];
  if (full.length >= 2) {
    const [x, y] = full;
    const start = iso(x[3], MONTHS[x[2].toLowerCase()], x[1]);
    const end = iso(y[3], MONTHS[y[2].toLowerCase()], y[1]);
    return end > start ? { startDate: start, endDate: end } : { startDate: start, endDate: null };
  }
  const single = t.match(new RegExp(`${D}\\s+${M}(?:\\s+(\\d{4}))?`, 'i'));
  if (!single) return { startDate: null, endDate: null };
  const month = MONTHS[single[2].toLowerCase()];
  const year = single[3] || fallbackYear || inferYearForDayMonth(month, single[1], now);
  return { startDate: iso(year, month, single[1]), endDate: null };
}

function echallensTourismePageUrl(page = 1) {
  return page <= 1 ? SOURCES.echallensTourisme.url : `${SOURCES.echallensTourisme.url}?_pagination=${page}`;
}

function extractEchallensTourismeListings(html, pageUrl = SOURCES.echallensTourisme.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('article.wpgb-card').each((_, el) => {
    const $el = $(el);
    const url = canonicalUrl($el.find('h3 a[href], a.wpgb-card-layer-link[href]').first().attr('href'), pageUrl);
    const title = clean($el.find('h3').first().text());
    const dateText = clean($el.find('.date_event').first().text());
    const placeText = clean($el.find('.lieu_event').first().text());
    const { startDate, endDate } = parseEchallensTourismeDateRange(dateText);
    const postId = (($el.attr('class') || '').match(/wpgb-post-(\d+)/) || [])[1] || '';
    if (title && url && startDate) listings.push({ title, url, dateText, startDate, endDate, placeText, postId });
  });
  return uniqBy(listings, x => x.url + '|' + x.startDate);
}

function parseEchallensTourismeDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const $details = $('.event-details.details').first();
  const title = clean($details.find('h2').first().text() || listing.title || $('title').text().replace(/- Echallens.*/i, ''));
  const dateText = clean($details.find('h4').first().text() || listing.dateText || '');
  const range = parseEchallensTourismeDateRange(dateText);
  const description = clean($details.find('.description').text() || 'Événement régional relayé par Echallens Région Tourisme.');
  const contactLines = [];
  $details.find('.contact-infos p').each((_, p) => { const v = clean($(p).text()); if (v) contactLines.push(v); });
  const locationText = contactLines.find(v => /\d{4}|place|rue|chemin|route|salle|église|eglise|collège|college/i.test(v)) || listing.placeText || '';
  const city = cityFromLocation(`${locationText} ${listing.placeText}`, listing.placeText || 'Echallens');
  const bodyClasses = clean($('body').attr('class') || '');
  const publicTerms = [...bodyClasses.matchAll(/public-cible-([a-z0-9-]+)/g)].map(m => m[1].replace(/-/g, ' '));
  const typeTerms = [...bodyClasses.matchAll(/type-devenement-([a-z0-9-]+)/g)].map(m => m[1].replace(/-/g, ' '));
  const ageText = publicTerms.some(t => /famille|enfants|tout public/i.test(t)) ? clean(publicTerms.join(', ')) : '';
  const priceText = clean((`${description} ${$details.text()}`.match(/entrée libre|gratuit(?:e|s)?|prix libre|[0-9]+\s*(?:CHF|fr\.?)/i) || [''])[0]);
  const officialSources = [listing.url || SOURCES.echallensTourisme.url];
  $details.find('.cta-evenements a[href]').each((_, a) => {
    const href = canonicalUrl($(a).attr('href'), listing.url || SOURCES.echallensTourisme.url);
    if (href) officialSources.push(href);
  });
  return normalizeEvent({
    source: 'echallensTourisme', title, startDate: range.startDate || listing.startDate, endDate: range.endDate || listing.endDate || null,
    locationName: locationText || listing.placeText || 'Gros-de-Vaud', locationText: [locationText, listing.placeText].filter(Boolean).join(' | '), city,
    url: listing.url || SOURCES.echallensTourisme.url, description, ageText, priceText,
    tags: inferTags(`${title} ${description} ${typeTerms.join(' ')} ${listing.placeText || ''}`),
    sourceProvenance: `Echallens Région Tourisme agenda (${dateText || listing.dateText || listing.startDate})`,
    officialSources: uniqBy(officialSources, x => x),
    evidence: clean([dateText, listing.placeText, publicTerms.join(', '), typeTerms.join(', '), description, officialSources.slice(1).join(' ')].filter(Boolean).join(' | '))
  });
}

// Detail pages are fetched in parallel batches with a soft deadline: the old
// sequential loop (~9 listing pages + ~100 details) took ~25s idle but went past the
// 90s per-source guard under concurrent load, losing every event (TASK-204 2026-10-18).
// Listings whose detail is skipped/failed fall back to the listing-level event.
async function fetchEchallensTourismeDetails(listings, { concurrency = 8, deadlineMs = 60000, fetchPage = fetchHtml } = {}) {
  const started = Date.now();
  const fallback = listing => normalizeEvent({
    source: 'echallensTourisme', title: listing.title, startDate: listing.startDate, endDate: listing.endDate || null,
    locationName: listing.placeText || 'Gros-de-Vaud', locationText: listing.placeText || 'Gros-de-Vaud', city: listing.placeText || 'Echallens', url: listing.url,
    description: 'Événement régional relayé par Echallens Région Tourisme. Détails à confirmer sur la fiche officielle.',
    tags: inferTags(`${listing.title} ${listing.placeText} manifestation festival concert exposition terroir`),
    sourceProvenance: `Echallens Région Tourisme listing (${listing.dateText})`, officialSources: [listing.url], evidence: `${listing.dateText} | ${listing.placeText}`
  });
  const events = [];
  for (let i = 0; i < listings.length; i += concurrency) {
    const batch = listings.slice(i, i + concurrency);
    if (Date.now() - started > deadlineMs) { events.push(...batch.map(fallback), ...listings.slice(i + concurrency).map(fallback)); break; }
    const results = await Promise.all(batch.map(async listing => {
      let lastErr;
      for (let attempt = 0; attempt < 2; attempt++) {
        try { return parseEchallensTourismeDetail(await fetchPage(listing.url, 20000), listing); } catch (err) { lastErr = err; }
      }
      console.warn(`[echallensTourisme] detail fetch failed for ${listing.url}: ${lastErr.message}`);
      return fallback(listing);
    }));
    events.push(...results);
  }
  return events;
}

async function scrapeEchallensTourisme(maxPages = 9) {
  const listingMap = new Map();
  for (let page = 1; page <= maxPages; page++) {
    const pageUrl = echallensTourismePageUrl(page);
    const html = await fetchHtml(pageUrl, 30000);
    const listings = extractEchallensTourismeListings(html, pageUrl);
    for (const listing of listings) listingMap.set(listing.url + '|' + listing.startDate, listing);
    const $ = cheerio.load(html);
    const hasNext = $(`a[data-page="${page + 1}"]`).length > 0 || $('.wpgb-page-next a[href]').length > 0;
    if (!hasNext && page > 1) break;
  }
  const events = await fetchEchallensTourismeDetails([...listingMap.values()]);
  return uniqBy(events.filter(e => e.title && e.startDate && e.url), e => e.id);
}


function extractNeuchatelVilleListings(html, pageUrl = SOURCES.neuchatelVille.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('.event').each((_, el) => {
    const node = $(el);
    const a = node.find('.title a[href], a.event-detail-link[href], .image a[href]').first();
    const url = canonicalUrl(a.attr('href'), SOURCES.neuchatelVille.baseUrl);
    const title = stripLead(node.find('.title a').first().text() || a.attr('title') || node.find('img[alt]').attr('alt') || '');
    const description = stripLead(node.find('.description').text());
    const periodUid = node.find('.period-uid').val() || (url.match(/\/(\d+)$/) || [])[1] || '';
    const eventUid = node.find('.event-uid').val() || (url.match(/-(\d+)\//) || [])[1] || '';
    const periodTimestamp = node.find('.period-timestamp').val() || '';
    const eventTimestamp = node.find('.event-timestamp').val() || '';
    const dateText = stripLead(node.find('.header .date, .date').first().text());
    if (url && title && /\/agenda\/detail\//.test(url)) listings.push({ url, title, description, periodUid, eventUid, periodTimestamp, eventTimestamp, dateText });
  });
  return uniqBy(listings, x => `${x.url}|${x.periodUid || x.periodTimestamp || x.dateText}`);
}

function parseNeuchatelDateText(text = '') {
  const t = clean(text);
  const numeric = t.match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})(?:\s*(?:à|a|,)?\s*(\d{1,2})[:h](\d{2})?)?/i);
  if (numeric) {
    const date = `${numeric[3]}-${numeric[2].padStart(2, '0')}-${numeric[1].padStart(2, '0')}`;
    const time = numeric[4] ? `${numeric[4].padStart(2, '0')}:${(numeric[5] || '00').padStart(2, '0')}:00${zurichOffsetForDate(date)}` : '';
    return { startDate: time ? `${date}T${time}` : date, endDate: null };
  }
  const range = t.match(new RegExp(`du\\s+(\\d{1,2})\\s*(${MONTH_RE})?\\.?\\s+au\\s+(\\d{1,2})\\s*(${MONTH_RE})(?:\\s+(\\d{4}))?`, 'i'));
  if (range) {
    const year = range[5] || String(new Date().getFullYear());
    const startMonth = MONTHS[(range[2] || range[4]).toLowerCase()];
    const endMonth = MONTHS[range[4].toLowerCase()];
    return { startDate: `${year}-${startMonth}-${range[1].padStart(2, '0')}`, endDate: `${year}-${endMonth}-${range[3].padStart(2, '0')}` };
  }
  const date = parseFrenchDate(t, new Date().getFullYear());
  if (!date) return { startDate: null, endDate: null };
  const time = (t.match(/(?:à|a|,)?\s*(\d{1,2})[:h](\d{2})?/i) || []).slice(1);
  return { startDate: time[0] ? `${date}T${time[0].padStart(2, '0')}:${(time[1] || '00').padStart(2, '0')}:00${zurichOffsetForDate(date)}` : date, endDate: null };
}

function parseNeuchatelVilleDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const title = stripLead($('.event-detail h1').first().text() || listing.title);
  const description = stripLead($('.event-detail .description').first().text() || listing.description);
  const headerDate = stripLead($('.event-detail header .dates').first().text());
  const infos = $('.complementary-information .info').map((_, el) => stripLead($(el).text())).get().filter(Boolean);
  const dateInfo = infos.find(x => /\b(le|du):?\s*\d{1,2}[.\/]/i.test(x)) || headerDate || listing.dateText || '';
  const parsed = parseNeuchatelDateText(dateInfo);
  const headerVenue = (headerDate.split('|')[1] || '').trim();
  const address = infos.find(x => /\d{4}\s+Neuch/i.test(x) && !/t[ée]l[ée]phone|e-mail|@/i.test(x)) || '';
  const locationName = headerVenue || infos.find((x, idx) => idx > 1 && !/\d{4}\s+Neuch|t[ée]l[ée]phone|e-mail|@|^https?:|www\./i.test(x)) || 'Neuchâtel';
  const priceText = [description, ...infos].find(x => /gratuit|entrée libre|tarif|prix|collecte|chapeau|CHF/i.test(x)) || '';
  const officialLinks = $('.event-detail a[href]').map((_, a) => canonicalUrl($(a).attr('href'), SOURCES.neuchatelVille.baseUrl)).get()
    .filter(u => u && !/neuchatelville\.ch\/sortir-et-decouvrir\/agenda$/.test(u));
  const evidence = clean([dateInfo, locationName, address, priceText, listing.description].filter(Boolean).join(' | '));
  return { title, description, startDate: parsed.startDate, endDate: parsed.endDate, locationName, locationText: clean([locationName, address].filter(Boolean).join(', ')), city: 'Neuchâtel', priceText, officialSources: uniqBy([listing.url, ...officialLinks], x => x), evidence };
}

async function fetchNeuchatelVilleNextPage(loadMoreUrl, visiblePeriods, fromTimestamp, limit = 9) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const body = new URLSearchParams({
      'tx_culturoscope_list[fromTimestamp]': fromTimestamp,
      'tx_culturoscope_list[limit]': String(limit),
      'tx_culturoscope_list[visiblePeriods]': visiblePeriods
    });
    const res = await fetch(loadMoreUrl, { method: 'POST', signal: controller.signal, headers: { 'user-agent': 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', referer: SOURCES.neuchatelVille.url, 'x-requested-with': 'XMLHttpRequest', 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body });
    if (!res.ok) throw new Error(`${loadMoreUrl} -> HTTP ${res.status}`);
    return await res.text();
  } finally { clearTimeout(timer); }
}

async function scrapeNeuchatelVille(maxPages = 8) {
  const firstHtml = await fetchHtml(SOURCES.neuchatelVille.url, 30000);
  const $first = cheerio.load(firstHtml);
  let loadMoreUrl = canonicalUrl($first('#load-more-url').val(), SOURCES.neuchatelVille.baseUrl);
  let listings = extractNeuchatelVilleListings(firstHtml, SOURCES.neuchatelVille.url);
  let html = firstHtml;
  for (let page = 2; page <= maxPages && loadMoreUrl; page++) {
    const $ = cheerio.load(html);
    const visiblePeriods = listings.map(x => x.periodUid).filter(Boolean).join(',');
    const fromTimestamp = (listings[listings.length - 1] || {}).periodTimestamp || $('.event:last-child .period-timestamp').val();
    if (!fromTimestamp || !visiblePeriods) break;
    html = await fetchNeuchatelVilleNextPage(loadMoreUrl, visiblePeriods, fromTimestamp, 9);
    const more = extractNeuchatelVilleListings(html, SOURCES.neuchatelVille.url);
    if (!more.length) break;
    listings = uniqBy([...listings, ...more], x => `${x.url}|${x.periodUid || x.periodTimestamp || x.dateText}`);
    if (!/show-load-more-button/.test(html)) break;
  }
  const events = [];
  for (let i = 0; i < listings.length; i += 6) {
    const batch = listings.slice(i, i + 6);
    const parsed = await Promise.all(batch.map(async listing => {
      try { return { listing, detail: parseNeuchatelVilleDetail(await fetchHtml(listing.url, 18000), listing) }; }
      catch { return { listing, detail: parseNeuchatelVilleDetail('', listing) }; }
    }));
    for (const { listing, detail } of parsed) {
      const startDate = detail.startDate || parseNeuchatelDateText(listing.dateText).startDate;
      if (!startDate) continue;
      events.push(normalizeEvent({
        source: 'neuchatelVille', url: listing.url, title: detail.title || listing.title, startDate, endDate: detail.endDate,
        locationName: detail.locationName || 'Neuchâtel', locationText: detail.locationText || 'Neuchâtel', city: 'Neuchâtel',
        description: detail.description || listing.description, priceText: detail.priceText, officialSources: detail.officialSources || [listing.url],
        sourceProvenance: `Ville de Neuchâtel agenda / Culturoscope: ${SOURCES.neuchatelVille.url}`,
        evidence: detail.evidence || listing.description
      }));
    }
  }
  return uniqBy(events, e => e.id);
}

function extractLePommierListings(html, pageUrl = SOURCES.lePommier.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('.eventv2-grid a.grid-item[href], .eventv2-grid-wrapper a.grid-item[href]').each((_, a) => {
    const $a = $(a);
    const url = canonicalUrl($a.attr('href'), pageUrl);
    if (!url || !/\/event\/\d+/.test(url)) return;
    const title = clean($a.find('.content').attr('title') || $a.attr('title') || $a.find('.title').text() || $a.find('.contentWrapper').children().last().text());
    const dateText = clean($a.find('.date').first().text());
    const typeText = clean($a.find('.type').first().text() || $a.find('.band').first().text());
    const epoch = Number($a.attr('data-date'));
    const startDate = Number.isFinite(epoch) && epoch > 0 ? new Date(epoch * 1000).toISOString().slice(0, 10) : isoDate(parseFrenchDate(dateText, 2027), dateText);
    if (!title) return;
    listings.push({ title, url, dateText, typeText, startDate });
  });
  return uniqBy(listings, x => x.url);
}

function lePommierInfoValue(text, label, nextLabels = []) {
  const labels = [label, ...nextLabels].map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const stop = labels.slice(1).join('|') || 'Billetterie|Les horaires et tarifs';
  const re = new RegExp(`${labels[0]}\\s+(.+?)(?=\\s+(?:${stop})\\s+|$)`, 'i');
  const m = clean(text).match(re);
  return m ? clean(m[1]) : '';
}

function parseLePommierDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const pageText = clean($('body').text());
  const title = clean(listing.title || $('h1').first().text().replace(/^(?:Le|Du)\s+\d{1,2}\s+\S+\.?\s+(?:au\s+\d{1,2}\s+\S+\.?\s+)?/i, '').replace(/\s+(Théâtre|Impro|Musique|Danse|Festival d'impro)$/i, '') || $('title').text().replace(/- Le Pommier.*/i, ''));
  const url = listing.url || $('link[rel="canonical"]').attr('href') || SOURCES.lePommier.url;
  const ageText = lePommierInfoValue(pageText, 'Age conseillé', ['Durée', 'Made in', 'Lieu']);
  const duration = lePommierInfoValue(pageText, 'Durée', ['Made in', 'Lieu']);
  const locationBlock = lePommierInfoValue(pageText, 'Lieu', ['Billetterie']);
  const genre = lePommierInfoValue(pageText, 'Genre', ["Type d'événement", 'Age conseillé', 'Durée']);
  const eventType = lePommierInfoValue(pageText, "Type d'événement", ['Age conseillé', 'Durée']);
  const descMatch = pageText.match(/Billetterie\s+(.+?)\s+Les horaires et tarifs\s+/i);
  const description = clean([descMatch?.[1] || '', duration ? `Durée: ${duration}` : '', genre || '', eventType || ''].filter(Boolean).join(' | '));
  const tariffMatch = pageText.match(/Les horaires et tarifs\s+(.+?)(?=\s+Distribution\s+|\s+Soutiens et production\s+|\s+Teaser\s+|\s+Cela pourrait vous intéresser\s+|$)/i);
  const tariffText = clean(tariffMatch?.[1] || '');
  const priceText = clean((tariffText.match(/(?:Jeune public\s+)?(?:Tarif|Ecole|École|Abonnement|AG Culturel|gratuit).+/i) || [tariffText]).at(0));
  const occurrences = [];
  const dateLineRe = new RegExp(`(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\\s+\\d{1,2}\\s+(?:${MONTH_RE})\\.?\\s+\\d{4}\\s+à\\s+\\d{1,2}\\s*h(?:\\s*\\d{2})?`, 'gi');
  for (const m of tariffText.matchAll(dateLineRe)) {
    const line = clean(m[0]);
    const date = parseFrenchDate(line, 2027);
    if (date) occurrences.push({ line, startDate: isoDate(date, line) });
  }
  if (!occurrences.length && listing.startDate) occurrences.push({ line: listing.dateText || listing.startDate, startDate: listing.startDate });
  return occurrences.map(occ => normalizeEvent({
    source: 'lePommier',
    title,
    startDate: occ.startDate,
    endDate: null,
    locationName: 'Le Pommier',
    locationText: locationBlock || 'Le Pommier, Rue du Pommier 9, 2000 Neuchâtel',
    city: 'Neuchâtel',
    url,
    description,
    ageText,
    priceText,
    tags: ['culture', 'indoor'],
    sourceProvenance: `Le Pommier saison jeune public (${listing.dateText || occ.line})`,
    officialSources: [url],
    evidence: clean([listing.typeText, eventType, ageText, duration, occ.line, priceText, description].filter(Boolean).join(' | '))
  }));
}

async function scrapeLePommier() {
  const html = await fetchHtml(SOURCES.lePommier.url, 30000);
  const listings = extractLePommierListings(html, SOURCES.lePommier.url);
  const events = [];
  for (const listing of listings) {
    try {
      const detailHtml = await fetchHtml(listing.url, 30000);
      events.push(...parseLePommierDetail(detailHtml, listing));
    } catch (err) {
      console.warn(`[lePommier] detail fetch failed for ${listing.url}: ${err.message}`);
      events.push(...parseLePommierDetail('', listing));
    }
  }
  return { events: uniqBy(events, e => e.id), note: `${events.length} Le Pommier young-audience occurrence(s) from ${listings.length} listing(s)` };
}

function bennoSeasonYearFromMonth(month) {
  const m = Number(month);
  return m >= 9 ? 2026 : 2027;
}

function parseBennoDateWithoutYear(text) {
  const date = parseFrenchDate(clean(text).normalize('NFC'), 2026);
  if (!date) return null;
  const month = date.slice(5, 7);
  return `${bennoSeasonYearFromMonth(month)}-${month}-${date.slice(8, 10)}`;
}

function bennoSlug(title = '') {
  return titleKey(title).replace(/\s+/g, '-').slice(0, 80) || sha(title);
}

function extractTheatreBennoBessonListings(html, pageUrl = SOURCES.theatreBennoBesson.url) {
  const $ = cheerio.load(html);
  const events = [];
  const seen = new Set();
  const byId = id => $(`[id="${String(id).replace(/"/g, '\"')}"]`);
  const textById = id => clean(byId(id).text()).normalize('NFC');

  $('[id^="comp-mbunoa8k__item"]').each((_, root) => {
    const id = ($(root).attr('id') || '').replace(/^comp-mbunoa8k__item/, '');
    if (!id) return;
    const dateText = textById(`comp-mbunoa8p2__item${id}`);
    let title = textById(`comp-mbunoa8s__item${id}`);
    let company = textById(`comp-mbunp8b8__item${id}`);
    const categoryAge = textById(`comp-mbunoa8t2__item${id}`);
    const schoolNote = textById(`comp-mbunqfsw__item${id}`);
    if (/[-–]\s*$/.test(title) && company) { title = `${title} ${company}`; company = ''; }
    const date = parseBennoDateWithoutYear(dateText);
    const detailUrl = canonicalUrl(byId(`comp-mbuo7ime1__item${id}`).find('a[href*="/programme-26-27/"]').attr('href') || '', pageUrl)
      || `${pageUrl}#${bennoSlug(title)}`;
    const ageText = (categoryAge.match(/d[èe]s\s*\d+\s*ans/i) || [''])[0];
    if (!title || !date) return;
    const key = `${title}|${date}`;
    if (seen.has(key)) return; seen.add(key);
    events.push(normalizeEvent({
      source: 'theatreBennoBesson', title, startDate: date,
      locationName: 'Théâtre Benno Besson', locationText: 'Théâtre Benno Besson, Yverdon-les-Bains', city: 'Yverdon-les-Bains',
      url: detailUrl, ageText, priceText: '',
      description: clean([company, categoryAge, schoolNote].filter(Boolean).join(' — ')),
      evidence: clean([dateText, title, company, categoryAge, schoolNote, detailUrl].filter(Boolean).join(' | ')),
      sourceProvenance: `${pageUrl} — page Jeune Public Wix statique`,
      officialSources: [pageUrl, detailUrl]
    }));
  });

  $('[id^="comp-mbyu0lxn__item"]').each((_, root) => {
    const id = ($(root).attr('id') || '').replace(/^comp-mbyu0lxn__item/, '');
    if (!id) return;
    const category = textById(`comp-mbyu0lyi__item${id}`);
    const title = textById(`comp-mbyu0lyy__item${id}`);
    const company = textById(`comp-mbyu0lz3__item${id}`);
    const dateAge = textById(`comp-mbyu0lz52__item${id}`);
    const date = parseFrenchDate(dateAge, 2027);
    const ageText = (dateAge.match(/d[èe]s\s*\d+\s*ans/i) || [''])[0];
    if (!title || !date) return;
    const key = `${title}|${date}`;
    if (seen.has(key)) return; seen.add(key);
    const eventUrl = `${pageUrl}#${bennoSlug(title)}`;
    events.push(normalizeEvent({
      source: 'theatreBennoBesson', title, startDate: date,
      locationName: 'Théâtre Benno Besson', locationText: 'Théâtre Benno Besson, Yverdon-les-Bains', city: 'Yverdon-les-Bains',
      url: eventUrl, ageText, priceText: '',
      description: clean([company, category, dateAge].filter(Boolean).join(' — ')),
      evidence: clean([category, title, company, dateAge].filter(Boolean).join(' | ')),
      sourceProvenance: `${pageUrl} — bloc Spectacles à venir`,
      officialSources: [pageUrl]
    }));
  });
  return events;
}

async function scrapeTheatreBennoBesson() {
  const html = await fetchHtml(SOURCES.theatreBennoBesson.url, 30000);
  return extractTheatreBennoBessonListings(html, SOURCES.theatreBennoBesson.url);
}


function parseEchandoleDateText(text, fallbackYear = 2026) {
  const t = clean(text);
  const date = parseNumericDate(t, fallbackYear);
  return isoDateZurich(date, t);
}

function extractEchandoleListings(html, pageUrl = SOURCES.echandole.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('.event-item').each((_, item) => {
    const $item = $(item);
    const url = canonicalUrl($item.find('a[href*="/spectacles/"]').first().attr('href'), pageUrl);
    const title = clean($item.find('h2').first().text());
    if (!url || !title) return;
    const dateTexts = $item.find('.date').map((__, d) => clean($(d).text())).get().filter(Boolean);
    const category = clean($item.find('.infos.category').first().text());
    const infos = $item.find('.infos').map((__, info) => clean($(info).text())).get().filter(Boolean);
    const ageText = infos.find(x => /d[èe]s\s*\d+\s*ans|tout public|famille/i.test(x)) || '';
    listings.push({ title, url, dateTexts, category, ageText, rawText: clean($item.text()) });
  });
  return uniqBy(listings, l => `${l.url}|${l.title}|${l.dateTexts.join(',')}`);
}

function parseEchandoleDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const $scope = $('.single-event').length ? $('.single-event') : $('body');
  const title = clean($scope.find('h1').first().text() || listing.title || $('title').text().split('|')[0]);
  const subtitle = clean($scope.find('h1').first().next('p').text());
  const dateTexts = $scope.find('.date').map((_, d) => clean($(d).text())).get().filter(Boolean);
  const occurrenceDates = (dateTexts.length ? dateTexts : (listing.dateTexts || []))
    .map(t => parseEchandoleDateText(t, 2026)).filter(Boolean);
  const infos = $scope.find('.infos').map((_, info) => clean($(info).text())).get().filter(Boolean);
  const category = clean($scope.find('.infos.category').first().text() || listing.category || '');
  const ageText = infos.find(x => /d[èe]s\s*\d+\s*ans|tout public|famille/i.test(x)) || listing.ageText || '';
  const durationText = infos.find(x => /\b\d+\s*min\b|\b\d+h\b/i.test(x)) || '';
  const priceText = infos.find(x => /tarif|gratuit|chf|\.\-/i.test(x)) || '';
  const paragraphs = $scope.find('p.wp-block-paragraph').map((_, p) => clean($(p).text())).get()
    .filter(t => t && !/^texte, mise en scène/i.test(t) && !/^ecouter le podcast/i.test(t));
  const description = clean([subtitle, category, durationText, ...paragraphs.slice(0, 3)].filter(Boolean).join(' '));
  const evidence = clean([...(dateTexts.length ? dateTexts : listing.dateTexts || []), category, ageText, durationText, priceText].filter(Boolean).join(' | '));
  const dates = occurrenceDates.length ? occurrenceDates : [null];
  return dates.map((startDate, idx) => normalizeEvent({
    source: 'echandole',
    title,
    startDate,
    locationName: "Théâtre de L'Échandole",
    locationText: "Théâtre de L'Échandole, Le Château, Yverdon-les-Bains",
    city: 'Yverdon-les-Bains',
    url: listing.url || $('link[rel="canonical"]').attr('href') || SOURCES.echandole.url,
    description,
    ageText,
    priceText,
    tags: inferTags(`${title} ${description} théâtre spectacle famille ${ageText}`),
    evidence: evidence || clean($scope.text()).slice(0, 600),
    sourceProvenance: `L'Échandole official agenda/detail page${idx > 0 ? ` occurrence ${idx + 1}` : ''}`
  }));
}

async function scrapeEchandole() {
  const html = await fetchHtml(SOURCES.echandole.url, 30000);
  const listings = extractEchandoleListings(html, SOURCES.echandole.url);
  const events = [];
  for (const listing of listings) {
    try {
      const detailHtml = await fetchHtml(listing.url, 25000);
      events.push(...parseEchandoleDetail(detailHtml, listing));
    } catch (err) {
      for (const dateText of listing.dateTexts || []) {
        events.push(normalizeEvent({
          source: 'echandole', title: listing.title, startDate: parseEchandoleDateText(dateText, 2026),
          locationName: "Théâtre de L'Échandole", locationText: "Théâtre de L'Échandole, Le Château, Yverdon-les-Bains", city: 'Yverdon-les-Bains',
          url: listing.url, description: listing.category || listing.rawText, ageText: listing.ageText || '', evidence: `Listing fallback: ${listing.rawText}`
        }));
      }
      console.warn(`[echandole] detail fetch failed for ${listing.url}: ${err.message}`);
    }
  }
  return uniqBy(events.filter(e => e.title && e.url && e.startDate), e => e.id);
}

function leProgrammeVaudPageUrl(page = 1) {
  return page <= 1 ? SOURCES.leProgrammeVaudKids.url : `${SOURCES.leProgrammeVaudKids.url}?page=${page}`;
}

function parseLeProgrammeVaudDateText(text, fallbackYear = 2026) {
  const t = clean(text);
  const occurrences = [];
  const range = t.match(new RegExp(`Du\\s+(\\d{1,2})\\s+au\\s+(\\d{1,2})\\s+(${MONTH_RE})\\s+(\\d{4})(?:\\s+à\\s+([^,;]+))?`, 'i'));
  if (range) {
    const year = range[4];
    const month = MONTHS[range[3].toLowerCase()];
    const startDate = `${year}-${month}-${range[1].padStart(2, '0')}`;
    const endDate = `${year}-${month}-${range[2].padStart(2, '0')}`;
    occurrences.push({ startDate: isoDateZurich(startDate, range[5] || ''), endDate, dateText: t });
    return occurrences;
  }
  const date = parseFrenchDate(t, fallbackYear);
  if (!date) return occurrences;
  const afterA = clean((t.match(/à\s+(.+)$/i) || [])[1] || '');
  const times = afterA.match(/\d{1,2}\s*[:h]\s*\d{2}/g) || [];
  if (times.length) {
    for (const time of times) occurrences.push({ startDate: isoDateZurich(date, time), endDate: null, dateText: t });
  } else {
    occurrences.push({ startDate: date, endDate: null, dateText: t });
  }
  return occurrences;
}

function extractLeProgrammeVaudListings(html, pageUrl = SOURCES.leProgrammeVaudKids.url) {
  const $ = cheerio.load(html);
  const listings = [];
  $('a.card-spectacle[href]').each((_, a) => {
    const $a = $(a);
    const url = canonicalUrl($a.attr('href'), pageUrl);
    if (!url) return;
    const title = clean($a.find('.card-title').first().text() || $a.attr('title'));
    const cardText = clean($a.text());
    const metaText = clean($a.find('.card-text').first().text());
    const description = clean($a.find('.card-description').first().text());
    const category = clean($a.find('.card-tags li').map((_, li) => clean($(li).text())).get().join(' | '));
    const dateLine = clean((metaText.match(new RegExp(`(?:Le|Du)\\s+.+?(?:${MONTH_RE})\\s+\\d{4}(?:\\s+à\\s+(?:\\d{1,2}\\s*[:h]\\s*\\d{2}(?:\\s+et\\s+)?)+)?`, 'i')) || [])[0] || '');
    const locationText = clean(dateLine ? metaText.replace(dateLine, '') : metaText);
    const ageText = clean((description.match(/(?:D[èe]s\s*\d+\s*ans|Tout public|Famille)[^.]*/i) || [])[0] || 'Spectacle pour enfant / famille');
    const occurrences = parseLeProgrammeVaudDateText(dateLine, 2026);
    if (title && occurrences.length) listings.push({ title, url, dateLine, locationText, description, category, ageText, occurrences, rawText: cardText });
  });
  return uniqBy(listings, x => `${x.url}|${x.dateLine}`);
}

function leProgrammeCityFromLocation(text = '') {
  const t = clean(text);
  const known = cityFromLocation(t, '');
  if (known) return known;
  const commaCity = clean((t.match(/,\s*([^,]+)$/) || [])[1] || '');
  if (commaCity && commaCity.length <= 40 && !/\d/.test(commaCity)) return commaCity;
  const postal = clean((t.match(/\b\d{4}\s+([A-ZÀ-Ÿ][A-Za-zÀ-ÿ'’ -]{2,40})/) || [])[1] || '');
  return postal;
}

function parseLeProgrammeVaudDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const bodyText = clean($('body').text());
  const canonical = $('link[rel="canonical"]').attr('href') || listing.url || SOURCES.leProgrammeVaudKids.url;
  const h1 = clean($('h1').first().text());
  const title = clean(h1 || listing.title || $('title').text().split('-')[0]);
  const eventType = clean($('a[href*="/spectacle-enfants"], .breadcrumb, .card-time-rotate').first().text()) || 'Enfant et famille';
  const duration = clean((bodyText.match(/Durée\s*:\s*([^\n]+?)(?:\s+Entrée|\s+Dates|\s+Infos pratiques|$)/i) || [])[1] || '');
  const priceText = clean((bodyText.match(/(?:Entrée libre|Gratuit|\d+\s*CHF[^.\n]*|Tarif[^.\n]*|prix des ateliers[^.\n]*)/i) || [])[0] || listing.priceText || '');
  const detailDateBlock = clean((bodyText.match(/Dates & horaires\s+(.+?)\s+Infos pratiques/i) || [])[1] || '');
  const occurrences = detailDateBlock ? parseLeProgrammeVaudDateText(detailDateBlock, 2026) : (listing.occurrences || []);
  const infoBlock = clean((bodyText.match(/Infos pratiques\s+(.+?)\s+Lieu de l’événement/i) || [])[1] || '');
  const venueBlock = clean((bodyText.match(/Lieu de l’événement\s+(.+?)\s+(?:Contact|Pour s’y rendre|Agenda|$)/i) || [])[1] || '');
  const locationText = clean(venueBlock || infoBlock || listing.locationText || 'Canton de Vaud');
  const firstSentence = clean((bodyText.split('Galerie de photos')[0] || bodyText).split('Lieu de l’événement').pop() || listing.description || '');
  const description = clean([listing.category, eventType, duration ? `Durée: ${duration}` : '', listing.description, firstSentence].filter(Boolean).join(' | ')).slice(0, 900);
  const ageText = clean((description.match(/(?:D[èe]s\s*\d+\s*ans|Tout public|Famille)[^.|]*/i) || [])[0] || listing.ageText || 'Spectacle pour enfant / famille');
  return (occurrences.length ? occurrences : (listing.occurrences || [])).map((occ, idx) => normalizeEvent({
    source: 'leProgrammeVaudKids',
    title,
    startDate: occ.startDate,
    endDate: occ.endDate || null,
    locationName: clean((locationText.split(/\d{4}|Contact|Durée/)[0] || listing.locationText || '').replace(/Durée\s*:.*/i, '')),
    locationText,
    city: leProgrammeCityFromLocation(locationText) || leProgrammeCityFromLocation(listing.locationText || ''),
    url: canonical,
    description,
    ageText,
    priceText,
    tags: inferTags(`${title} ${description} spectacle enfant famille théâtre musique cirque`),
    sourceProvenance: `leprogramme.ch Vaud spectacle-enfants aggregator${idx > 0 ? ` occurrence ${idx + 1}` : ''}`,
    officialSources: [canonical],
    evidence: clean([listing.dateLine, occ.dateText, locationText, ageText, priceText, listing.category, duration].filter(Boolean).join(' | '))
  }));
}

async function scrapeLeProgrammeVaudKids(maxPages = 6) {
  const listings = [];
  for (let page = 1; page <= maxPages; page++) {
    const url = leProgrammeVaudPageUrl(page);
    try {
      const html = await fetchHtml(url, 30000);
      const pageListings = extractLeProgrammeVaudListings(html, url);
      listings.push(...pageListings);
      if (!pageListings.length) break;
    } catch (err) {
      console.warn(`[leProgrammeVaudKids] listing page ${page} failed: ${err.message}`);
      break;
    }
  }
  const events = [];
  const uniqueListings = uniqBy(listings, x => x.url);
  for (let i = 0; i < uniqueListings.length; i += 6) {
    const batch = uniqueListings.slice(i, i + 6);
    const batchEvents = await Promise.all(batch.map(async (listing) => {
      try {
        const detailHtml = await fetchHtml(listing.url, 15000);
        return parseLeProgrammeVaudDetail(detailHtml, listing);
      } catch (err) {
        console.warn(`[leProgrammeVaudKids] detail fetch failed for ${listing.url}: ${err.message}`);
        return listing.occurrences.map(occ => normalizeEvent({
          source: 'leProgrammeVaudKids', title: listing.title, startDate: occ.startDate, endDate: occ.endDate || null,
          locationName: listing.locationText, locationText: listing.locationText, city: leProgrammeCityFromLocation(listing.locationText),
          url: listing.url, description: clean([listing.category, listing.description].filter(Boolean).join(' | ')),
          ageText: listing.ageText, evidence: `Listing fallback: ${listing.rawText}`, sourceProvenance: 'leprogramme.ch Vaud spectacle-enfants listing fallback'
        }));
      }
    }));
    events.push(...batchEvents.flat());
  }
  return uniqBy(events.filter(e => e.title && e.url && e.startDate), e => e.id);
}

function extractTheatreDuPassageDetailLinks(html, pageUrl = SOURCES.theatreDuPassage.listUrl) {
  const $ = cheerio.load(html);
  const links = new Map();
  $('a[href*="/programme/detail/"]').each((_, a) => {
    const href = $(a).attr('href');
    const url = canonicalUrl(href, pageUrl);
    const text = clean($(a).text());
    const title = clean(text.replace(/^(?:LU|MA|ME|JE|VE|SA|DI)?\s*\d{1,2}(?:\s*-\s*(?:LU|MA|ME|JE|VE|SA|DI)?\s*\d{1,2})?\s+(?:JAN|FÉV|FEV|MARS|AVRIL|MAI|JUIN|JUIL|AOÛT|AOUT|SEPT|OCT|NOV|DÉC|DEC)\s*\d{2}/i, '').replace(/^(?:Famille|Théâtre|Théâtre d’ombres|Théâtre de marionnettes|Cirque|Danse|Musique|Humour|Marionnettes|[^A-ZÀ-Ÿ]{0,30})/i, ''));
    const slugTitle = clean((href || '').split('/').pop().replace(/^\d+-/, '').replace(/-/g, ' '));
    for (const key of [title, slugTitle]) if (key) links.set(titleKey(key), url);
  });
  return links;
}

function extractTheatreDuPassageFamilyListings(html) {
  const $ = cheerio.load(html);
  const listings = [];
  $('input[name="evenements_dates_id[]"]').each((_, input) => {
    const id = clean($(input).attr('value') || '');
    const title = clean($(input).attr('aria-label') || '');
    const rowText = clean($(input).parent().text());
    const m = rowText.match(/-\s*(\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\s+\d{4})\s*-\s*(\d{1,2}:\d{2})/i);
    const date = m ? parseFrenchDate(m[1], 2026) : null;
    if (id && title && date) listings.push({ id, title, rowText, startDate: isoDateZurich(date, m[2]) });
  });
  return listings;
}

function parseTheatreDuPassageDetail(html, listing = {}) {
  const $ = cheerio.load(html);
  const bodyText = clean($('body').text());
  const title = clean($('h1,h2').filter((_, el) => clean($(el).text()).toLowerCase() === (listing.title || '').toLowerCase()).first().text()) || listing.title;
  const genre = clean($('body').text().match(/(?:Théâtre d’ombres|Théâtre de marionnettes|Famille, Théâtre|Famille|Cirque|Danse|Théâtre)/i)?.[0] || 'Famille / théâtre');
  const duration = clean((bodyText.match(/Durée\s*([^Â]+?)(?:Âge|Lieu|Par le|$)/i) || [])[1] || '');
  const ageText = clean((bodyText.match(/Âge\s*([^L]+?)(?:Lieu|Par le|$)/i) || [])[1] || 'Famille');
  const venue = clean((bodyText.match(/Lieu\s*([^P]+?)(?:Par le|Quitter|\w+ la vie|$)/i) || [])[1] || 'Théâtre du Passage');
  const description = clean((bodyText.split(venue).pop() || bodyText).replace(/Texte et mise en scène.*$/i, '').slice(0, 1200));
  const priceText = clean(bodyText.match(/Tarif plein\s*\d+\.-\s*Tarif réduit\s*\d+\.-\s*Tarif enfant\s*\d+\.-/i)?.[0] || 'Pass’famille: enfant 10.–, adulte -30%; tarifs page détail disponibles');
  return normalizeEvent({
    source: 'theatreDuPassage',
    title,
    startDate: listing.startDate,
    locationName: 'Théâtre du Passage',
    locationText: `Théâtre du Passage, ${venue}, Passage Maximilien-de-Meuron 4, 2000 Neuchâtel`,
    city: 'Neuchâtel',
    url: listing.url || SOURCES.theatreDuPassage.url,
    description: clean(`${genre}. ${duration ? `Durée ${duration}. ` : ''}${description}`),
    ageText,
    priceText,
    tags: inferTags(`${title} ${genre} ${description} famille enfants théâtre marionnettes`),
    evidence: clean(`Pass’famille officiel. ${listing.rowText || ''}. ${ageText ? `Âge: ${ageText}.` : ''} ${duration ? `Durée: ${duration}.` : ''} ${priceText}`)
  });
}

async function scrapeTheatreDuPassage() {
  const [familyHtml, listHtml] = await Promise.all([
    fetchHtml(SOURCES.theatreDuPassage.url, 30000),
    fetchHtml(SOURCES.theatreDuPassage.listUrl, 30000).catch(() => '')
  ]);
  const detailLinks = extractTheatreDuPassageDetailLinks(listHtml);
  const listings = extractTheatreDuPassageFamilyListings(familyHtml).map(item => ({
    ...item,
    url: detailLinks.get(titleKey(item.title)) || `${SOURCES.theatreDuPassage.url}#event-${item.id}`
  }));
  const events = [];
  const detailCache = new Map();
  for (const listing of listings) {
    try {
      if (!detailCache.has(listing.url) && /\/programme\/detail\//.test(listing.url)) detailCache.set(listing.url, await fetchHtml(listing.url, 25000));
      const detailHtml = detailCache.get(listing.url) || familyHtml;
      events.push(parseTheatreDuPassageDetail(detailHtml, listing));
    } catch (err) {
      events.push(normalizeEvent({
        source: 'theatreDuPassage', title: listing.title, startDate: listing.startDate,
        locationName: 'Théâtre du Passage', locationText: 'Théâtre du Passage, Passage Maximilien-de-Meuron 4, 2000 Neuchâtel', city: 'Neuchâtel',
        url: listing.url, description: 'Spectacle estampillé Pass’famille au Théâtre du Passage.', ageText: 'Famille',
        priceText: 'Pass’famille: enfant 10.–, adulte -30%', evidence: `Pass’famille listing fallback: ${listing.rowText}`
      }));
    }
  }
  return uniqBy(events.filter(e => e.title && e.startDate), e => e.id);
}

// Wine/tasting vocabulary marks an adult outing (accords mets-vins, dégustations,
// salons) — unless it is a family-compatible terroir happening, which Johan asks for
// explicitly (caves ouvertes, fêtes/marchés du terroir, vendanges, torrées).
// Boundaries are Unicode-aware on purpose: the former bare `vin` substring rejected
// "Vincent", "vintage" or "une vingtaine d'encaveurs", and ASCII `\b` never matches
// after "é" (so "Marché de Noël" slipped past a `\bmarché\b` exemption).
// The happening-type cue is read from the title only (a tasting page often says it
// "fête ses 20 ans"); the description only counts for an explicit family cue.
// "vin chaud" at a buvette does not make an event adult-focused.
function isAdultAlcoholFocused(e) {
  const text = `${e.title} ${e.description}`.replace(/\bvins?\s+chauds?\b/giu, '');
  if (!/caves?\s+ouvertes?|(?<!\p{L})vins?(?!\p{L})|vigneron|d[ée]gustation/iu.test(text)) return false;
  // « Portes ouvertes » is the domaine-side name for caves ouvertes; « féerie de Noël »
  // is a Christmas fair (Swiss Wine Vaud lists both), not an adult tasting.
  const happening = /(?:caves?|portes?)\s+ouvertes?|f[ée]e?rie\s+de\s+no[eë]l|(?<!\p{L})(?:f[êe]tes?|march[ée]s|marché|festival|torr[ée]e|vendanges?)(?!\p{L})/iu;
  const familyCue = /petits et grands|en famille|(?<!\p{L})(?:enfants?|familles?)(?!\p{L})/iu;
  return !(happening.test(e.title) || familyCue.test(e.description || ''));
}

function rejectionReason(e, window) {
  if (e.source === 'manualJohan' && !['confirmed', 'verified'].includes(e.confidenceStatus || e.status || 'candidate')) return `manual_${e.confidenceStatus || e.status || 'candidate'}`;
  if (!e.url) return 'missing_url';
  if (!e.title || /contact|horaires d'ouverture|agenda des manifestations|accueil/i.test(e.title)) return 'navigation_or_empty_title';
  if (looksLikeNonEvent(e)) return 'non_event_or_administrative';
  if (!e.startDate) return 'missing_date';
  const date = e.startDate.slice(0,10);
  const end = (e.endDate || e.startDate).slice(0,10);
  if ((end < window.start || date >= window.endExclusive) && !isFridayEveningEvent(e, window)) return `outside_window_${window.start}_${window.endExclusive}`;
  if (!e.locationText && !e.city) return 'missing_location';
  const distance = estimateDistanceKm(e);
  if (distance != null && distance > 60) return `too_far_${distance}km`;
  if (isAdultAlcoholFocused(e)) return 'adult_or_alcohol_focused';
  if (isLateAdultLeaningEvent(e)) return 'late_evening_not_family';
  if (isVagueLongRunningNonFamilyEvent(e)) return 'too_vague_not_family_enough';
  const age = ageFitDetail(e);
  if (!age.andy.compatible || !age.lennon.compatible) return 'age_mismatch';
  return null;
}

function scoreEvent(e, window) {
  const age = ageFitDetail(e);
  const date = dateFitDetail(e, window);
  const location = locationFitDetail(e);
  const interest = interestFitDetail(e);
  const confidence = confidenceDetail(e);
  const total = Math.min(100, age.andy.score + age.lennon.score + date.score + location.score + interest.score + confidence.score);
  const childCentric = hasChildCentricSignal(e);
  return {
    total,
    components: {
      ageFitAndy: age.andy.score,
      ageFitLennon: age.lennon.score,
      dateWeekendFit: date.score,
      locationTravelBurden: location.score,
      interestFit: interest.score,
      practicalConfidence: confidence.score
    },
    details: { age, date, location, interest, confidence },
    reasons: buildFitReasons(e, { age, date, location, interest, confidence }),
    caveats: buildCaveats(e, { age, date, location, interest, confidence }),
    label: total >= 70 && childCentric ? 'recommandé' : 'option secondaire'
  };
}

// --- Two-stage scoring (TASK-229) ---------------------------------------------
// Stage 1: cheap score on listing-only fields, computed for every accepted event
// (no network). Stage 2: for promising *and* data-poor candidates only, fetch the
// detail page, enrich description/age/price/tags, and re-score. Capped per run and
// robust — any fetch/parse failure falls back cleanly to the stage-1 score.
const TWO_STAGE_CONFIG = {
  enabled: true,
  stage1Threshold: 45,   // stage-1 total at/above which a candidate is "promising"
  topNPerSource: 3,      // also enrich the top-N per source even if below threshold
  maxDetailFetches: 25,  // hard cap on detail fetches per run
  detailTimeoutMs: 15000
};

// Listing-only projection of an event: strips fields that realistically only exist
// on a detail page (long description, explicit age/price) and re-derives tags from
// the title + location alone. Stage-1 scoring runs on this so its number reflects
// "what the scraper listing gives us", independent of any accidental enrichment.
function listingView(e) {
  const listingTags = inferTags(`${e.title} ${e.locationText || e.city || ''}`);
  return {
    ...e,
    description: '',
    ageMin: null,
    ageMax: null,
    ageText: '',
    priceText: '',
    tags: listingTags
  };
}

function scoreEventStage1(e, window) {
  const s = scoreEvent(listingView(e), window);
  s.stage = 1;
  s.stage1Total = s.total;
  return s;
}

// True when the event lacks detail-only signals that a detail fetch could add.
function isDataPoor(e) {
  const thinDescription = clean(e.description || '').length < 60;
  const noAge = e.ageMin == null && e.ageMax == null && !clean(e.ageText || '');
  const noPrice = !clean(e.priceText || '');
  return thinDescription || noAge || noPrice;
}

// Only real http(s) detail pages are fetchable — skip manual:// and empty URLs.
function isEnrichableUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

// Generic detail-page extractor. Sources have bespoke parseXxxDetail() for their
// own listing→detail flows; this is the fallback used by the conditional enrichment
// layer for aggregator events (e.g. j3l) that arrive data-poor with only a URL.
function extractDetailFields(html, e) {
  const $ = cheerio.load(html);
  const text = bestDetailText($, e.title) || clean($('main').first().text()) || clean($('body').text());
  if (!text) return {};
  const priceMatch = text.match(/gratuit\w*|entr[ée]e libre|acc[èe]s libre|\bchf\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*(?:chf|fr\.?|\.-)/i);
  const priceText = priceMatch ? clean(priceMatch[0]) : '';
  const age = parseAge('', text);
  return {
    description: text.slice(0, 700),
    priceText,
    ageText: age.ageText,
    text
  };
}

// Re-normalize an event with detail fields merged in, preserving existing tags and
// unioning freshly inferred ones from the richer text. Returns a new event object.
function mergeEnrichment(e, fields) {
  if (!fields || !fields.description) return e;
  const description = clean(fields.description) || e.description;
  const inferred = inferTags(`${e.title} ${description} ${e.locationText || ''}`);
  const tags = [...new Set([...(e.tags || []), ...inferred])];
  return normalizeEvent({
    ...e,
    description,
    ageText: clean(e.ageText || '') || fields.ageText || '',
    priceText: clean(e.priceText || '') || fields.priceText || '',
    tags,
    evidence: clean(`${e.evidence || ''} ${fields.text || fields.description || ''}`).slice(0, 1200)
  });
}

// Selects promising candidates (threshold OR top-N per source) from a stage-1
// scored list. Returns the set of scored-item references eligible for stage 2.
function selectPromising(scored, cfg) {
  const promising = new Set();
  for (const item of scored) if (item.score.total >= cfg.stage1Threshold) promising.add(item);
  const bySource = new Map();
  for (const item of scored) {
    const src = item.event.source || 'unknown';
    if (!bySource.has(src)) bySource.set(src, []);
    bySource.get(src).push(item);
  }
  for (const items of bySource.values()) {
    items.sort((a, b) => b.score.total - a.score.total);
    for (const item of items.slice(0, cfg.topNPerSource)) promising.add(item);
  }
  return promising;
}

// Stage 2: conditionally enrich the promising, data-poor, fetchable candidates and
// re-score them. `fetchDetail` is injectable so fixture tests never hit the network.
// Mutates each scored item in place (event + score) and returns run statistics.
async function enrichPromisingCandidates(scored, window, opts = {}) {
  const cfg = { ...TWO_STAGE_CONFIG, ...opts };
  const fetchDetail = opts.fetchDetail || ((url) => fetchHtml(url, cfg.detailTimeoutMs));
  const startedAt = Date.now();
  const stats = {
    accepted: scored.length,
    enrichableAccepted: scored.filter(s => isEnrichableUrl(s.event.url)).length, // "before": systematic-fetch baseline
    promising: 0,
    fetchAttempts: 0,
    fetchSuccess: 0,
    fetchFailures: 0,
    enrichedRescored: 0,
    improved: 0,
    fetched: []
  };
  if (!cfg.enabled) { stats.elapsedMs = Date.now() - startedAt; return stats; }

  const promising = selectPromising(scored, cfg);
  stats.promising = promising.size;
  // Fetch in descending stage-1 order so the cap spends on the best candidates.
  const queue = [...promising]
    .filter(item => isEnrichableUrl(item.event.url) && isDataPoor(item.event))
    .sort((a, b) => b.score.total - a.score.total);

  for (const item of queue) {
    if (stats.fetchAttempts >= cfg.maxDetailFetches) break;
    stats.fetchAttempts += 1;
    let html;
    try {
      html = await fetchDetail(item.event.url);
      stats.fetchSuccess += 1;
    } catch (err) {
      stats.fetchFailures += 1;
      stats.fetched.push({ url: item.event.url, ok: false, error: err.message });
      continue; // robust fallback: keep the stage-1 score untouched
    }
    try {
      const fields = extractDetailFields(html, item.event);
      const enriched = mergeEnrichment(item.event, fields);
      const newScore = scoreEvent(enriched, window);
      const before = item.score.total;
      item.event = enriched;
      item.score = newScore;
      item.score.stage = 2;
      item.score.stage1Total = before;
      item.enriched = true;
      stats.enrichedRescored += 1;
      if (newScore.total > before) stats.improved += 1;
      stats.fetched.push({ url: enriched.url, ok: true, before, after: newScore.total });
    } catch (err) {
      // Parse/score failure after a successful fetch: keep stage-1 score.
      stats.fetched.push({ url: item.event.url, ok: false, error: `enrich: ${err.message}` });
    }
  }
  stats.elapsedMs = Date.now() - startedAt;
  return stats;
}

function hasChildCentricSignal(e) {
  const text = `${e.title} ${e.description} ${e.ageText}`;
  const tags = new Set(e.tags || []);
  if (/enfants?|famille|kids?|atelier|conte|\bjeux?\b|lecture|bibli|d[ée]couverte|exploration|observation/i.test(text)) return true;
  if (['nature', 'animals', 'science', 'water'].some(t => tags.has(t))) return true;
  return false;
}

function eventStartHour(e) {
  const m = String(e.startDate || '').match(/T(\d{2}):/);
  return m ? Number(m[1]) : null;
}

function isLateAdultLeaningEvent(e) {
  const hour = eventStartHour(e);
  if (hour == null || hour < 20) return false;
  return !hasChildCentricSignal(e);
}

function isVagueLongRunningNonFamilyEvent(e) {
  if (!e.endDate || hasChildCentricSignal(e)) return false;
  const start = Date.parse(`${String(e.startDate).slice(0, 10)}T12:00:00Z`);
  const end = Date.parse(`${String(e.endDate).slice(0, 10)}T12:00:00Z`);
  const days = Number.isFinite(start) && Number.isFinite(end) ? Math.round((end - start) / 86400000) : 0;
  return days >= 7 && !/enfants?|famille|kids?/i.test(`${e.title} ${e.description} ${e.ageText}`);
}

function looksLikeNonEvent(e) {
  const text = `${e.title} ${e.description}`.toLowerCase();
  return /formulaire|page de contact|horaires administratifs|newsletter|politique de confidentialit[ée]|conditions g[ée]n[ée]rales/.test(text);
}

function ageFitDetail(e) {
  const child = (age) => {
    if (e.ageMin == null && e.ageMax == null) return { compatible: true, score: 8, reason: 'âge non précisé, probablement familial à vérifier' };
    if (e.ageMin != null && age < e.ageMin) return { compatible: false, score: 0, reason: `âge minimum ${e.ageMin} ans` };
    if (e.ageMax != null && age > e.ageMax) return { compatible: false, score: 0, reason: `âge maximum ${e.ageMax} ans` };
    return { compatible: true, score: 10, reason: e.ageText || 'âge compatible' };
  };
  return { andy: child(FAMILY.andy.age), lennon: child(FAMILY.lennon.age), ageText: e.ageText || '' };
}

function dateFitDetail(e, window) {
  if (!e.startDate) return { score: 0, reason: 'date manquante' };
  const start = e.startDate.slice(0,10);
  const end = (e.endDate || e.startDate).slice(0,10);
  const overlaps = end >= window.start && start < window.endExclusive;
  if (!overlaps && isFridayEveningEvent(e, window)) return { score: 16, reason: 'vendredi soir (dès 17h)' };
  if (!overlaps) return { score: 0, reason: `hors fenêtre ${window.start} → ${window.endExclusive}` };
  const day = new Date(`${start}T12:00:00Z`).getUTCDay();
  const weekendBonus = day === 0 || day === 6 ? 20 : 14;
  return { score: weekendBonus, reason: day === 0 || day === 6 ? 'tombe le week-end ciblé' : 'recouvre la fenêtre ciblée' };
}

function estimateDistanceKm(e) {
  const hay = clean(`${e.city || ''} ${e.locationText || ''}`).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const [city, km] of Object.entries(LOCATION_KM_FROM_YVERDON)) {
    const key = city.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (hay.includes(key)) return km;
  }
  if (/yverdon|grandson/i.test(hay)) return /grandson/i.test(hay) ? 5 : 0;
  return null;
}

function locationFitDetail(e) {
  const km = estimateDistanceKm(e);
  if (km == null) return { score: 10, distanceKm: null, reason: 'distance inconnue, lieu à vérifier' };
  if (km <= 8) return { score: 20, distanceKm: km, reason: 'très proche d’Yverdon' };
  if (km <= 25) return { score: 16, distanceKm: km, reason: 'trajet court en famille' };
  if (km <= 45) return { score: 11, distanceKm: km, reason: 'day-trip raisonnable mais trajet notable' };
  return { score: 5, distanceKm: km, reason: 'trajet lourd pour une sortie enfants' };
}

function interestFitDetail(e) {
  const tags = new Set(e.tags || []);
  const matched = [];
  let score = 0;
  for (const person of [FAMILY.lennon, FAMILY.andy, FAMILY.daisy, FAMILY.johan]) {
    const hits = person.tags.filter(t => tags.has(t));
    if (hits.length) matched.push({ person: person.name, tags: hits.slice(0, 3) });
  }
  score += matched.some(m => m.person === 'Lennon') ? 8 : 0;
  score += matched.some(m => m.person === 'Andy') ? 7 : 0;
  score += matched.some(m => m.person === 'Daisy') ? 4 : 0;
  score += matched.some(m => m.person === 'Johan') ? 4 : 0;
  if (/bibli|lecture|conte/i.test(e.title + e.description)) score += 4;
  if (/atelier|d[ée]couverte|observation|exp[ée]rience/i.test(e.title + e.description)) score += 3;
  return { score: Math.min(25, score), matched, reason: matched.length ? matched.map(m => `${m.person}: ${m.tags.map(t => TAG_FR[t] || t).join(', ')}`).join(' ; ') : 'peu de signaux d’intérêt familial' };
}

function confidenceDetail(e) {
  const bits = [e.url && 'URL', e.startDate && 'date', (e.locationText || e.city) && 'lieu', e.description && 'description', e.priceText && 'prix', (e.officialSources || []).length && 'source officielle'].filter(Boolean);
  let score = Math.min(15, bits.length * 3);
  if (e.source === 'manualJohan' && ['candidate', 'needs_review'].includes(e.confidenceStatus || e.status)) score = Math.min(score, 6);
  return { score, evidence: bits, status: e.confidenceStatus || e.status || 'confirmed', reason: bits.length ? `infos présentes: ${bits.join(', ')} (${e.confidenceStatus || e.status || 'confirmed'})` : 'détails pratiques pauvres' };
}

function buildFitReasons(e, d) {
  return [d.interest.reason, d.location.reason, d.date.reason]
    .filter(Boolean)
    .slice(0, 3);
}

function buildCaveats(e, d) {
  const out = [];
  if (!e.priceText) out.push('prix à vérifier');
  if (!e.ageText) out.push('âge non précisé');
  if (d.location.distanceKm != null && d.location.distanceKm > 35) out.push(`trajet env. ${d.location.distanceKm} km`);
  if (/inscription|r[ée]servation/i.test(e.evidence)) out.push('inscription/réservation à vérifier');
  if (!out.length) out.push(e.priceText || 'détails pratiques à vérifier');
  return out;
}

function inspectQuality(events, accepted, rejected, sourceLogs) {
  const withDate = accepted.filter(e => e.startDate).length;
  const withLoc = accepted.filter(e => e.locationText || e.city).length;
  const withUrl = accepted.filter(e => e.url).length;
  const dupes = events.length - uniqBy(events, recommendationKey).length;
  return {
    sourceLogs,
    counts: { raw: events.length, accepted: accepted.length, rejected: rejected.length, duplicates: dupes },
    acceptedQuality: {
      withDatePct: accepted.length ? Math.round(withDate / accepted.length * 100) : 0,
      withLocationPct: accepted.length ? Math.round(withLoc / accepted.length * 100) : 0,
      withUrlPct: accepted.length ? Math.round(withUrl / accepted.length * 100) : 0
    },
    topRejected: rejected.slice(0, 15).map(r => ({ title: r.event.title, source: r.event.source, reason: r.reason, url: r.event.url })),
    sampleAccepted: accepted.slice(0, 5).map(e => ({ title: e.title, startDate: e.startDate, location: e.locationText || e.city, evidence: e.evidence }))
  };
}

function fitReason(e) {
  if (e.tags.includes('nature') || e.tags.includes('animals')) return 'nature/exploration, très bon fit Lennon et sortie facile pour Andy';
  if (/bibli|lecture|conte/i.test(e.title + e.description)) return 'lecture/conte, bon fit intellectuel pour Andy et format doux pour Lennon';
  if (e.tags.includes('culture')) return 'culture locale proche, sortie simple en famille';
  if (e.tags.includes('sport')) return 'activité dynamique/sportive, bon fit Johan et enfants';
  return 'proche et sourcé, option familiale raisonnable';
}
function caveat(e) {
  if (!e.priceText) return 'prix à vérifier';
  if (!e.ageText) return 'âge non précisé';
  if (/inscription/i.test(e.evidence)) return 'inscription à vérifier';
  return e.priceText || 'détails pratiques à vérifier';
}
function frDate(iso) {
  if (!iso) return 'date à vérifier';
  const [y,m,d] = iso.slice(0,10).split('-');
  const time = iso.includes('T') ? ` à ${iso.slice(11,16).replace(':','h')}` : '';
  return `${d}.${m}.${y}${time}`;
}
function frWindow(window) {
  const end = new Date(`${window.endExclusive}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() - 1);
  return `${frDate(window.start).replace(/\.2026$/, '')}–${frDate(end.toISOString().slice(0, 10))}`;
}
function practicalCaveat(caveats = []) {
  if (!caveats.length) return 'détails pratiques à vérifier';
  return caveats.slice(0, 2).join(' ; ');
}
// --- Digest selection (TASK-230) ---------------------------------------------
// The window filter (dateFit) lets a permanent exhibit through *every* weekend
// because it started months ago and ends far in the future. Those evergreen
// exhibits also score near the top (childCentric + nature tags + free + close),
// so a naive `slice(0, 5)` served the same 3 Champ-Pittet + 2 Grandson entries
// week after week and crowded out the dated one-off gems (ateliers, fêtes) that
// actually happen *on* the target weekend. The selection below fixes that with:
//  - an explicit deterministic sort (recommandé first, then score desc, stable),
//  - a per-source cap so one venue can't monopolise the shortlist,
//  - an evergreen-vs-dated distinction that caps permanent exhibits so dated
//    events surface, while keeping the best evergreen ones eligible.
const DIGEST_SIZE = 10;               // TASK-231: top 10 (was 5) so Johan can spot ranking errors
const SHORTLIST_SIZE = DIGEST_SIZE;   // kept for callers; digest size is the default
const SHORTLIST_MAX_EVERGREEN = 1;   // at most this many permanent exhibits in the top-N
const EVERGREEN_MIN_SPAN_DAYS = 8;   // spans more than a week → treated as ongoing/permanent

// An event is "evergreen" (permanent/ongoing exhibit) when it started before the
// target window, still runs past it, and spans more than a week — i.e. it passes
// the date filter mechanically every weekend rather than being a dated one-off.
function isEvergreenEvent(e, window) {
  if (!window || !e || !e.startDate) return false;
  const start = e.startDate.slice(0, 10);
  const end = (e.endDate || e.startDate).slice(0, 10);
  const startsBeforeWindow = start < window.start;
  const runsPastWindow = end >= window.endExclusive;
  const spanDays = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000;
  return startsBeforeWindow && runsPastWindow && spanDays >= EVERGREEN_MIN_SPAN_DAYS;
}

// --- Taste curation, anti-repetition & feedback loop (TASK-231) ----------------
// The deterministic scorer filters (age/date/distance) but can't judge real family
// appeal. This layer encodes Johan's explicit taste feedback (TASTE-FEEDBACK.md):
// novelty/one-off > evergreen, deprioritise art / generic walks, near-exclude
// civic-administrative, bonus festivals/terroir/nature-science. It also persists a
// memory of already-shown events (anti-repetition) and a machine-readable feedback
// file that the next run reads back. All of it is deterministic and side-effect-free
// on scoring correctness — the LLM re-rank (automation/rerank_llm.js) is a separate,
// fallback-safe layer on top.
const RERANK_POOL_SIZE = 40;

const TASTE_CONFIG = {
  artMalus: -18,          // art without a clear child/family angle
  genericWalkMalus: -12,  // "balade / visite guidée / découverte de <ville>" sans accroche
  civicMalus: -45,        // conseils, votations, administratif → effectively excluded
  religiousMalus: -30,    // visites de temple/église, cultes, projections confessionnelles (sauf festif/culturel)
  seniorMalus: -45,       // Pro Senectute, aînés, seniors → hors cible famille
  evergreenMalus: -12,    // permanent/recurring exhibit
  noveltyBonus: 8,        // dated one-off happening in the target window
  positiveBonus: 8,       // festivals, fêtes, terroir, plein-air, nature/animaux/science
  andyInterestBonus: 18,  // Johan 2026-12-15/16: échecs, jeux de société/plateau, loto, robotique, DIY (Andy)
  andyInterestEveningMalus: -70, // ...mais jamais signalés s'ils ont lieu en soirée (dès 17h) → sous le seuil 60
  repeatWindowDays: 56    // don't re-propose something shown within this many days
};
const ANDY_INTEREST_EVENING_FROM_HOUR = 17;
const LOTO_MAX_KM = 12; // Johan 2026-12-16: loto signalé seulement très près (région Grandson)
const LOTO_RE = /\bloto\b|\bbingo\b/;
const ANDY_INTEREST_RE = /\bechecs\b|\bchess\b|jeux? de societe|jeux? de plateau|soirees? jeux|apres-midi jeux|ludotheque|\bloto\b|\bbingo\b|pokemon|jeux? de cartes|robotique|\brobots?\b|thymio|\blego\b|bricolage|\bdiy\b|do it yourself|fablab|makerspace|programmation|electronique|impression 3d|\bscratch\b|steam\b|fabrica/;
function isEveningStart(e) {
  const m = String((e && e.startDate) || '').match(/T(\d{2}):/);
  if (m && Number(m[1]) >= ANDY_INTEREST_EVENING_FROM_HOUR) return true;
  return /\bsoiree\b/.test(normForMatch(`${(e && e.title) || ''}`));
}

const STATE_DIR = path.join(__dirname, 'automation', 'state');
const SHOWN_STATE_FILE = path.join(STATE_DIR, 'shown-events.json');
const TASTE_FEEDBACK_FILE = path.join(STATE_DIR, 'taste-feedback.json');

// Stable per-event signature (source + first words of a normalized title) used for
// anti-repetition and feedback matching — robust to id churn across scraper runs.
function eventSignature(e) {
  const src = String((e && e.source) || 'unknown').toLowerCase();
  const title = String((e && e.title) || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    .split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
  return `${src}::${title}`;
}

function normForMatch(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Taste signals derived from title/description/tags. Pure function → easy to test.
function tasteSignals(e, window) {
  const hay = normForMatch(`${e.title || ''} ${e.description || ''} ${e.locationText || ''} ${e.city || ''}`);
  const tags = new Set(e.tags || []);
  const childCentric = hasChildCentricSignal(e);
  let delta = 0;
  const flags = [];
  const reasons = [];

  if (/conseil (communal|general|municipal|de ville)|votation|assemblee (communale|generale|bourgeoisiale|de commune)|seance du conseil|\belections?\b|scrutin|budget communal|preavis municipal|legislatif communal/.test(hay)) {
    delta += TASTE_CONFIG.civicMalus; flags.push('civic'); reasons.push('civique/administratif');
  }
  // Johan 2026-10-08: « on n'apprécie pas les activités religieuses, sauf si festives ou culturelles ».
  const festiveHook = /festival|f[êe]te|fete|kermesse|benichon|marche|noel|saint[- ]nicolas|carnaval|spectacle|atelier|nocturne|lumieres/.test(hay);
  if (!festiveHook && /\btemple\b|\beglise\b|\bchapelle\b|cathedrale|\bculte\b|\bmesse\b|paroiss|celebration|oecumeni|\bpriere|recueillement|evangeli|\bbible|catechis|louange|\bthe chosen\b/.test(hay)) {
    delta += TASTE_CONFIG.religiousMalus; flags.push('religious'); reasons.push('religieux (non festif)');
  }
  if (/pro senectute|\bseniors?\b|\baine(e)?s\b|troisieme age|\b(55|60|65)\s?\+/.test(hay)) {
    delta += TASTE_CONFIG.seniorMalus; flags.push('seniors'); reasons.push('public seniors');
  }
  if (!childCentric && /vernissage|exposition d[ '’]?art|expo d[ '’]?art|galerie d[ '’]?art|\bpeinture\b|\bsculpture\b|arts? plastiques|aquarelle|art contemporain|finissage/.test(hay)) {
    delta += TASTE_CONFIG.artMalus; flags.push('art'); reasons.push('art (peu apprécié)');
  }
  const strongHook = /festival|f[êe]te|fete|atelier|marche|terroir|spectacle|concert|nocturne/.test(hay)
    || tags.has('animals') || tags.has('science');
  if (!strongHook && /\bbalade|\bbalades|\bpromenade|visite guidee|decouverte de\s+\p{L}|circuit pedestre|randonnee guidee|visite du village/u.test(hay)) {
    delta += TASTE_CONFIG.genericWalkMalus; flags.push('generic-walk'); reasons.push('balade/visite générique');
  }
  if (isEvergreenEvent(e, window)) {
    delta += TASTE_CONFIG.evergreenMalus; flags.push('evergreen'); reasons.push('expo permanente/récurrente');
  } else if (e.startDate && window && (String(e.startDate).slice(0, 10) >= window.start || isFridayEveningEvent(e, window))) {
    delta += TASTE_CONFIG.noveltyBonus; flags.push('dated'); reasons.push('événement daté/ponctuel');
  }
  if (/festival|f[êe]te|fete (de|du|des|au|villageoise)|kermesse|benichon|terroir|marche (artisanal|de noel|du terroir|paysan)|open ?air|plein air/.test(hay)
      || tags.has('animals') || tags.has('science') || tags.has('nature') || tags.has('water')) {
    delta += TASTE_CONFIG.positiveBonus; flags.push('taste-fit'); reasons.push('festival/terroir/nature-science');
  }
  // Johan 2026-12-15/16: intérêts d'Andy (échecs, jeux de plateau/société, loto, robotique, DIY).
  // À surveiller en journée ; jamais signalés quand ils ont lieu en soirée.
  if (ANDY_INTEREST_RE.test(normForMatch(`${e.title || ''} ${(e.tags || []).join(' ')}`))) { // titre/tags seulement: évite les faux positifs de description
    const km = estimateDistanceKm(e);
    if (LOTO_RE.test(normForMatch(e.title || '')) && (km == null || km > LOTO_MAX_KM)) {
      delta += TASTE_CONFIG.andyInterestEveningMalus; flags.push('loto-too-far'); reasons.push(`loto hors région Grandson (> ${LOTO_MAX_KM} km, non signalé)`);
    } else if (isEveningStart(e)) {
      delta += TASTE_CONFIG.andyInterestEveningMalus; flags.push('andy-interest-evening'); reasons.push('intérêt Andy mais en soirée (non signalé)');
    } else {
      delta += TASTE_CONFIG.andyInterestBonus; flags.push('andy-interest'); reasons.push('échecs/jeux/robotique/DIY (Andy)');
    }
  }
  return { delta, flags, reasons };
}

function loadShownState(file = SHOWN_STATE_FILE) {
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); return j && typeof j === 'object' ? { shown: j.shown || {} } : { shown: {} }; }
  catch { return { shown: {} }; }
}

// Signatures shown within `days` (default: the anti-repetition window). These are
// hard-excluded from the next shortlist so nothing is re-proposed week after week.
function shownSignaturesWithin(state, days = TASTE_CONFIG.repeatWindowDays, now = Date.now()) {
  const set = new Set();
  const cutoff = now - days * 86400000;
  for (const [sig, rec] of Object.entries((state && state.shown) || {})) {
    const t = Date.parse((rec && (rec.lastShownAt || rec.firstShownAt)) || 0);
    if (Number.isFinite(t) && t >= cutoff) set.add(sig);
  }
  return set;
}

// Records the events that made it into a sent digest so future runs don't repeat
// them. Called by automation/record_shown.js after a successful Telegram send.
function recordShownEvents(events, opts = {}) {
  const file = opts.file || SHOWN_STATE_FILE;
  const now = opts.now ? new Date(opts.now).toISOString() : new Date().toISOString();
  const state = loadShownState(file);
  for (const e of events || []) {
    const sig = eventSignature(e);
    const prev = state.shown[sig];
    state.shown[sig] = {
      title: e.title || (prev && prev.title) || '',
      source: e.source || (prev && prev.source) || '',
      firstShownAt: prev ? prev.firstShownAt : now,
      lastShownAt: now,
      count: (prev ? prev.count || 0 : 0) + 1
    };
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2) + '\n');
  return state;
}

function loadTasteFeedback(file = TASTE_FEEDBACK_FILE) {
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); return { rules: Array.isArray(j.rules) ? j.rules : [] }; }
  catch { return { rules: [] }; }
}

// Applies persisted feedback rules: a substring match on title/tags/source shifts
// the score by the rule's delta. This is how a 👍/👎 from Johan changes next run.
function feedbackAdjustment(e, feedback) {
  if (!feedback || !Array.isArray(feedback.rules) || !feedback.rules.length) return { delta: 0, reasons: [] };
  const hay = normForMatch(`${e.title || ''} ${e.description || ''} ${(e.tags || []).join(' ')} ${e.source || ''} ${e.city || ''}`);
  let delta = 0; const reasons = [];
  for (const r of feedback.rules) {
    const m = normForMatch(r && r.match).trim();
    const d = Number(r && r.delta) || 0;
    if (m && d && hay.includes(m)) { delta += d; reasons.push(`retour Johan: «${r.match}» (${d > 0 ? '+' : ''}${d})`); }
  }
  return { delta, reasons };
}

// Adjusts each scored item's total by taste signals + persisted feedback, records a
// transparent `score.taste` breakdown, and re-derives the label from the new total.
// Mutates in place; safe to call once per run before shortlisting/ranking.
function applyTasteCuration(scored, window, opts = {}) {
  const feedback = opts.feedback || loadTasteFeedback();
  for (const item of scored) {
    const base = item.score.baseTotal != null ? item.score.baseTotal : item.score.total;
    item.score.baseTotal = base;
    const t = tasteSignals(item.event, window);
    const f = feedbackAdjustment(item.event, feedback);
    const total = Math.max(0, Math.min(100, base + t.delta + f.delta));
    item.score.total = total;
    item.score.taste = { delta: t.delta + f.delta, flags: t.flags, reasons: [...t.reasons, ...f.reasons] };
    item.score.label = total >= 70 && hasChildCentricSignal(item.event) ? 'recommandé' : 'option secondaire';
  }
  return scored;
}

// Selects the digest shortlist. Enforces per-source diversity, an evergreen cap and
// anti-repetition (opts.excludeSignatures), and honours an LLM re-rank when present
// (score.llm.rank); otherwise falls back to the deterministic recommandé/score order.
function shortlistedRecommendations(scored, window, opts = {}) {
  const size = opts.size || DIGEST_SIZE;
  const exclude = opts.excludeSignatures instanceof Set
    ? opts.excludeSignatures
    : new Set(opts.excludeSignatures || []);
  const candidates = scored.filter(x => x.score.total >= 60 && !exclude.has(eventSignature(x.event)));
  const hasLlm = candidates.some(x => x.score.llm && Number.isFinite(x.score.llm.rank));
  // Deterministic order: LLM rank first when available, else recommandé label; then
  // score desc, then a stable tiebreak on source + event id.
  const ordered = candidates.slice().sort((a, b) => {
    if (hasLlm) {
      const ra = a.score.llm && Number.isFinite(a.score.llm.rank) ? a.score.llm.rank : Infinity;
      const rb = b.score.llm && Number.isFinite(b.score.llm.rank) ? b.score.llm.rank : Infinity;
      if (ra !== rb) return ra - rb;
    } else {
      const la = a.score.label === 'recommandé' ? 0 : 1;
      const lb = b.score.label === 'recommandé' ? 0 : 1;
      if (la !== lb) return la - lb;
    }
    if (b.score.total !== a.score.total) return b.score.total - a.score.total;
    const sa = a.event.source || '', sb = b.event.source || '';
    if (sa !== sb) return sa < sb ? -1 : 1;
    const ia = a.event.id || '', ib = b.event.id || '';
    return ia < ib ? -1 : ia > ib ? 1 : 0;
  });

  const picked = [];
  const sourceCount = new Map();
  let evergreenCount = 0;
  // Escalating passes: enforce diversity (1/source) and the evergreen cap first;
  // only relax them if the pool is too thin to fill the shortlist otherwise, so
  // we never return fewer entries than the old slice() when candidates exist.
  const passes = [
    { perSourceCap: 1, capEvergreen: true },
    { perSourceCap: 2, capEvergreen: true },
    { perSourceCap: Infinity, capEvergreen: false }
  ];
  for (const { perSourceCap, capEvergreen } of passes) {
    for (const c of ordered) {
      if (picked.length >= size) break;
      if (picked.includes(c)) continue;
      const src = c.event.source || 'unknown';
      if ((sourceCount.get(src) || 0) >= perSourceCap) continue;
      const evergreen = isEvergreenEvent(c.event, window);
      if (evergreen && capEvergreen && evergreenCount >= SHORTLIST_MAX_EVERGREEN) continue;
      picked.push(c);
      sourceCount.set(src, (sourceCount.get(src) || 0) + 1);
      if (evergreen) evergreenCount++;
    }
    if (picked.length >= size) break;
  }
  return picked.slice(0, size);
}

function telegramSummary(scored, window, opts = {}) {
  const top = shortlistedRecommendations(scored, window, opts);
  if (!top.length) return `Idées famille pour ce week-end — ${frWindow(window)}\n\nAucune recommandation fiable: les sources ont été collectées, mais rien ne passe les filtres date/lieu/qualité.`;
  const lines = [
    `BROUILLON NON VALIDÉ — reviews dédiées par événement requises avant envoi`,
    `Idées famille pour ce week-end — ${frWindow(window)} (top ${top.length})`,
    `Sélection sourcée autour d’Yverdon, à vérifier avant de partir.`
  ];
  return lines.concat(top.map(({event:e, score}, i) => {
    const why = (score.llm && score.llm.why) ? score.llm.why
      : ((score.reasons && score.reasons.length) ? score.reasons.join(' · ') : fitReason(e));
    const tasteFlags = (score.taste && score.taste.flags && score.taste.flags.length) ? ` [${score.taste.flags.join(',')}]` : '';
    return `${i+1}. ${e.title}\n` +
      `📅 ${frDate(e.startDate)}${isFridayEveningEvent(e, window) ? ' · vendredi soir' : ''}\n` +
      `📍 ${e.locationText || e.city}\n` +
      `Pourquoi: ${why}. Score ${score.total}/100 — ${score.label}${tasteFlags}.\n` +
      `À vérifier: ${practicalCaveat(score.caveats && score.caveats.length ? score.caveats : [caveat(e)])}\n` +
      `${e.url}`;
  })).join('\n\n');
}

function eventReviewQueue(scored, window, opts = {}) {
  const top = shortlistedRecommendations(scored, window, opts);
  return {
    status: top.length ? 'reviews_required_before_send' : 'no_recommendations',
    instruction: 'Open one isolated subagent/session per shortlisted event. Each must open/read the canonical event page, verify practical facts, challenge ranking, and write event-reviews/<event-id>.md before any final Telegram summary is sent.',
    window,
    count: top.length,
    events: top.map(({ event, score }) => ({
      id: event.id,
      title: event.title,
      url: event.url,
      startDate: event.startDate,
      location: event.locationText || event.city || event.locationName,
      source: event.source,
      score: score.total,
      baseScore: score.baseTotal != null ? score.baseTotal : score.total,
      label: score.label,
      reasons: score.reasons || [],
      caveats: score.caveats || [],
      taste: score.taste || null,
      why: (score.llm && score.llm.why) ? score.llm.why : '',
      llmRank: (score.llm && Number.isFinite(score.llm.rank)) ? score.llm.rank : null
    }))
  };
}

// --- Avenches / Broye (MyCity Tourism) ---------------------------------------
// MyCity exposes agenda dates as `YYYY/MM/DD` with no time component. The detail
// pages only repeat date ranges ("Ouvert, horaires variables") so there is no
// reliable time/price to enrich from; we keep date-level occurrences plus the
// rich listing metadata (categories, types, location, geo, description).
function avenchesDateToIso(value) {
  const m = clean(value || '').match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

function parseAvenchesEvent(raw, opts = {}) {
  const base = opts.baseUrl || SOURCES.avenches.baseUrl;
  const startDate = avenchesDateToIso(raw?.dates?.start);
  const endIso = avenchesDateToIso(raw?.dates?.end);
  const endDate = endIso && endIso !== startDate ? endIso : null;
  const categories = (raw.categories || []).map(c => clean(c && c.label)).filter(Boolean);
  const types = (raw.types || []).map(t => clean(t && t.label)).filter(Boolean);
  const catText = [...new Set([...categories, ...types])].join(', ');
  const location = clean(raw.location || '');
  const url = canonicalUrl(raw.url, base);
  const title = clean(raw.title);
  const description = clean(raw.description);
  const ageText = /famille|enfant|jeune public|tout public/i.test(`${title} ${description} ${catText}`)
    ? 'famille / tout public mentionné'
    : '';
  const priceText = /gratuit|entr[ée]e libre|offert/i.test(`${title} ${description}`) ? 'Gratuit (à confirmer)' : '';
  const tags = inferTags(`${title} ${description} ${catText}`);
  return normalizeEvent({
    source: 'avenches',
    title,
    startDate,
    endDate,
    locationName: location,
    locationText: location,
    city: location || cityFromLocation(location, 'Avenches'),
    url,
    description,
    ageText,
    priceText,
    tags,
    officialSources: [url].filter(Boolean),
    sourceProvenance: 'Office du tourisme d’Avenches (MyCity) — agenda des manifestations Broye/Lac de Morat via _format=json',
    evidence: clean([
      title,
      startDate && `début ${startDate}`,
      endDate && `fin ${endDate}`,
      location && `lieu ${location}`,
      catText && `catégories ${catText}`,
      description
    ].filter(Boolean).join(' | '))
  });
}

async function scrapeAvenches() {
  let payload;
  try {
    payload = await fetchEmoiJson(SOURCES.avenches.apiUrl, 30000);
  } catch (e) {
    return [{ source: 'avenches', title: 'Avenches agenda', url: SOURCES.avenches.url, error: e.message }];
  }
  const data = Array.isArray(payload && payload.data) ? payload.data : [];
  const events = [];
  for (const raw of data) {
    if (!raw || !raw.title) continue;
    const ev = parseAvenchesEvent(raw, { baseUrl: SOURCES.avenches.baseUrl });
    if (!ev.startDate) continue;
    events.push(ev);
  }
  return uniqBy(events, e => e.url || e.id);
}

// --- Vallée de Joux Tourisme — Lac de Joux / Jura vaudois (MyCity JSON) -------
// Same MyCity Tourism CMS as `avenches`: the agenda page id has a `?_format=json`
// variant returning the whole upcoming list in one request. The listing carries
// title, `dates.start`/`dates.end` (YYYY/MM/DD), a `location` town string and
// `categories[].label`; horaire/prix/âge live on the P-code detail pages and are
// filled by the generic conditional-enrichment layer. Strong La Dérivée / terroir /
// plein-air / lac fit: repas & buvettes d'alpage, raclette parties, marchés, fêtes
// de village, festivals, Fête du Vacherin Mont-d'Or, concerts en plein air.
function parseValleeDeJouxEvent(raw, opts = {}) {
  const base = opts.baseUrl || SOURCES.valleeDeJoux.baseUrl;
  const startDate = avenchesDateToIso(raw?.dates?.start);
  const endIso = avenchesDateToIso(raw?.dates?.end);
  const endDate = endIso && endIso !== startDate ? endIso : null;
  const categories = (raw.categories || []).map(c => clean(c && c.label)).filter(Boolean);
  const types = (raw.types || []).map(t => clean(t && t.label)).filter(Boolean);
  const catText = [...new Set([...categories, ...types])].join(', ');
  const location = clean(raw.location || '');
  const url = canonicalUrl(raw.url, base);
  const title = clean(raw.title);
  const description = clean(raw.description);
  const ageText = /famille|enfant|jeune public|tout public/i.test(`${title} ${description} ${catText}`)
    ? 'famille / tout public mentionné'
    : '';
  const priceText = /gratuit|entr[ée]e libre|offert/i.test(`${title} ${description}`) ? 'Gratuit (à confirmer)' : '';
  const tags = inferTags(`${title} ${description} ${catText}`);
  return normalizeEvent({
    source: 'valleeDeJoux',
    title,
    startDate,
    endDate,
    locationName: location,
    locationText: location,
    city: location || cityFromLocation(location, 'Vallée de Joux'),
    url,
    description,
    ageText,
    priceText,
    tags,
    officialSources: [url].filter(Boolean),
    sourceProvenance: 'Vallée de Joux Tourisme (MyCity) — agenda des événements Lac de Joux / Jura vaudois via _format=json',
    evidence: clean([
      title,
      startDate && `début ${startDate}`,
      endDate && `fin ${endDate}`,
      location && `lieu ${location}`,
      catText && `catégories ${catText}`,
      description
    ].filter(Boolean).join(' | '))
  });
}

async function scrapeValleeDeJoux() {
  let payload;
  try {
    payload = await fetchEmoiJson(SOURCES.valleeDeJoux.apiUrl, 30000);
  } catch (e) {
    return [{ source: 'valleeDeJoux', title: 'Vallée de Joux agenda', url: SOURCES.valleeDeJoux.url, error: e.message }];
  }
  const data = Array.isArray(payload && payload.data) ? payload.data : [];
  const events = [];
  for (const raw of data) {
    if (!raw || !raw.title) continue;
    const ev = parseValleeDeJouxEvent(raw, { baseUrl: SOURCES.valleeDeJoux.baseUrl });
    if (!ev.startDate) continue;
    events.push(ev);
  }
  return uniqBy(events, e => e.url || e.id);
}

// --- Château de La Sarraz — agenda propre (WordPress / The Events Calendar) ---
// The castle runs WordPress with the "The Events Calendar" (Tribe) plugin, whose
// public REST API returns every upcoming event as structured JSON in one call:
// title, `start_date_details`/`end_date_details` (components already in the site
// timezone Europe/Zurich), an `all_day` flag, `venue.city`, `cost_details`
// (currency + values) and an HTML `description`. No HTML scraping or detail
// enrichment is needed. Strong terroir / heritage / plein-air / famille fit and
// distinct from every existing source (no source relays the castle's own agenda).
function laSarrazDayFromDetails(d) {
  if (!d || !d.year || !d.month || !d.day) return null;
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

function laSarrazPrice(raw) {
  const cd = raw && raw.cost_details ? raw.cost_details : {};
  const vals = Array.isArray(cd.values) ? cd.values.map(v => clean(String(v))).filter(Boolean) : [];
  if (vals.length) {
    const sym = clean(cd.currency_symbol || cd.currency_code || 'CHF');
    return `${sym} ${vals.join('–')}`.trim();
  }
  const cost = clean(raw && raw.cost || '');
  if (cost) return cost;
  return '';
}

function parseLaSarrazEvent(raw, opts = {}) {
  const base = opts.baseUrl || SOURCES.chateauLaSarraz.baseUrl;
  const allDay = raw.all_day === true || raw.all_day === '1' || raw.all_day === 'yes';
  const startDay = laSarrazDayFromDetails(raw.start_date_details);
  if (!startDay) return null;
  let endDay = laSarrazDayFromDetails(raw.end_date_details);
  // Tribe stores all-day multi-day events with an end just past midnight of the
  // following day (here shifted +2h → "01:59:59"): roll such an end back one day
  // so a "4 au 6 septembre" salon ends on the 6th, not the 7th.
  if (allDay && endDay && raw.end_date_details && Number(raw.end_date_details.hour) < 3) {
    const dt = new Date(`${endDay}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() - 1);
    endDay = dt.toISOString().slice(0, 10);
  }
  let startDate;
  let endDate = null;
  if (allDay) {
    startDate = startDay;
    endDate = endDay && endDay !== startDay ? endDay : null;
  } else {
    const sd = raw.start_date_details || {};
    startDate = isoDateZurich(startDay, `${sd.hour || ''}:${sd.minutes || '00'}`);
    // Timed events spanning several calendar days keep a date-level end.
    endDate = endDay && endDay !== startDay ? endDay : null;
  }
  const title = decodeHtmlEntities(raw.title || '');
  const venue = raw.venue && typeof raw.venue === 'object' ? raw.venue : {};
  const locationName = clean(venue.venue || 'Château de La Sarraz');
  const city = clean(venue.city || '') || 'La Sarraz';
  const categories = (raw.categories || []).map(c => clean(c && c.name)).filter(Boolean);
  const tagLabels = (raw.tags || []).map(t => clean(t && t.name)).filter(Boolean);
  const catText = [...new Set([...categories, ...tagLabels])].join(', ');
  const description = decodeHtmlEntities(raw.description || raw.excerpt || '');
  const url = canonicalUrl(raw.url || raw.rest_url || '', base);
  const hay = `${title} ${description} ${catText}`;
  const ageText = /famille|enfants?|jeune public|tout public|d[èe]s \d/i.test(hay)
    ? 'famille / tout public mentionné'
    : '';
  let priceText = laSarrazPrice(raw);
  if (!priceText && /gratuit|entr[ée]e libre|chapeau|prix libre/i.test(hay)) {
    priceText = 'Gratuit / prix libre (à confirmer)';
  }
  const tags = inferTags(hay);
  return normalizeEvent({
    source: 'chateauLaSarraz',
    title,
    startDate,
    endDate,
    locationName,
    locationText: [locationName, city].filter(Boolean).join(', '),
    city,
    url,
    description,
    ageText,
    priceText,
    tags,
    officialSources: [url].filter(Boolean),
    sourceProvenance: 'Château de La Sarraz — agenda propre (WordPress / The Events Calendar, WP REST /wp-json/tribe/events/v1)',
    evidence: clean([
      title,
      startDate && `début ${startDate}`,
      endDate && `fin ${endDate}`,
      city && `lieu ${locationName} (${city})`,
      catText && `catégories ${catText}`,
      priceText && `prix ${priceText}`,
      description
    ].filter(Boolean).join(' | '))
  });
}

async function scrapeChateauLaSarraz() {
  const today = isoDateZurich(new Date().toISOString().slice(0, 10)) || new Date().toISOString().slice(0, 10);
  const startDate = today.slice(0, 10);
  const events = [];
  try {
    let url = `${SOURCES.chateauLaSarraz.apiUrl}?per_page=50&start_date=${startDate}`;
    for (let page = 0; page < 6 && url; page++) {
      const payload = await fetchEmoiJson(url, 30000);
      const list = Array.isArray(payload && payload.events) ? payload.events : [];
      for (const raw of list) {
        if (!raw || !raw.title) continue;
        const ev = parseLaSarrazEvent(raw, { baseUrl: SOURCES.chateauLaSarraz.baseUrl });
        if (ev && ev.startDate) events.push(ev);
      }
      url = payload && payload.next_rest_url ? payload.next_rest_url : null;
    }
  } catch (e) {
    return [{ source: 'chateauLaSarraz', title: 'Château de La Sarraz agenda', url: SOURCES.chateauLaSarraz.url, error: e.message }];
  }
  return uniqBy(events, e => e.url || e.id);
}

// --- Commune de Pomy — agenda communal (WordPress / The Events Calendar REST) --
// Même plateforme Tribe que chateauLaSarraz : on réutilise les helpers génériques
// laSarrazDayFromDetails / laSarrazPrice. Le calendrier brut mélange réservations
// de salles + entraînements de clubs (salle-polyvalente, réservations-poméranne,
// salle-du-levant, ~1300 occurrences) : on scope à la catégorie publique
// « autres-evenements » côté API (categories=<slug>) pour ne garder que les vraies
// manifestations du village. La plupart sont all-day (fêtes, marchés, votations).
function parsePomyEvent(raw, opts = {}) {
  const base = opts.baseUrl || SOURCES.pomy.baseUrl;
  const allDay = raw.all_day === true || raw.all_day === '1' || raw.all_day === 'yes';
  const startDay = laSarrazDayFromDetails(raw.start_date_details);
  if (!startDay) return null;
  let endDay = laSarrazDayFromDetails(raw.end_date_details);
  // Tribe borne les all-day à 23:59:59 du même jour (ou juste après minuit du
  // lendemain pour certains) : replier une fin < 3h sur le jour précédent.
  if (allDay && endDay && raw.end_date_details && Number(raw.end_date_details.hour) < 3) {
    const dt = new Date(`${endDay}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() - 1);
    endDay = dt.toISOString().slice(0, 10);
  }
  let startDate;
  let endDate = null;
  if (allDay) {
    startDate = startDay;
    endDate = endDay && endDay !== startDay ? endDay : null;
  } else {
    const sd = raw.start_date_details || {};
    startDate = isoDateZurich(startDay, `${sd.hour || ''}:${sd.minutes || '00'}`);
    endDate = endDay && endDay !== startDay ? endDay : null;
  }
  const title = decodeHtmlEntities(raw.title || '');
  const venue = raw.venue && typeof raw.venue === 'object' && !Array.isArray(raw.venue) ? raw.venue : {};
  const locationName = clean(venue.venue || '') || 'Pomy';
  const city = clean(venue.city || '') || 'Pomy';
  const categories = (raw.categories || []).map(c => clean(c && c.name)).filter(Boolean);
  const tagLabels = (raw.tags || []).map(t => clean(t && t.name)).filter(Boolean);
  const catText = [...new Set([...categories, ...tagLabels])].join(', ');
  const description = decodeHtmlEntities(raw.description || raw.excerpt || '');
  const url = canonicalUrl(raw.url || raw.rest_url || '', base);
  const hay = `${title} ${description} ${catText}`;
  const ageText = /famille|enfants?|jeune public|tout public|intergén|d[èe]s \d/i.test(hay)
    ? 'famille / tout public mentionné'
    : '';
  let priceText = laSarrazPrice(raw);
  if (!priceText && /gratuit|entr[ée]e libre|chapeau|prix libre/i.test(hay)) {
    priceText = 'Gratuit / prix libre (à confirmer)';
  }
  const tags = inferTags(hay);
  return normalizeEvent({
    source: 'pomy',
    title,
    startDate,
    endDate,
    locationName,
    locationText: [locationName, city].filter(Boolean).join(', '),
    city,
    url,
    description,
    ageText,
    priceText,
    tags,
    officialSources: [url].filter(Boolean),
    sourceProvenance: 'Commune de Pomy — agenda communal (WordPress / The Events Calendar, WP REST /wp-json/tribe/events/v1, catégorie « autres-evenements »)',
    evidence: clean([
      title,
      startDate && `début ${startDate}`,
      endDate && `fin ${endDate}`,
      city && `lieu ${locationName} (${city})`,
      catText && `catégories ${catText}`,
      priceText && `prix ${priceText}`,
      description
    ].filter(Boolean).join(' | '))
  });
}

async function scrapePomy() {
  const today = isoDateZurich(new Date().toISOString().slice(0, 10)) || new Date().toISOString().slice(0, 10);
  const startDate = today.slice(0, 10);
  const events = [];
  try {
    let url = `${SOURCES.pomy.apiUrl}?per_page=50&start_date=${startDate}&categories=${encodeURIComponent(SOURCES.pomy.category)}`;
    for (let page = 0; page < 6 && url; page++) {
      const payload = await fetchEmoiJson(url, 30000);
      const list = Array.isArray(payload && payload.events) ? payload.events : [];
      for (const raw of list) {
        if (!raw || !raw.title) continue;
        const ev = parsePomyEvent(raw, { baseUrl: SOURCES.pomy.baseUrl });
        if (ev && ev.startDate) events.push(ev);
      }
      url = payload && payload.next_rest_url ? payload.next_rest_url : null;
    }
  } catch (e) {
    return [{ source: 'pomy', title: 'Commune de Pomy agenda', url: SOURCES.pomy.url, error: e.message }];
  }
  return uniqBy(events, e => e.url || e.id);
}

// --- Commune de Chamblon — agenda communal (WordPress / The Events Calendar) ---
// Même plateforme Tribe que chateauLaSarraz / pomy : on réutilise les helpers
// génériques laSarrazDayFromDetails / laSarrazPrice. À la différence de Pomy, le
// calendrier de Chamblon est léger (pas de réservations de salles polluantes) et
// n'expose AUCUNE taxonomie de catégories : on prend donc tout l'agenda à venir
// sans scoping. venue est un tableau vide `[]` quand absent → ville Chamblon.
function parseChamblonEvent(raw, opts = {}) {
  const base = opts.baseUrl || SOURCES.chamblon.baseUrl;
  const allDay = raw.all_day === true || raw.all_day === '1' || raw.all_day === 'yes';
  const startDay = laSarrazDayFromDetails(raw.start_date_details);
  if (!startDay) return null;
  let endDay = laSarrazDayFromDetails(raw.end_date_details);
  // Tribe borne les all-day à 23:59:59 du même jour (ou juste après minuit du
  // lendemain pour certains) : replier une fin < 3h sur le jour précédent.
  if (allDay && endDay && raw.end_date_details && Number(raw.end_date_details.hour) < 3) {
    const dt = new Date(`${endDay}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() - 1);
    endDay = dt.toISOString().slice(0, 10);
  }
  let startDate;
  let endDate = null;
  if (allDay) {
    startDate = startDay;
    endDate = endDay && endDay !== startDay ? endDay : null;
  } else {
    const sd = raw.start_date_details || {};
    startDate = isoDateZurich(startDay, `${sd.hour || ''}:${sd.minutes || '00'}`);
    endDate = endDay && endDay !== startDay ? endDay : null;
  }
  const title = decodeHtmlEntities(raw.title || '');
  const venue = raw.venue && typeof raw.venue === 'object' && !Array.isArray(raw.venue) ? raw.venue : {};
  const locationName = clean(venue.venue || '') || 'Chamblon';
  const city = clean(venue.city || '') || 'Chamblon';
  const categories = (raw.categories || []).map(c => clean(c && c.name)).filter(Boolean);
  const tagLabels = (raw.tags || []).map(t => clean(t && t.name)).filter(Boolean);
  const catText = [...new Set([...categories, ...tagLabels])].join(', ');
  const description = decodeHtmlEntities(raw.description || raw.excerpt || '');
  const url = canonicalUrl(raw.url || raw.rest_url || '', base);
  const hay = `${title} ${description} ${catText}`;
  const ageText = /famille|enfants?|jeune public|tout public|intergén|d[èe]s \d/i.test(hay)
    ? 'famille / tout public mentionné'
    : '';
  let priceText = laSarrazPrice(raw);
  if (!priceText && /gratuit|entr[ée]e libre|chapeau|prix libre/i.test(hay)) {
    priceText = 'Gratuit / prix libre (à confirmer)';
  }
  const tags = inferTags(hay);
  return normalizeEvent({
    source: 'chamblon',
    title,
    startDate,
    endDate,
    locationName,
    locationText: [locationName, city].filter(Boolean).join(', '),
    city,
    url,
    description,
    ageText,
    priceText,
    tags,
    officialSources: [url].filter(Boolean),
    sourceProvenance: 'Commune de Chamblon — agenda communal (WordPress / The Events Calendar, WP REST /wp-json/tribe/events/v1)',
    evidence: clean([
      title,
      startDate && `début ${startDate}`,
      endDate && `fin ${endDate}`,
      city && `lieu ${locationName} (${city})`,
      catText && `catégories ${catText}`,
      priceText && `prix ${priceText}`,
      description
    ].filter(Boolean).join(' | '))
  });
}

async function scrapeChamblon() {
  const today = isoDateZurich(new Date().toISOString().slice(0, 10)) || new Date().toISOString().slice(0, 10);
  const startDate = today.slice(0, 10);
  const events = [];
  try {
    let url = `${SOURCES.chamblon.apiUrl}?per_page=50&start_date=${startDate}`;
    for (let page = 0; page < 6 && url; page++) {
      const payload = await fetchEmoiJson(url, 30000);
      const list = Array.isArray(payload && payload.events) ? payload.events : [];
      for (const raw of list) {
        if (!raw || !raw.title) continue;
        const ev = parseChamblonEvent(raw, { baseUrl: SOURCES.chamblon.baseUrl });
        if (ev && ev.startDate) events.push(ev);
      }
      url = payload && payload.next_rest_url ? payload.next_rest_url : null;
    }
  } catch (e) {
    return [{ source: 'chamblon', title: 'Commune de Chamblon agenda', url: SOURCES.chamblon.url, error: e.message }];
  }
  return uniqBy(events, e => e.url || e.id);
}

// --- Commune de Mathod — agenda communal (WordPress / The Events Calendar) -----
// Même plateforme Tribe que chateauLaSarraz / pomy / chamblon : on réutilise les
// helpers génériques laSarrazDayFromDetails / laSarrazPrice. Calendrier léger et
// sans saturation de réservations → on prend tout l'agenda à venir sans scoping.
// venue est un objet Tribe (sans champ city ici) → ville par défaut Mathod.
function parseMathodEvent(raw, opts = {}) {
  const base = opts.baseUrl || SOURCES.mathod.baseUrl;
  const allDay = raw.all_day === true || raw.all_day === '1' || raw.all_day === 'yes';
  const startDay = laSarrazDayFromDetails(raw.start_date_details);
  if (!startDay) return null;
  let endDay = laSarrazDayFromDetails(raw.end_date_details);
  // Tribe borne les all-day à 23:59:59 du même jour (ou juste après minuit du
  // lendemain) : replier une fin < 3h sur le jour précédent.
  if (allDay && endDay && raw.end_date_details && Number(raw.end_date_details.hour) < 3) {
    const dt = new Date(`${endDay}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() - 1);
    endDay = dt.toISOString().slice(0, 10);
  }
  let startDate;
  let endDate = null;
  if (allDay) {
    startDate = startDay;
    endDate = endDay && endDay !== startDay ? endDay : null;
  } else {
    const sd = raw.start_date_details || {};
    startDate = isoDateZurich(startDay, `${sd.hour || ''}:${sd.minutes || '00'}`);
    endDate = endDay && endDay !== startDay ? endDay : null;
  }
  const title = decodeHtmlEntities(raw.title || '');
  const venue = raw.venue && typeof raw.venue === 'object' && !Array.isArray(raw.venue) ? raw.venue : {};
  const locationName = clean(venue.venue || '') || 'Mathod';
  const city = clean(venue.city || '') || 'Mathod';
  const categories = (raw.categories || []).map(c => clean(c && c.name)).filter(Boolean);
  const tagLabels = (raw.tags || []).map(t => clean(t && t.name)).filter(Boolean);
  const catText = [...new Set([...categories, ...tagLabels])].join(', ');
  const description = decodeHtmlEntities(raw.description || raw.excerpt || '');
  const url = canonicalUrl(raw.url || raw.rest_url || '', base);
  const hay = `${title} ${description} ${catText}`;
  const ageText = /famille|enfants?|jeune public|tout public|intergén|d[èe]s \d/i.test(hay)
    ? 'famille / tout public mentionné'
    : '';
  let priceText = laSarrazPrice(raw);
  if (!priceText && /gratuit|entr[ée]e libre|chapeau|prix libre/i.test(hay)) {
    priceText = 'Gratuit / prix libre (à confirmer)';
  }
  const tags = inferTags(hay);
  return normalizeEvent({
    source: 'mathod',
    title,
    startDate,
    endDate,
    locationName,
    locationText: [locationName, city].filter(Boolean).join(', '),
    city,
    url,
    description,
    ageText,
    priceText,
    tags,
    officialSources: [url].filter(Boolean),
    sourceProvenance: 'Commune de Mathod — agenda communal (WordPress / The Events Calendar, WP REST /wp-json/tribe/events/v1)',
    evidence: clean([
      title,
      startDate && `début ${startDate}`,
      endDate && `fin ${endDate}`,
      city && `lieu ${locationName} (${city})`,
      catText && `catégories ${catText}`,
      priceText && `prix ${priceText}`,
      description
    ].filter(Boolean).join(' | '))
  });
}

async function scrapeMathod() {
  const today = isoDateZurich(new Date().toISOString().slice(0, 10)) || new Date().toISOString().slice(0, 10);
  const startDate = today.slice(0, 10);
  const events = [];
  try {
    let url = `${SOURCES.mathod.apiUrl}?per_page=50&start_date=${startDate}`;
    for (let page = 0; page < 6 && url; page++) {
      const payload = await fetchEmoiJson(url, 30000);
      const list = Array.isArray(payload && payload.events) ? payload.events : [];
      for (const raw of list) {
        if (!raw || !raw.title) continue;
        const ev = parseMathodEvent(raw, { baseUrl: SOURCES.mathod.baseUrl });
        if (ev && ev.startDate) events.push(ev);
      }
      url = payload && payload.next_rest_url ? payload.next_rest_url : null;
    }
  } catch (e) {
    return [{ source: 'mathod', title: 'Commune de Mathod agenda', url: SOURCES.mathod.url, error: e.message }];
  }
  return uniqBy(events, e => e.url || e.id);
}

// --- Commune de Cossonay — agenda communal JEvents (Joomla) --------------------
// JEvents n'expose pas d'API REST propre (export ICS en 403/500), mais rend tout
// côté serveur. On énumère les occurrences depuis les pages month.calendar (la
// DATE est dans l'URL de la fiche, donc fiable même sans parser le libellé FR),
// puis on lit chaque fiche pour l'heure (`.jev_evdt_summary`), le lieu
// (`.jev_evdt_location`) et la description (`.jev_evdt_desc`).
const COSSONAY_WINDOW_DAYS = 120;
const COSSONAY_MAX_DETAILS = 45;
const COSSONAY_DETAIL_CONCURRENCY = 5;

// Collect { url, startDate } occurrences from a month.calendar page. Both
// icalrepeat.detail (recurring) and icalevent.detail (one-off) carry the
// occurrence date as /YYYY/MM/DD/<id>/ in the href.
function extractCossonayListings(html, baseUrl = SOURCES.cossonay.baseUrl) {
  const $ = cheerio.load(html);
  const out = [];
  $('a[href*=".detail/"]').each((_, a) => {
    const href = $(a).attr('href') || '';
    const m = href.match(/ical(?:repeat|event)\.detail\/(\d{4})\/(\d{2})\/(\d{2})\/(\d+)\//);
    if (!m) return;
    out.push({ url: canonicalUrl(href, baseUrl) || href, startDate: `${m[1]}-${m[2]}-${m[3]}` });
  });
  return uniqBy(out, x => x.url);
}

// Parse the JEvents summary line ("Jour DD Mois YYYY, HH:MM - HH:MM") into the
// first (start) and optional second (end) wall-clock times; all-day rows have no
// HH:MM after the date.
function cossonaySummaryTimes(summary) {
  const times = [...clean(summary).matchAll(/\b(\d{1,2})[:h](\d{2})\b/g)].map(m => `${m[1].padStart(2, '0')}:${m[2]}`);
  return { startTime: times[0] || null, endTime: times[1] || null };
}

// Generic JEvents (Joomla) fiche parser shared by every commune running the same
// component (Cossonay, Fontaines-sur-Grandson, …). The occurrence date is taken
// from the fiche URL (reliable); the fiche body only refines the wall-clock time
// (`.jev_evdt_summary`), the place (`.jev_evdt_location`) and the description
// (`.jev_evdt_desc`). cfg carries the per-source identity (source key, default
// city, agenda URL, provenance label).
function parseJEventsDetail(html, occ, cfg) {
  const $ = cheerio.load(html);
  const title = clean($('.jev_evdt_title').first().text())
    || clean($('.jev_evdt_header').first().text());
  if (!title || !occ || !occ.startDate) return null;
  const summary = clean($('.jev_evdt_summary').first().text());
  const { startTime } = cossonaySummaryTimes(summary);
  // "Lieu <adresse>" — drop the "Lieu" label span text.
  const locName = clean($('.jev_evdt_location').first().text()).replace(/^Lieu\s*/i, '');
  const description = clean($('.jev_evdt_desc').first().text()).slice(0, 700);
  const city = cfg.city;
  const locationName = locName || city;
  const locationText = uniqBy([locationName, city].filter(Boolean), x => x).join(', ');
  const startDate = startTime ? isoDateZurich(occ.startDate, startTime) : occ.startDate;
  const hay = `${title} ${description} ${locationName}`;
  const ageText = /famille|enfants?|jeune public|tout public|intergén|d[èe]s \d/i.test(hay)
    ? 'famille / tout public mentionné'
    : '';
  let priceText = '';
  if (/gratuit|entr[ée]e libre|libre participation|au chapeau|prix libre|acc[èe]s libre/i.test(hay)) {
    priceText = 'Gratuit / entrée libre (à confirmer)';
  }
  return normalizeEvent({
    source: cfg.source,
    title,
    startDate,
    endDate: null,
    locationName,
    locationText,
    city,
    url: occ.url,
    description,
    ageText,
    priceText,
    tags: inferTags(`${hay} famille village terroir plein-air`),
    officialSources: uniqBy([occ.url, cfg.sourceUrl].filter(Boolean), x => x),
    sourceProvenance: cfg.provenance,
    evidence: clean([
      title,
      summary,
      startDate && `début ${startDate}`,
      locationName && `lieu ${locationName} (${city})`,
      priceText && `prix ${priceText}`,
      description
    ].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

function parseCossonayDetail(html, occ) {
  return parseJEventsDetail(html, occ, {
    source: 'cossonay',
    city: 'Cossonay',
    sourceUrl: SOURCES.cossonay.url,
    provenance: 'Commune de Cossonay — agenda communal (Joomla / JEvents)'
  });
}

// Generic JEvents (Joomla) commune scraper: enumerate occurrences from the
// current month + the next three month.calendar grids, keep the ones inside the
// window, then read each fiche. cfg = { source, label, monthUrl, baseUrl,
// sourceUrl, parseDetail }.
async function scrapeJEventsCommune(cfg) {
  const today = new Date().toISOString().slice(0, 10);
  const maxIso = new Date(Date.now() + COSSONAY_WINDOW_DAYS * 86400000).toISOString().slice(0, 10);
  const now = new Date();
  const monthUrls = [];
  for (let i = 0; i < 4; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    const y = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    monthUrls.push(`${cfg.monthUrl}/${y}/${mm}/01/-`);
  }
  let listings = [];
  try {
    const first = await fetchHtml(monthUrls[0], 20000);
    listings = extractCossonayListings(first, cfg.baseUrl);
  } catch (e) {
    return [{ source: cfg.source, title: cfg.label, url: cfg.sourceUrl, error: e.message }];
  }
  for (const mu of monthUrls.slice(1)) {
    try { listings.push(...extractCossonayListings(await fetchHtml(mu, 20000), cfg.baseUrl)); } catch { /* skip month */ }
  }
  const occs = uniqBy(listings, x => x.url)
    .filter(o => o.startDate >= today && o.startDate <= maxIso)
    .slice(0, COSSONAY_MAX_DETAILS);
  const events = [];
  for (let i = 0; i < occs.length; i += COSSONAY_DETAIL_CONCURRENCY) {
    const batch = occs.slice(i, i + COSSONAY_DETAIL_CONCURRENCY);
    const htmls = await Promise.all(batch.map(o =>
      fetchHtml(o.url, 20000).then(h => [o, h]).catch(() => [o, null])));
    for (const [o, html] of htmls) {
      if (!html) continue;
      const ev = cfg.parseDetail(html, o);
      if (ev && ev.startDate) events.push(ev);
    }
  }
  return uniqBy(events, e => e.url || e.id);
}

function scrapeCossonay() {
  return scrapeJEventsCommune({
    source: 'cossonay',
    label: 'Commune de Cossonay agenda',
    monthUrl: SOURCES.cossonay.monthUrl,
    baseUrl: SOURCES.cossonay.baseUrl,
    sourceUrl: SOURCES.cossonay.url,
    parseDetail: parseCossonayDetail
  });
}

// --- Commune de Fontaines-sur-Grandson — agenda communal JEvents (Joomla) ------
// Même composant JEvents que Cossonay, mais monté sous /index.php/calendrier/
// (month.calendar + icalrepeat.detail). Village viticole/agricole du Nord vaudois
// (~7 km au NO d'Yverdon, sur le coteau au-dessus de Grandson), NON couvert et
// DISTINCT de la commune de Grandson (source `grandson`). Agenda mono-commune,
// fiches minimalistes (titre + date dans l'URL), fêtes de village récurrentes
// (Potirons en fête, St-Nicolas) — bon fit famille / terroir.
function parseFontainesDetail(html, occ) {
  return parseJEventsDetail(html, occ, {
    source: 'fontaines',
    city: 'Fontaines-sur-Grandson',
    sourceUrl: SOURCES.fontaines.url,
    provenance: 'Commune de Fontaines-sur-Grandson — agenda communal (Joomla / JEvents)'
  });
}

function scrapeFontaines() {
  return scrapeJEventsCommune({
    source: 'fontaines',
    label: 'Commune de Fontaines-sur-Grandson agenda',
    monthUrl: SOURCES.fontaines.monthUrl,
    baseUrl: SOURCES.fontaines.baseUrl,
    sourceUrl: SOURCES.fontaines.url,
    parseDetail: parseFontainesDetail
  });
}

// --- Val-de-Travers — agenda régional « vallon.info » (WordPress / EventON) ----
// La page /agenda/ liste chaque événement dans un box `.eventon_list_event` qui
// embarque un schema.org Event JSON-LD (name / description / startDate / endDate /
// image) + les attributs de localisation (`data-location_name`/`data-location_address`
// avec NPA+village). La date/heure vient du JSON-LD, qui porte l'heure LOCALE voulue
// (« 2026-8-29T15:00+2:00 » ou « 2026-9-15 » pour un all-day). On IGNORE volontairement
// le `data-time` unix d'EventON : il est incohérent d'un événement à l'autre (tantôt
// vrai instant UTC, tantôt heure murale stockée comme UTC), donc non fiable. Le cinéma
// (Colisée, un id répété) et les matchs de foot de ligue polluent l'agenda : on les
// écarte (voir scrapeValDeTravers).
const VDT_VILLAGES = ['Môtiers', 'Fleurier', 'Couvet', 'Travers', 'Noiraigue', 'Boveresse', 'Buttes', 'Les Verrières', 'La Côte-aux-Fées', 'Les Bayards', 'Saint-Sulpice'];

function valDeTraversCity(locationAddress = '', locationName = '') {
  const hay = `${locationAddress} ${locationName}`;
  for (const v of VDT_VILLAGES) {
    if (new RegExp(v.replace(/[-'’ ]/g, '.'), 'i').test(hay)) return v;
  }
  const npa = /\b\d{4}\s+([A-Za-zÀ-ÿ'’.\-]+(?:[ ]?[A-Za-zÀ-ÿ'’.\-]+)?)/.exec(locationAddress);
  if (npa) return clean(npa[1]).split(/[,/(]/)[0].trim();
  return 'Val-de-Travers';
}

// EventON's schema.org JSON-LD uses non-zero-padded parts and a loose offset
// (« 2026-8-29T15:00+2:00 », or a bare date « 2026-9-15 » for all-day). We take the
// wall-clock date/time as authoritative and re-attach the canonical DST-aware Zurich
// offset. Returns { date, iso, timed } or null.
function parseEventonJsonLdDate(s) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:T(\d{1,2}):(\d{2}))?/.exec(clean(s));
  if (!m) return null;
  const date = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  if (m[4] == null) return { date, iso: date, timed: false };
  return { date, iso: `${date}T${m[4].padStart(2, '0')}:${m[5]}:00${zurichOffsetForDate(date)}`, timed: true };
}

function extractValDeTraversListings(html, pageUrl = SOURCES.valDeTravers.url) {
  const $ = cheerio.load(html);
  // schema.org Event JSON-LD blocks, keyed by EventON event id (`event_<id>_0`).
  const ld = {};
  $('script[type="application/ld+json"]').each((_, el) => {
    let json;
    try { json = JSON.parse(clean($(el).contents().text() || $(el).text())); } catch { return; }
    for (const it of (Array.isArray(json) ? json : [json])) {
      if (!it || it['@type'] !== 'Event') continue;
      const m = /event_(\d+)_/.exec(it['@id'] || '');
      if (m) ld[m[1]] = it;
    }
  });
  const rows = [];
  const seen = new Set();
  $('.eventon_list_event').each((_, el) => {
    const box = $(el);
    const id = clean(box.attr('data-event_id') || '');
    if (!id || seen.has(id)) return; // cinema and repeats share one id → collapse
    seen.add(id);
    const locAttrs = box.find('.event_location_attrs').first();
    const locBox = box.find('.evcal_location').first();
    const locationName = clean(locAttrs.attr('data-location_name') || locBox.attr('data-n') || '');
    const locationAddress = clean(locAttrs.attr('data-location_address') || locBox.attr('data-add_str') || '');
    const locationUrl = clean(locAttrs.attr('data-location_url') || '');
    const meta = ld[id] || {};
    const url = canonicalUrl(box.find('a[itemprop="url"]').attr('href') || meta.url || '', pageUrl);
    const title = decodeHtmlEntities(clean(meta.name || box.find('.evcal_event_title').first().text() || ''));
    const jsonStart = clean(meta.startDate || box.find('meta[itemprop="startDate"]').attr('content') || '');
    const jsonEnd = clean(meta.endDate || box.find('meta[itemprop="endDate"]').attr('content') || '');
    const description = decodeHtmlEntities(htmlToText(meta.description || ''));
    const image = clean(meta.image || box.find('meta[itemprop="image"]').attr('content') || '');
    const isCinema = /cinema-colisee/i.test(url) || /cin[ée]ma\s*colis[ée]e/i.test(locationName);
    rows.push({ id, url, title, jsonStart, jsonEnd, description, image, locationName, locationAddress, locationUrl, isCinema });
  });
  return rows;
}

function valDeTraversEventFromRow(row) {
  const start = parseEventonJsonLdDate(row.jsonStart);
  if (!start) return null;
  const startDate = start.iso;
  const end = parseEventonJsonLdDate(row.jsonEnd);
  // Keep a date-level end only for genuine multi-day items; same-day ends collapse.
  const endDate = end && end.date && end.date !== start.date ? end.date : null;
  const city = valDeTraversCity(row.locationAddress, row.locationName);
  const locationText = clean([row.locationName, row.locationAddress || city].filter(Boolean).join(', ')) || city;
  const hay = `${row.title} ${row.description} ${row.locationName}`;
  const ageText = /famille|enfants?|jeune public|tout public|d[èe]s\s*\d|d[èe]s\s*le plus jeune/i.test(hay)
    ? 'famille / tout public mentionné'
    : '';
  let priceText = '';
  if (/gratuit|entr[ée]e libre|libre participation|au chapeau|prix libre|acc[èe]s libre/i.test(hay)) {
    priceText = 'Gratuit / entrée libre (à confirmer)';
  }
  const officialSources = [row.url, row.locationUrl].filter(Boolean);
  return normalizeEvent({
    source: 'valDeTravers',
    title: row.title,
    startDate,
    endDate,
    locationName: row.locationName || city,
    locationText,
    city,
    url: row.url,
    description: row.description,
    ageText,
    priceText,
    tags: inferTags(hay),
    officialSources,
    sourceProvenance: `Val-de-Travers — agenda vallon.info (WordPress / EventON)${row.locationName ? `, ${row.locationName}` : ''}`,
    evidence: clean([
      row.title,
      startDate && `début ${startDate}`,
      endDate && `fin ${endDate}`,
      city && `lieu ${row.locationName ? `${row.locationName} (${city})` : city}`,
      priceText && `prix ${priceText}`,
      row.description
    ].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

// Best-effort event_type lookup via the public WP REST API to drop cinema (1275)
// and league-sport (78) noise. Returns { <id>: [typeIds] }; empty on any failure.
async function fetchValDeTraversTypes(ids) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return {};
  try {
    const url = `${SOURCES.valDeTravers.apiUrl}?include=${uniq.join(',')}&per_page=100&_fields=id,event_type`;
    const data = await fetchEmoiJson(url, 25000);
    const map = {};
    if (Array.isArray(data)) {
      for (const e of data) map[String(e.id)] = Array.isArray(e.event_type) ? e.event_type : [];
    }
    return map;
  } catch {
    return {};
  }
}

async function scrapeValDeTravers() {
  let html;
  try {
    html = await fetchHtml(SOURCES.valDeTravers.url, 35000);
  } catch (e) {
    return [{ source: 'valDeTravers', title: 'Agenda Val-de-Travers (vallon.info)', url: SOURCES.valDeTravers.url, error: e.message }];
  }
  const rows = extractValDeTraversListings(html, SOURCES.valDeTravers.url)
    .filter(r => !r.isCinema && r.title && r.startUnix);
  const typeById = await fetchValDeTraversTypes(rows.map(r => r.id));
  const EXCLUDE_TYPES = new Set([78, 1275]); // sports (league matches) + cinéma
  const today = new Date().toISOString().slice(0, 10);
  const events = [];
  for (const r of rows) {
    const types = typeById[r.id];
    if (Array.isArray(types) && types.length && types.every(t => EXCLUDE_TYPES.has(Number(t)))) continue;
    // Fallback heuristic when the type API is unavailable: drop league match noise.
    if (!types && (/\b(FC|HC|FSG|VBC)\b.*[-–]/i.test(r.title) || /\(\s*\d+e?\s*(?:ligue)?\s*\)/i.test(r.title))) continue;
    const ev = valDeTraversEventFromRow(r);
    if (ev && ev.startDate && (ev.endDate || ev.startDate).slice(0, 10) >= today) events.push(ev);
  }
  return uniqBy(events, e => e.url || e.id);
}

// --- Vaudfamille — agenda famille cantonal vaudois (portail qsPortal) ----------
// Portail QuickSite : /N600040/agenda-spectacles-loisirs-trocs.html est un
// formulaire GET qui rend côté serveur des cartes `.list-item` (âge `.dphage`,
// `abbr.date-from|date-to` en YYYY-MM-DD date-level, `.summary` titre, `p>small`
// lieu-nom, `.location` « Ville - détail »), paginé via `Page_0`. L'agenda étant
// CANTONAL (~1000 events, majorité Lausanne/Riviera/Genève), on borne fenêtre +
// pages et on GÉO-SCOPE au rayon Nord vaudois/Broye/Gros-de-Vaud (<= 35 km) via
// estimateDistanceKm ; les lieux hors table de distances sont écartés (gap).
const VAUDFAMILLE_MAX_PAGES = 15;
const VAUDFAMILLE_WINDOW_DAYS = 90;
const VAUDFAMILLE_MAX_KM = 35;
const VAUDFAMILLE_PAGE_CONCURRENCY = 4;

// DD.MM.YYYY for the dtmFrom/dtmTo query params, from a 'YYYY-MM-DD' string.
function vaudfamilleDateParam(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

function vaudfamilleSearchUrl(fromIso, toIso, page) {
  const base = SOURCES.vaudfamille.url;
  const qs = `dtmFrom=${vaudfamilleDateParam(fromIso)}&dtmTo=${vaudfamilleDateParam(toIso)}&search=Rechercher&Page_0=${page}`;
  return `${base}?${qs}`;
}

// The pager exposes a "Last" link `<a href="#p67" aria-label="Last">`; fall back to
// the highest `#p<N>` fragment, else 1.
function parseVaudfamilleLastPage(html) {
  const $ = cheerio.load(html);
  let last = 1;
  $('ul.pagination a[href^="#p"]').each((_, a) => {
    const m = ($(a).attr('href') || '').match(/#p(\d+)/);
    if (m) last = Math.max(last, Number(m[1]));
  });
  return last;
}

// Parse the server-rendered `.list-item` cards of one results page.
function extractVaudfamilleListings(html, baseUrl = SOURCES.vaudfamille.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('a.list-item').each((_, el) => {
    const $a = $(el);
    const href = $a.attr('href') || '';
    const title = clean($a.find('.summary').first().text());
    const ageText = clean($a.find('.dphage').first().text());
    const startDate = clean($a.find('abbr.date-from').first().attr('title') || '');
    const endRaw = clean($a.find('abbr.date-to').first().attr('title') || '');
    const venue = clean($a.find('.list-item-content p small').first().text());
    const location = clean($a.find('.location').first().text());
    if (!href || !title || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return;
    const endDate = /^\d{4}-\d{2}-\d{2}$/.test(endRaw) && endRaw !== startDate ? endRaw : null;
    // City = first segment before a " - "/" – " separator (else the whole label).
    const city = clean(location.split(/\s+[-–]\s+/)[0] || location);
    items.push({ url: canonicalUrl(href, baseUrl) || href, title, ageText, startDate, endDate, venue, location, city });
  });
  return items;
}

function vaudfamilleEventFromListing(l) {
  const venue = l.venue || l.location || l.city;
  const locationText = clean([l.venue, l.location].filter(Boolean).join(', ')) || l.city;
  const hay = `${l.title} ${venue} ${l.ageText}`;
  return normalizeEvent({
    source: 'vaudfamille',
    title: l.title,
    startDate: l.startDate,
    endDate: l.endDate,
    locationName: venue,
    locationText,
    city: l.city,
    url: l.url,
    description: clean([venue && `Lieu: ${venue}`, l.ageText && `Public: ${l.ageText}`].filter(Boolean).join(' — ')),
    ageText: l.ageText,
    tags: inferTags(`${hay} famille enfants sortie activité`),
    sourceProvenance: `Vaudfamille — agenda famille vaudois: ${l.url}`,
    officialSources: uniqBy([l.url, SOURCES.vaudfamille.url].filter(Boolean), x => x),
    evidence: clean([l.startDate, l.endDate, l.ageText, l.location, venue, l.title].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeVaudfamille() {
  const today = new Date().toISOString().slice(0, 10);
  const toIso = new Date(Date.now() + VAUDFAMILLE_WINDOW_DAYS * 86400000).toISOString().slice(0, 10);
  // Async fetch (never execFileSync here) so the ~15 page requests don't block the
  // shared event loop / SOURCE_TIMEOUT guard; page 1 first to learn the real last
  // page, then fetch the rest with bounded concurrency.
  let firstHtml;
  try {
    firstHtml = await fetchHtml(vaudfamilleSearchUrl(today, toIso, 1), 20000);
  } catch (e) {
    return [{ source: 'vaudfamille', title: 'Agenda famille Vaudfamille', url: SOURCES.vaudfamille.url, error: e.message }];
  }
  const lastPage = Math.min(parseVaudfamilleLastPage(firstHtml), VAUDFAMILLE_MAX_PAGES);
  const listings = extractVaudfamilleListings(firstHtml);
  const pages = [];
  for (let p = 2; p <= lastPage; p++) pages.push(p);
  for (let i = 0; i < pages.length; i += VAUDFAMILLE_PAGE_CONCURRENCY) {
    const batch = pages.slice(i, i + VAUDFAMILLE_PAGE_CONCURRENCY);
    const htmls = await Promise.all(batch.map(p =>
      fetchHtml(vaudfamilleSearchUrl(today, toIso, p), 20000).catch(() => null)));
    for (const html of htmls) if (html) listings.push(...extractVaudfamilleListings(html));
  }
  const events = [];
  for (const l of uniqBy(listings, x => x.url)) {
    const ev = vaudfamilleEventFromListing(l);
    if (!ev.startDate || (ev.endDate || ev.startDate).slice(0, 10) < today) continue;
    // Géo-scope: on ne garde que les lieux résolus dans le rayon régional.
    const km = estimateDistanceKm(ev);
    if (km == null || km > VAUDFAMILLE_MAX_KM) continue;
    events.push(ev);
  }
  return uniqBy(events, e => recommendationKey(e));
}

// --- FribourgRégion / Terroir Fribourg — Broye & Lac de Morat (WP REST) -------
// fribourg.ch (ex fribourgregion.ch) exposes an `event` post type on its public
// WP REST API. The canton-wide list is 845 events, so we scope by the `region`
// taxonomy to the two Broye / lakeside areas matching Johan's terroir / Lac de
// Morat / Estavayer-Payerne taste (182 + 194). Dates/times, price and venue
// only live on the detail pages (`#horaires`, `#tarifs`, `#description`,
// `#liens`), so each scoped event is enriched from its page.
function decodeHtmlEntities(s = '') {
  return clean(cheerio.load(`<x>${s || ''}</x>`)('x').text());
}

function parseFribourgHoraire(h5Text) {
  const t = clean(h5Text);
  const range = t.match(new RegExp(`du\\s+(\\d{1,2})(?:\\s+(${MONTH_RE})\\.?)?\\s+au\\s+(\\d{1,2})\\s+(${MONTH_RE})\\.?\\s+(\\d{4})`, 'i'));
  if (range) {
    const year = range[5];
    const startMonth = MONTHS[(range[2] || range[4]).toLowerCase()];
    const endMonth = MONTHS[range[4].toLowerCase()];
    return {
      startDate: `${year}-${startMonth}-${range[1].padStart(2, '0')}`,
      endDate: `${year}-${endMonth}-${range[3].padStart(2, '0')}`
    };
  }
  return { startDate: parseFrenchDate(t), endDate: null };
}

function fribourgCity(text, regionLabel = '') {
  // Town = a single (possibly hyphenated) capitalised token after a CH postal
  // code, e.g. "Estavayer-le-Lac", "Salavaux", "Sugiez".
  const m = clean(text).match(/\b(?:1[45]\d{2}|3[23]\d{2})\s+([A-ZÀ-Ÿ][a-zà-ÿ'’]+(?:-[A-Za-zà-ÿ'’]+)*)/);
  if (m) {
    // Adjacent CMS blocks can glue text without a space (e.g. "KerzersPrix");
    // split such CamelCase glue and cut at any trailing heading label.
    const town = clean(m[1]).replace(/([a-zà-ÿ])([A-ZÀ-Ÿ])/g, '$1 $2')
      .split(/\s+(?:Prix|Tarif|Description|Contact|Horaire|Lien|Website|Information)/)[0];
    return town.replace(/[\s.,;:\-]+$/, '').trim() || regionLabel;
  }
  return regionLabel;
}

function parseFribourgDetail(html, listing, opts = {}) {
  const $ = cheerio.load(html);
  const base = opts.baseUrl || SOURCES.fribourgTerroir.baseUrl;
  const regionLabel = opts.regionLabel || 'Broye / Lac de Morat';
  const url = canonicalUrl(listing.link, base);
  const title = decodeHtmlEntities(listing?.title?.rendered || listing?.title || '') || clean($('h1').first().text());
  const description = clean($('#description').text());
  const tarifText = clean($('#tarifs').text());
  let priceText = clean(tarifText.replace(/^\s*Prix\s*/i, ''));
  if (/gratuit|entr[ée]e libre|kostenlos|\bfree\b/i.test(`${tarifText} ${description} ${title}`)) {
    priceText = priceText || 'Gratuit / entrée libre (à confirmer)';
  }
  const website = $('#liens a[href]').map((i, el) => $(el).attr('href')).get()
    .find(h => h && /^https?:/i.test(h) && !/fribourg\.ch/i.test(h)) || '';
  // Scope city lookup to clean blocks only — the full `main` text glues adjacent
  // CMS blocks without spaces. #fp_contact carries the area tourism-office town
  // (Morat / Estavayer), a good region-level approximation when no venue town shows.
  const city = fribourgCity(`${description} ${$('#fp_contact').text()}`, regionLabel);
  const officialSources = [url, website].filter(Boolean);

  const occurrences = [];
  $('#horaires .horaires h5').each((i, el) => {
    const $h = $(el);
    const { startDate, endDate } = parseFribourgHoraire($h.text());
    if (!startDate) return;
    occurrences.push({ startDate, endDate, timeText: clean($h.nextUntil('h5').text()) });
  });

  const tags = inferTags(`${title} ${description} ${regionLabel}`);
  const ageText = /famille|enfant|jeune public|tout public|kinder|familien/i.test(`${title} ${description}`)
    ? 'famille / tout public mentionné' : '';
  const events = [];
  for (const occ of occurrences.slice(0, 12)) {
    events.push(normalizeEvent({
      source: 'fribourgTerroir',
      title,
      startDate: isoDateZurich(occ.startDate, occ.timeText),
      endDate: occ.endDate,
      locationName: city || regionLabel,
      locationText: clean([city, regionLabel].filter(Boolean).join(' — ')),
      city: city || regionLabel,
      url,
      description,
      ageText,
      priceText,
      tags,
      officialSources,
      sourceProvenance: `FribourgRégion / Terroir Fribourg (${regionLabel}) — WP REST event API, détail enrichi`,
      evidence: clean([
        title,
        occ.startDate && `date ${occ.startDate}`,
        occ.endDate && `→ ${occ.endDate}`,
        occ.timeText && `horaire ${occ.timeText}`,
        city && `lieu ${city}`,
        priceText && `tarif ${priceText}`,
        description
      ].filter(Boolean).join(' | '))
    }));
  }
  return events;
}

async function scrapeFribourgTerroir() {
  const regions = SOURCES.fribourgTerroir.regions;
  const regionIds = Object.keys(regions).join(',');
  const listings = [];
  try {
    for (let page = 1; page <= 6; page++) {
      const url = `${SOURCES.fribourgTerroir.apiUrl}?region=${regionIds}&per_page=100&page=${page}&_fields=id,link,title,region`;
      let batch;
      try {
        batch = await fetchEmoiJson(url, 30000);
      } catch (e) {
        break; // WP returns HTTP 400 past the last page; treat as end of pagination.
      }
      if (!Array.isArray(batch) || !batch.length) break;
      listings.push(...batch);
      if (batch.length < 100) break;
    }
  } catch (e) {
    return [{ source: 'fribourgTerroir', title: 'FribourgRégion agenda', url: SOURCES.fribourgTerroir.url, error: e.message }];
  }
  if (!listings.length) return [];

  const today = new Date().toISOString().slice(0, 10);
  const deadline = Date.now() + 75000; // stay under the 90s per-source guard; return partial if slow.
  const events = [];
  const batchSize = 8;
  for (let i = 0; i < listings.length; i += batchSize) {
    if (Date.now() > deadline) break;
    const batch = listings.slice(i, i + batchSize);
    const parsed = await Promise.all(batch.map(async (listing) => {
      const regionId = (listing.region || []).find(r => regions[r]);
      const regionLabel = regions[regionId] || 'Broye / Lac de Morat';
      try {
        const html = await fetchHtml(listing.link, 20000);
        return parseFribourgDetail(html, listing, { regionLabel, baseUrl: SOURCES.fribourgTerroir.baseUrl });
      } catch (e) {
        return [];
      }
    }));
    for (const evs of parsed) {
      for (const ev of evs) {
        // Keep upcoming + currently-running (range) occurrences; the canton list is not date-sorted.
        const effectiveEnd = (ev.endDate || ev.startDate || '').slice(0, 10);
        if (effectiveEnd && effectiveEnd >= today) events.push(ev);
      }
    }
  }
  return uniqBy(events, e => e.id);
}

// --- Payerne (Broye) communal manifestations --------------------------------
// www.payerne.ch is a WordPress site whose /manifestations/ page renders the
// whole season as a static Bootstrap accordion: one `.card` per event with a
// header "<date prefix> - <title>" and a body holding the authoritative French
// date sentence ("a lieu le …" / "du … au …" / "le X et Y …"), an
// "Emplacement" line, an optional "Horaire(s)" line and an external info link.
// There is no per-event detail page or REST `event` type, so events use a
// stable #heading fragment of the manifestations page as their URL and the
// external "Informations / Programme complet" link is kept as evidence. The
// strongly Broye/terroir-flavoured programme (caves ouvertes, Red Pigs / Poulpe
// / Malt'Broye / Foodtruck festivals, Marché du Jeu, Fête de la Terre, slowUp)
// fits Johan's La Dérivée / free-festival taste.
function fetchPayerneHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  const caBundle = path.join(__dirname, SOURCES.payerne.caBundle);
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--cacert', caBundle, '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Parse the authoritative French date sentence from a Payerne card body. Days,
// months and years are matched positionally so days that omit their own month
// or year inherit the next one to their right (handles "du 5 au 7 juin 2026",
// "le 26 et 27 juin 2026", "le 31 juillet et 1er août 2026", cross-year ranges).
function parsePayerneDateSentence(text, fallbackYear = 2026) {
  const t = clean(text).toLowerCase().replace(/(\d)\s*er\b/g, '$1');
  const sm = t.match(/(?:a|ont|aura|auront)\s+lieu[^.]*|se\s+d[ée]roule[nt]?[^.]*|\bdu\s+\d[^.]*/);
  let sentence = sm ? sm[0] : t;
  sentence = sentence.split(/\b(?:emplacement|horaires?|informations?|programme|animations|plus d)/i)[0];
  const months = [...sentence.matchAll(new RegExp(`\\b(${MONTH_RE})\\b`, 'gi'))].map(m => ({ i: m.index, v: MONTHS[m[1].toLowerCase().replace(/\.$/, '')] }));
  const years = [...sentence.matchAll(/\b(20\d{2})\b/g)].map(m => ({ i: m.index, v: m[1] }));
  const days = [...sentence.matchAll(/\b(\d{1,2})\b/g)].map(m => ({ i: m.index, v: m[1].padStart(2, '0') }));
  if (!days.length || !months.length) return null;
  const pick = (arr, idx) => { const after = arr.filter(x => x.i >= idx); return (after[0] || arr[arr.length - 1]).v; };
  const toDate = d => `${pick(years, d.i) || fallbackYear}-${pick(months, d.i)}-${d.v}`;
  const isRange = (/\bdu\b/.test(sentence) && /\bau\b/.test(sentence)) || /\bet\b/.test(sentence) || days.length > 1;
  const startDate = toDate(days[0]);
  const endDate = isRange ? toDate(days[days.length - 1]) : null;
  return { startDate, endDate: endDate === startDate ? null : endDate };
}

function extractPayerneCards(html, pageUrl = SOURCES.payerne.url) {
  const $ = cheerio.load(html);
  const cards = [];
  $('.card').each((_, el) => {
    const $el = $(el);
    const header = $el.find('.card-header').first();
    if (!header.length) return;
    const headingId = (header.attr('id') || '').replace(/^heading-?/, '');
    const headerText = clean(header.find('.col').first().text() || header.text());
    const $body = $el.find('.card-body.the-content').first();
    if (!headerText || !$body.length) return;
    const title = clean(headerText.replace(/^\s*\d[^-–]*[-–]\s*/, '')) || headerText;
    const dateSentence = clean($body.find('p').first().text());
    const bodyText = clean($body.text());
    const dates = parsePayerneDateSentence(dateSentence || bodyText) || parsePayerneDateSentence(headerText);
    if (!dates) return;
    let emplacement = '';
    let horaire = '';
    $body.find('li').each((__, li) => {
      const txt = clean($(li).text());
      if (/^emplacement\s*:/i.test(txt)) emplacement = clean(txt.replace(/^emplacement\s*:/i, ''));
      else if (/^horaires?\s*:/i.test(txt) && !horaire) horaire = clean(txt.replace(/^horaires?\s*:/i, ''));
    });
    const links = [];
    $body.find('a[href]').each((__, a) => {
      const href = canonicalUrl($(a).attr('href'), pageUrl);
      if (href && !/payerne\.ch\/manifestations/i.test(href)) links.push(href);
    });
    const fragment = headingId ? `#heading-${headingId}` : `#${sha(title)}`;
    cards.push({
      title, startDate: dates.startDate, endDate: dates.endDate, emplacement, horaire,
      description: bodyText, url: `${pageUrl}${fragment}`, officialSources: uniqBy(links, x => x), provenance: pageUrl
    });
  });
  return uniqBy(cards, c => `${c.title}|${c.startDate}`);
}

async function scrapePayerne() {
  let html;
  try {
    html = fetchPayerneHtml(SOURCES.payerne.url, 30000);
  } catch (e) {
    return [{ source: 'payerne', title: 'Payerne manifestations', url: SOURCES.payerne.url, error: e.message }];
  }
  const today = new Date().toISOString().slice(0, 10);
  const events = extractPayerneCards(html, SOURCES.payerne.url).map(c => {
    const priceText = (c.description.match(/gratuit\w*|entr[ée]e libre|chf\s?\d+[.\-]?\d*|\d+[.\-]\s?(?:chf|frs?)\b/i) || [''])[0];
    return normalizeEvent({
      source: 'payerne', title: c.title, startDate: isoDate(c.startDate, c.horaire), endDate: c.endDate,
      locationName: c.emplacement || 'Payerne', locationText: [c.emplacement, 'Payerne'].filter(Boolean).join(', '),
      city: cityFromLocation(c.emplacement, 'Payerne'), url: c.url, description: c.description,
      ageText: /enfants?|famille|jeunesse|jouets?|p[ée]tanque|march[ée] du jeu/i.test(c.description) ? 'tout public / famille' : '',
      priceText: clean(priceText), officialSources: c.officialSources,
      sourceProvenance: `Commune de Payerne – manifestations: ${SOURCES.payerne.url}`,
      evidence: clean(`${c.startDate}${c.endDate ? ' → ' + c.endDate : ''} | ${c.horaire || ''} | ${c.description}`).slice(0, 1200)
    });
  });
  // Keep upcoming + currently-running occurrences (the page lists the full season).
  return uniqBy(events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today), e => recommendationKey(e));
}

// --- Commune de Vully-les-Lacs (I-Web static agenda) ---------------------------
// Node fetch is flaky on these I-Web communal sites (see echallens), so use a
// curl-backed fetch for reliability and speed.
function fetchVullyHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

function vullyPageUrl(page = 1) {
  return page <= 1 ? SOURCES.vullyLesLacs.url : `${SOURCES.vullyLesLacs.url}/${page}`;
}

// Parse an upcoming Vully agenda date cell: `dayText` is the <span> content
// ("4", "14-16") and `monthText` the trailing month abbreviation(s) ("juil.",
// "août", "janv.-déc."). Returns null when the cell is a past-event cell (the
// trailing text is a 4-digit year like "2024") or is unparseable. Years are NOT
// assigned here — the listing is chronological, so years are resolved in order by
// assignVullyYears.
function parseVullyListingDate(dayText, monthText) {
  const mt = clean(monthText);
  if (/^\s*20\d{2}\s*$/.test(mt)) return null; // past-event cell (year in the month slot)
  const monthMatches = [...mt.toLowerCase().matchAll(new RegExp(`(${MONTH_RE})`, 'gi'))]
    .map(m => MONTHS[m[1].toLowerCase().replace(/\.$/, '')]).filter(Boolean);
  if (!monthMatches.length) return null;
  const dayNums = [...clean(dayText).matchAll(/\d{1,2}/g)].map(m => m[0].padStart(2, '0'));
  if (!dayNums.length) return null;
  const startMonth = monthMatches[0];
  const endMonth = monthMatches[monthMatches.length - 1];
  const startDay = dayNums[0];
  const endDay = dayNums[dayNums.length - 1];
  const isRange = dayNums.length > 1 || monthMatches.length > 1;
  return { startDay, startMonth, endDay: isRange ? endDay : null, endMonth: isRange ? endMonth : startMonth };
}

// Extract the upcoming events from one agenda page, in listing order. Stops at the
// first past-format card (reachedPast=true) because everything after it is past.
function extractVullyListings(html, pageUrl = SOURCES.vullyLesLacs.url) {
  const $ = cheerio.load(html);
  const items = [];
  let reachedPast = false;
  $('.card-body .media').each((_, el) => {
    if (reachedPast) return;
    const $el = $(el);
    const $date = $el.find('.media-date').first();
    const $body = $el.find('.media-body').first();
    if (!$date.length || !$body.length) return;
    const dayText = clean($date.find('span').first().text());
    const monthText = clean($date.clone().children().remove().end().text());
    const title = clean($body.find('.media-title').first().text());
    if (!title) return;
    if (/^\s*20\d{2}\s*$/.test(monthText)) { reachedPast = true; return; } // past section begins
    if (/annoncez\s+votre\s+manifestation/i.test(title)) return; // year-round placeholder card
    const parsed = parseVullyListingDate(dayText, monthText);
    if (!parsed) return;
    const description = clean($body.children('div').not('.d-flex').first().text());
    const links = [];
    $body.find('a[href]').each((__, a) => {
      const href = $(a).attr('href');
      if (href && /^https?:/i.test(href)) links.push(href);
    });
    items.push({ ...parsed, title, description, links: uniqBy(links, x => x), dateText: clean(`${dayText} ${monthText}`) });
  });
  return { items, reachedPast };
}

// Resolve years for chronological (ascending) upcoming listings. The first event
// year is inferred from the current month; subsequent years increment whenever the
// month wraps backwards (Dec -> Jan) relative to the previous event.
function assignVullyYears(listings, now = new Date()) {
  const curY = now.getUTCFullYear();
  const curM = now.getUTCMonth() + 1;
  let prevMonth = null, prevYear = null;
  return listings.map(l => {
    const sm = Number(l.startMonth);
    let year;
    if (prevMonth === null) year = sm >= curM ? curY : curY + 1;
    else year = sm < prevMonth ? prevYear + 1 : prevYear;
    const startDate = `${year}-${l.startMonth}-${l.startDay}`;
    let endDate = null;
    if (l.endDay) {
      const em = Number(l.endMonth);
      const endYear = em < sm ? year + 1 : year;
      endDate = `${endYear}-${l.endMonth}-${l.endDay}`;
    }
    prevMonth = sm; prevYear = year;
    return { ...l, startDate, endDate: endDate === startDate ? null : endDate };
  });
}

const VULLY_VILLAGES = ['Salavaux', 'Vallamand', 'Mur', 'Chabrey', 'Constantine', 'Montmagny', 'Villars-le-Grand', 'Bellerive', 'Cotterd', 'Guévaux'];

async function scrapeVully() {
  const listings = [];
  let stop = false;
  for (let page = 1; page <= 6 && !stop; page++) {
    let html;
    try {
      html = fetchVullyHtml(vullyPageUrl(page), 30000);
    } catch (e) {
      if (page === 1) return [{ source: 'vullyLesLacs', title: 'Vully-les-Lacs agenda', url: SOURCES.vullyLesLacs.url, error: e.message }];
      break;
    }
    const { items, reachedPast } = extractVullyListings(html, SOURCES.vullyLesLacs.url);
    listings.push(...items);
    if (reachedPast || items.length === 0) stop = true;
  }
  const dated = assignVullyYears(listings);
  const today = new Date().toISOString().slice(0, 10);
  const events = dated.map(l => {
    const haystack = `${l.title} ${l.description}`;
    const village = VULLY_VILLAGES.find(v => new RegExp(`\\b${v}\\b`, 'i').test(haystack)) || '';
    const priceText = (l.description.match(/gratuit\w*|entr[ée]e libre|chf\s?\d+[.\-]?\d*|\d+[.\-]\s?(?:chf|frs?)\b|d[èe]s\s?\d+[.\-]/i) || [''])[0];
    return normalizeEvent({
      source: 'vullyLesLacs', title: l.title,
      startDate: isoDate(l.startDate, l.description), endDate: l.endDate,
      locationName: village || 'Vully-les-Lacs',
      locationText: [village, 'Vully-les-Lacs'].filter(Boolean).join(', '),
      city: 'Vully-les-Lacs',
      url: `${SOURCES.vullyLesLacs.url}#${sha(`${l.title}|${l.startDate}`)}`,
      description: l.description || l.title,
      ageText: /enfants?|famille|jeunesse|tout public|gâteaux|chasse aux|contes?|marmots?/i.test(haystack) ? 'tout public / famille' : '',
      priceText: clean(priceText),
      tags: inferTags(`${haystack} Vully lac vignoble terroir village`),
      sourceProvenance: `Commune de Vully-les-Lacs – agenda: ${SOURCES.vullyLesLacs.url} (${l.dateText})`,
      officialSources: [SOURCES.vullyLesLacs.url, ...l.links].filter(Boolean),
      evidence: clean(`${l.dateText} | ${l.startDate}${l.endDate ? ' → ' + l.endDate : ''} | ${l.description} | ${l.links.join(' ')}`).slice(0, 1200)
    });
  });
  return uniqBy(events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today), e => recommendationKey(e));
}

// --- Morat / Murten — agenda communal (I-Web) --------------------------------
function murtenMoratEventUrl(id) {
  return id ? canonicalUrl(`/_rte/anlass/${id}`, SOURCES.murtenMorat.baseUrl) : '';
}

// German detail date/time line, e.g. "15. Nov. 2026, 13.00 Uhr - 17.00 Uhr".
// The listing epoch (datumVon) is authoritative for the day; we only pull the
// start/end clock time from the detail page and normalize "13.00" -> "13:00".
function parseMurtenDetailTime(text) {
  const uhrMatches = [...clean(text).matchAll(/(\d{1,2})[.:h](\d{2})\s*Uhr/gi)];
  if (!uhrMatches.length) return { startTime: '', endTime: '' };
  const norm = m => `${String(Number(m[1])).padStart(2, '0')}:${m[2]}`;
  return { startTime: norm(uhrMatches[0]), endTime: uhrMatches[1] ? norm(uhrMatches[1]) : '' };
}

function extractMurtenListings(html) {
  const $ = cheerio.load(html);
  const attr = $('#anlassList').attr('data-entities');
  if (!attr) return [];
  let payload;
  try { payload = JSON.parse(attr); } catch { return []; }
  return (payload.data || []).map(row => {
    const name$ = cheerio.load(row.name || '');
    const title = clean(name$.text() || row.name);
    const link = name$('a').attr('href');
    const id = row.id || (link && (link.match(/anlass\/(\d+)/) || [])[1]) || '';
    const ort = clean(cheerio.load(row.ort || '').text() || row.ort || 'Murten');
    const venue = clean(cheerio.load(row.lokalitaet || '').text() || row.lokalitaet || '');
    const organisatorText = clean(cheerio.load(row.organisator || '').text() || row.organisator || '');
    const organizer = /^https?:\/\//i.test(organisatorText) ? '' : organisatorText;
    const organizerUrl = /^https?:\/\//i.test(organisatorText) ? organisatorText : ((row.organisator || '').match(/https?:\/\/[^"'\s<]+/) || [''])[0];
    const startDate = iwebTimestampToZurichIso(row.datumVon || row['datumVon-sort']);
    const endDate = iwebTimestampToZurichIso(row.datumBis || row['datumBis-sort']);
    return {
      id,
      title,
      url: murtenMoratEventUrl(id) || canonicalUrl(link, SOURCES.murtenMorat.url),
      startDate: startDate ? startDate.slice(0, 10) : null,
      endDate: endDate && endDate.slice(0, 10) !== (startDate || '').slice(0, 10) ? endDate.slice(0, 10) : null,
      locationText: clean([venue, ort].filter(Boolean).join(', ')) || ort,
      city: ort,
      organizer,
      organizerUrl
    };
  }).filter(x => x.id && x.title && x.startDate);
}

function parseMurtenDetail(html, fallback = {}) {
  const $ = cheerio.load(html);
  $('script, style, nav, header, footer').remove();
  const mainText = clean($('main').first().text()) || clean($('body').text());
  const { startTime, endTime } = parseMurtenDetailTime(mainText);
  const startDate = startTime ? isoDateZurich(fallback.startDate, startTime) : fallback.startDate;
  const endDate = fallback.endDate
    ? (endTime ? isoDateZurich(fallback.endDate, endTime) : fallback.endDate)
    : (endTime && startTime ? isoDateZurich(fallback.startDate, endTime) : null);
  const freeMatch = mainText.match(/eintritt\s+frei|kostenlos|gratis|freier\s+eintritt/i);
  const priceMatch = mainText.match(/CHF\s?\d+[.\-]?\d*|\d+[.\-]\s?(?:CHF|Fr\.?)\b/i);
  const price = freeMatch ? freeMatch[0] : (priceMatch ? priceMatch[0] : '');
  // Description: drop the leading breadcrumb/title and the date/time sentence.
  let description = mainText;
  if (fallback.title) description = description.replace(fallback.title, ' ');
  description = clean(description
    .replace(/^.*?(?:Inhalt|Kontakt)?\s*/i, m => m.length > 400 ? '' : m)
    .replace(/\d{1,2}\.\s*[A-Za-zä]+\.?\s*\d{4},?\s*\d{1,2}[.:h]\d{2}\s*Uhr(?:\s*-\s*\d{1,2}[.:h]\d{2}\s*Uhr)?/i, ' ')
  ).slice(0, 700) || fallback.organizer || fallback.title;
  const familyHay = `${fallback.title} ${description} ${fallback.organizer}`;
  const ageText = /famil|kinder|\bkind\b|spielfest|spielnachmittag|jugend|für alle|puur|märit|märt|markt|brocante|fest\b|kino|theater|lauf/i.test(familyHay)
    ? 'famille / tout public possible' : '';
  const officialSources = [fallback.organizerUrl, fallback.url].filter(Boolean);
  const evidence = clean([fallback.title, startDate, endDate, fallback.locationText, fallback.organizer, price, description].filter(Boolean).join(' | ')).slice(0, 1200);
  return normalizeEvent({
    source: 'murtenMorat',
    title: fallback.title,
    startDate,
    endDate: endDate && endDate !== startDate ? endDate : (fallback.endDate && fallback.endDate !== fallback.startDate ? fallback.endDate : null),
    locationName: (fallback.locationText || 'Murten').split(',')[0],
    locationText: fallback.locationText || 'Murten',
    city: fallback.city || 'Murten',
    url: fallback.url,
    description,
    priceText: price,
    ageText,
    tags: inferTags(`${familyHay} Morat Murten lac lakeside vieille ville festival`),
    sourceProvenance: `Ville de Morat / Stadt Murten — agenda des manifestations: ${fallback.url}`,
    officialSources,
    evidence
  });
}

async function scrapeMurtenMorat() {
  let html;
  try {
    html = await fetchHtml(SOURCES.murtenMorat.url, 30000);
  } catch (e) {
    return [{ source: 'murtenMorat', title: 'Morat / Murten agenda', url: SOURCES.murtenMorat.url, error: e.message }];
  }
  const listings = extractMurtenListings(html);
  const today = new Date().toISOString().slice(0, 10);
  const events = [];
  for (const item of listings) {
    // Skip clearly past single-day events before spending a detail fetch.
    if (((item.endDate || item.startDate) || '').slice(0, 10) < today) continue;
    try {
      const detailHtml = await fetchHtml(item.url, 20000);
      events.push(parseMurtenDetail(detailHtml, item));
    } catch (e) {
      events.push(normalizeEvent({
        source: 'murtenMorat', title: item.title, startDate: item.startDate, endDate: item.endDate,
        locationName: (item.locationText || 'Murten').split(',')[0], locationText: item.locationText, city: item.city,
        url: item.url, description: item.organizer || item.title,
        tags: inferTags(`${item.title} ${item.organizer} Morat Murten lac`),
        sourceProvenance: `Ville de Morat / Stadt Murten — agenda des manifestations: ${item.url}`,
        officialSources: [item.organizerUrl, item.url].filter(Boolean),
        evidence: clean([item.title, item.startDate, item.endDate, item.locationText, item.organizer].filter(Boolean).join(' | '))
      }));
    }
  }
  return uniqBy(events.filter(e => e.title && e.startDate), e => recommendationKey(e));
}

// --- Chavornay — agenda communal (I-Web, Nord vaudois) -----------------------
// The raw listing link is `/_rte/anlass/<id>`, which 301-redirects to the
// canonical `/anlaesseaktuelles/<id>` detail page; we store the canonical form
// directly so the stable URL matches what a visitor lands on.
function chavornayEventUrl(id) {
  return id ? canonicalUrl(`/anlaesseaktuelles/${id}`, SOURCES.chavornay.baseUrl) : '';
}

// Conservative French start-time extraction from a detail body. Civic items
// (votations/élections) carry polling-office opening hours that are NOT event
// times, so the caller guards those out by title; here we only accept a time
// introduced by a real event cue ("dès", "à", "départ", "ouverture", "portes",
// "rendez-vous") to avoid grabbing incidental hours.
function parseChavornayDetailTime(text) {
  const m = clean(text).match(/(?:d[èe]s|\bà\b|d[ée]part\s*:?|ouverture\s*:?|portes\s*:?|rendez-?vous\s*:?)\s*(\d{1,2})\s*h\s*(\d{2})?/i);
  if (!m) return '';
  const hour = Number(m[1]);
  if (hour > 23) return '';
  return `${String(hour).padStart(2, '0')}:${m[2] || '00'}`;
}

function extractChavornayListings(html) {
  const $ = cheerio.load(html);
  const attr = $('#anlassList').attr('data-entities');
  if (!attr) return [];
  let payload;
  try { payload = JSON.parse(attr); } catch { return []; }
  return (payload.data || []).map(row => {
    const name$ = cheerio.load(row.name || '');
    const title = clean(name$.text() || row.name);
    const link = name$('a').attr('href');
    const id = row.id || (link && (link.match(/anlass\/(\d+)/) || [])[1]) || '';
    const ort = clean(cheerio.load(row.ort || '').text() || row.ort || 'Chavornay').split('\n')[0] || 'Chavornay';
    const venue = clean(cheerio.load(row.lokalitaet || '').text() || row.lokalitaet || '').split('\n')[0];
    const organisatorText = clean(cheerio.load(row.organisator || '').text() || row.organisator || '');
    const organizer = /^https?:\/\//i.test(organisatorText) ? '' : organisatorText;
    const organizerUrl = /^https?:\/\//i.test(organisatorText) ? organisatorText : ((row.organisator || '').match(/https?:\/\/[^"'\s<]+/) || [''])[0];
    const startDate = iwebTimestampToZurichIso(row.datumVon || row['datumVon-sort']);
    const endDate = iwebTimestampToZurichIso(row.datumBis || row['datumBis-sort']);
    return {
      id,
      title,
      url: chavornayEventUrl(id) || canonicalUrl(link, SOURCES.chavornay.url),
      startDate: startDate ? startDate.slice(0, 10) : null,
      endDate: endDate && endDate.slice(0, 10) !== (startDate || '').slice(0, 10) ? endDate.slice(0, 10) : null,
      locationText: clean([venue, ort].filter(Boolean).join(', ')) || ort,
      city: ort,
      organizer,
      organizerUrl
    };
  }).filter(x => x.id && x.title && x.startDate);
}

function parseChavornayDetail(html, fallback = {}) {
  const $ = cheerio.load(html);
  $('script, style, nav, header, footer').remove();
  let mainText = clean($('main').first().text()) || clean($('body').text());
  // Drop the I-Web breadcrumb prefix and the "modify this listing" boilerplate tail.
  const cut = mainText.search(/Objets associés|Si vous souhaitez modifier|Partager\b/i);
  if (cut > 0) mainText = clean(mainText.slice(0, cut));
  const isCivic = /votation|élection|election|scrutin/i.test(fallback.title || '');
  const startTime = (!isCivic && !fallback.endDate) ? parseChavornayDetailTime(mainText) : '';
  const startDate = startTime ? isoDateZurich(fallback.startDate, startTime) : fallback.startDate;
  const freeMatch = mainText.match(/entr[ée]e?\s+libre|entr[ée]e?\s+gratuite|gratuit(?:e|es)?\b|prix\s+libre/i);
  const priceMatch = mainText.match(/CHF\s?\d+[.\-]?\d*|\d+[.\-]\s?(?:CHF|Fr\.?)\b/i);
  const price = freeMatch ? freeMatch[0] : (priceMatch ? priceMatch[0] : '');
  // Description: strip the leading title + venue/address/date fragment, keep the body.
  let description = mainText;
  if (fallback.title) { const i = description.indexOf(fallback.title); if (i >= 0) description = description.slice(i + fallback.title.length); }
  description = clean(description
    .replace(/\b\d{1,2}\s*[a-zàâäéèêëîïôöûü]+\.?\s*\d{4}(?:\s*-\s*\d{1,2}\s*[a-zàâäéèêëîïôöûü]+\.?\s*\d{4})?/i, ' ')
    .replace(/^\s*(?:\d{4}\s+)?[A-Za-zÀ-ÿ'’\- ]{0,60}?(?:Contact\b)/i, m => m.length > 120 ? '' : ' ')
  ).slice(0, 700) || fallback.organizer || fallback.title;
  const familyHay = `${fallback.title} ${description} ${fallback.organizer}`;
  const ageText = /famil|enfant|jeunesse|ejed|caf[ée]\s+contact|cr[ée]atif|march[ée]|f[êe]te|atelier|conte|spectacle|jeux|ludoth[èe]que|brocante|cirque|tout\s+public|d[èe]s\s+\d/i.test(familyHay)
    ? 'famille / tout public possible' : '';
  const officialSources = [fallback.organizerUrl, fallback.url].filter(Boolean);
  const evidence = clean([fallback.title, startDate, fallback.endDate, fallback.locationText, fallback.organizer, price, description].filter(Boolean).join(' | ')).slice(0, 1200);
  return normalizeEvent({
    source: 'chavornay',
    title: fallback.title,
    startDate,
    endDate: fallback.endDate && fallback.endDate !== fallback.startDate ? fallback.endDate : null,
    locationName: (fallback.locationText || 'Chavornay').split(',')[0],
    locationText: fallback.locationText || 'Chavornay',
    city: fallback.city || 'Chavornay',
    url: fallback.url,
    description,
    priceText: price,
    ageText,
    tags: inferTags(`${familyHay} Chavornay Nord vaudois village famille`),
    sourceProvenance: `Commune de Chavornay — agenda des manifestations: ${fallback.url}`,
    officialSources,
    evidence
  });
}

async function scrapeChavornay() {
  let html;
  try {
    html = await fetchHtml(SOURCES.chavornay.url, 30000);
  } catch (e) {
    return [{ source: 'chavornay', title: 'Chavornay agenda', url: SOURCES.chavornay.url, error: e.message }];
  }
  const listings = extractChavornayListings(html);
  const today = new Date().toISOString().slice(0, 10);
  const events = [];
  for (const item of listings) {
    // Skip clearly past events before spending a detail fetch.
    if (((item.endDate || item.startDate) || '').slice(0, 10) < today) continue;
    try {
      const detailHtml = await fetchHtml(item.url, 20000);
      events.push(parseChavornayDetail(detailHtml, item));
    } catch (e) {
      events.push(normalizeEvent({
        source: 'chavornay', title: item.title, startDate: item.startDate, endDate: item.endDate,
        locationName: (item.locationText || 'Chavornay').split(',')[0], locationText: item.locationText, city: item.city,
        url: item.url, description: item.organizer || item.title,
        tags: inferTags(`${item.title} ${item.organizer} Chavornay Nord vaudois village`),
        sourceProvenance: `Commune de Chavornay — agenda des manifestations: ${item.url}`,
        officialSources: [item.organizerUrl, item.url].filter(Boolean),
        evidence: clean([item.title, item.startDate, item.endDate, item.locationText, item.organizer].filter(Boolean).join(' | '))
      }));
    }
  }
  return uniqBy(events.filter(e => e.title && e.startDate), e => recommendationKey(e));
}

// --- Centre-Nature BirdLife de La Sauge (Cudrefin, Grande Cariçaie) -----------
// Drupal page; Node fetch works, but use a curl-backed fetch for the same
// reliability the other communal/CMS sources rely on.
function fetchLaSaugeHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Parse a La Sauge `<h4>` date line, e.g. "Samedi 4 juillet, 13h – 15h",
// "Lundi 13 juillet au vendredi 17 juillet, 8h30 – 17h", "Samedi 1er août, 20h – 22h30".
// Times always follow the date (the first `\d+h` token starts the time part).
// Days/months are matched positionally so a range's first day inherits the month
// to its right. Years are NOT assigned here (see assignLaSaugeYears).
function parseLaSaugeDateLine(text) {
  let t = clean(text).toLowerCase().replace(/(\d)\s*er\b/g, '$1');
  t = t.replace(/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/g, ' ');
  const normTime = (h, m) => { const H = Number(h); return H > 23 ? '' : `${String(H).padStart(2, '0')}:${(m || '00').padStart(2, '0')}`; };
  const times = [...t.matchAll(/(\d{1,2})\s*h\s*(\d{2})?/g)].map(m => normTime(m[1], m[2])).filter(Boolean);
  const firstH = t.search(/\d{1,2}\s*h/);
  const dateSeg = firstH >= 0 ? t.slice(0, firstH) : t;
  const months = [...dateSeg.matchAll(new RegExp(`(${MONTH_RE})`, 'gi'))].map(m => ({ i: m.index, v: MONTHS[m[1].toLowerCase().replace(/\.$/, '')] }));
  const days = [...dateSeg.matchAll(/\b(\d{1,2})\b/g)].map(m => ({ i: m.index, v: m[1].padStart(2, '0') }));
  if (!days.length || !months.length) return null;
  const pick = (arr, idx) => { const after = arr.filter(x => x.i >= idx); return (after[0] || arr[arr.length - 1]).v; };
  const isRange = /\bau\b/.test(dateSeg) || days.length > 1;
  return {
    startDay: days[0].v, startMonth: pick(months, days[0].i),
    endDay: isRange ? days[days.length - 1].v : null, endMonth: pick(months, days[days.length - 1].i),
    startTime: times[0] || '', endTime: times[1] || '', dateText: clean(text)
  };
}

// Extract La Sauge events in document order (month sections juin→novembre). Each
// event is a `<h4>` date line followed by `<p><strong>` title, `<p>` description(s)
// and a `<p><i>` meta line with links (Pour en savoir plus / inscription / Prix).
function extractLaSaugeListings(html) {
  const $ = cheerio.load(html);
  const yearMatch = clean($.root().text()).match(/programme\s+annuel\s+(20\d{2})/i);
  const baseYear = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
  const listings = [];
  $('div.collapse[id]').each((_, div) => {
    $(div).find('h4').each((__, h4) => {
      const dl = parseLaSaugeDateLine($(h4).text());
      if (!dl) return;
      const block = $(h4).nextUntil('h4');
      let title = '';
      const descParts = [];
      let meta = '';
      const links = [];
      block.filter('p').each((k, p) => {
        const $p = $(p);
        const txt = clean($p.text());
        if (!txt) return;
        if (!title && $p.find('strong').length) { title = clean($p.find('strong').first().text()); return; }
        if ($p.find('a[href]').length && /savoir plus|inscription|prix|entr[ée]e|r[ée]servation/i.test(txt)) {
          meta = txt;
          $p.find('a[href]').each((___, a) => { const href = $(a).attr('href'); if (href) links.push(href); });
          return;
        }
        descParts.push(txt);
      });
      if (!title) title = clean(block.filter('p').first().text());
      if (!title) return;
      listings.push({ ...dl, title, description: descParts.join(' '), meta, links, baseYear });
    });
  });
  return listings;
}

// Assign calendar years to La Sauge listings in document order, seeded by the
// page's "programme annuel YYYY" base year. Rolls the year forward if the month
// sequence ever wraps backwards (future-proofs a saison spanning Dec→Jan).
function assignLaSaugeYears(listings) {
  let prevMonth = null, prevYear = null;
  return listings.map(l => {
    const sm = Number(l.startMonth);
    let year;
    if (prevMonth === null) year = l.baseYear;
    else year = sm < prevMonth ? prevYear + 1 : prevYear;
    const startDate = `${year}-${l.startMonth}-${l.startDay}`;
    let endDate = null;
    if (l.endDay) {
      const em = Number(l.endMonth);
      const endYear = em < sm ? year + 1 : year;
      endDate = `${endYear}-${l.endMonth}-${l.endDay}`;
    }
    prevMonth = sm; prevYear = year;
    return { ...l, startDate, endDate: endDate === startDate ? null : endDate };
  });
}

async function scrapeLaSauge() {
  let html;
  try {
    html = fetchLaSaugeHtml(SOURCES.laSauge.url, 30000);
  } catch (e) {
    return [{ source: 'laSauge', title: 'Centre-Nature BirdLife de La Sauge', url: SOURCES.laSauge.url, error: e.message }];
  }
  const dated = assignLaSaugeYears(extractLaSaugeListings(html));
  const today = new Date().toISOString().slice(0, 10);
  const venue = 'Centre-Nature BirdLife de La Sauge';
  const events = dated.map(l => {
    const hay = `${l.title} ${l.description} ${l.meta}`;
    const free = /gratuit\w*|entr[ée]e libre/i.test(hay);
    const price = free ? (hay.match(/gratuit\w*|entr[ée]e libre/i) || [''])[0]
      : (/prix\s*:\s*entr[ée]e au centre/i.test(l.meta) ? 'Entrée au centre (voir horaires et tarifs)' : '');
    // Non-http links (mailto:) stay evidence-only; keep http(s) links as officialSources.
    const officialSources = uniqBy(l.links.filter(h => /^https?:/i.test(h)).map(h => canonicalUrl(h, SOURCES.laSauge.url)).filter(Boolean), x => x);
    const familyLike = /enfants?|famille|camp|dimanche nature|mare|jumelles|oiseaux|souris|chauves?-souris|biodiversit|dessiner|nature|migrateur|grande cari[çc]aie/i.test(hay)
      && !/journ[ée]e d.entretien|taille|fauchage/i.test(l.title);
    return normalizeEvent({
      source: 'laSauge', title: l.title,
      startDate: isoDateZurich(l.startDate, l.startTime), endDate: l.endDate,
      locationName: venue,
      locationText: `${venue}, La Sauge, Cudrefin`,
      city: 'Cudrefin',
      url: `${SOURCES.laSauge.url}#${sha(`${l.title}|${l.startDate}`)}`,
      description: l.description || l.title,
      ageText: familyLike ? 'tout public / famille' : '',
      priceText: clean(price),
      tags: inferTags(`${hay} nature lac Grande Cariçaie oiseaux plein air famille Cudrefin`),
      sourceProvenance: `Centre-Nature BirdLife de La Sauge – agenda: ${SOURCES.laSauge.url} (${l.dateText})`,
      officialSources: [SOURCES.laSauge.url, ...officialSources].filter(Boolean),
      evidence: clean(`${l.dateText} | ${l.startDate}${l.endDate ? ' → ' + l.endDate : ''} | ${l.description} | ${l.meta}`).slice(0, 1200)
    });
  });
  return uniqBy(events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today), e => recommendationKey(e));
}

// --- Parc naturel régional Jura vaudois (Vallée de Joux / Jura-Nord vaudois) ---
// Static listing on the Swiss parks platform. Use a curl-backed fetch for the same
// reliability the other CMS sources rely on.
function fetchParcJuraHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Parse a Parc Jura vaudois `.date` cell: "10.07" (single) or "18-19.07" (same-month
// range). Returns day/month strings (no year — resolved by assignParcJuraVaudoisYears).
function parseParcJuraVaudoisDate(text) {
  const t = clean(text);
  const m = t.match(/(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\.(\d{1,2})/);
  if (!m) return null;
  const month = m[3].padStart(2, '0');
  if (Number(month) < 1 || Number(month) > 12) return null;
  return {
    startDay: m[1].padStart(2, '0'), startMonth: month,
    endDay: m[2] ? m[2].padStart(2, '0') : null, endMonth: m[2] ? month : null
  };
}

// Parse a `.time` cell such as "09:15 ><br> 15:00" → { startTime, endTime }.
function parseParcJuraVaudoisTime(text) {
  const times = [...clean(text).matchAll(/(\d{1,2}):(\d{2})/g)].map(m => `${m[1].padStart(2, '0')}:${m[2]}`);
  return { startTime: times[0] || '', endTime: times[1] || '' };
}

// Extract the activity cards from the /fr/activites listing, in document (chronological)
// order. Each card links a stable /fr/loisir/<id> detail page.
function extractParcJuraVaudoisListings(html, baseUrl = SOURCES.parcJuraVaudois.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('#posts-list a.mozaic-link').each((_, a) => {
    const $a = $(a);
    const href = $a.attr('href') || '';
    const idMatch = href.match(/\/loisir\/(\d+)/);
    if (!idMatch) return;
    const $info = $a.find('.mozaic-info').first();
    const parsed = parseParcJuraVaudoisDate($info.find('.date').first().text());
    if (!parsed) return;
    const { startTime, endTime } = parseParcJuraVaudoisTime($info.find('.time').first().text());
    const location = clean($info.find('.location').first().text());
    let title = clean($a.find('h3').first().text()) || clean($a.attr('title') || '');
    // Strip status prefixes ("NOUVEAU - ", "COMPLET - ") from the display title but
    // remember them so a full activity keeps a caveat and NEW ones are still surfaced.
    const complet = /^\s*COMPLET\b/i.test(title);
    title = title.replace(/^\s*(NOUVEAU|COMPLET)\s*-\s*/i, '').trim();
    if (!title) return;
    items.push({
      id: idMatch[1], url: canonicalUrl(href, baseUrl) || `${baseUrl}/fr/loisir/${idMatch[1]}`,
      title, ...parsed, startTime, endTime, location, complet,
      dateText: clean($info.find('.date').first().text())
    });
  });
  return items;
}

// Resolve years for chronological (ascending) listings: first event year from the
// current month, then increment whenever the month wraps backwards (Dec -> Jan).
function assignParcJuraVaudoisYears(listings, now = new Date()) {
  const curY = now.getUTCFullYear();
  const curM = now.getUTCMonth() + 1;
  let prevMonth = null, prevYear = null;
  return listings.map(l => {
    const sm = Number(l.startMonth);
    let year;
    if (prevMonth === null) year = sm >= curM ? curY : curY + 1;
    else year = sm < prevMonth ? prevYear + 1 : prevYear;
    const startDate = `${year}-${l.startMonth}-${l.startDay}`;
    let endDate = null;
    if (l.endDay) endDate = `${year}-${l.endMonth}-${l.endDay}`;
    prevMonth = sm; prevYear = year;
    return { ...l, startDate, endDate: endDate === startDate ? null : endDate };
  });
}

// Enrich a listing from its /fr/loisir/<id> detail page: description, meeting-point
// address (NPA + town), and price/tarif evidence (free vs adult/child CHF tariffs).
function parseParcJuraVaudoisDetail(html, listing) {
  const $ = cheerio.load(html);
  const description = clean($('.activite_description').first().text()) || listing.title;
  // "Lieu de rendez-vous" block: <p>venue<br>NPA town</p>
  let address = '';
  $('.activite_block').each((_, b) => {
    const h2 = clean($(b).find('h2').first().text());
    if (/rendez-vous|lieu/i.test(h2) && !address) address = clean($(b).find('p').first().text());
  });
  const cityMatch = address.match(/(?<!\d)\d{4}\s+([A-Za-zÀ-ÿ'’ -]+?)\s*$/);
  const priceRaw = clean($('.activite_prix').first().text().replace(/^\s*Prix\s*/i, ''));
  const free = /gratuit|entr[ée]e libre|offert/i.test(`${priceRaw} ${description}`);
  const childPrice = priceRaw.match(/enfant[^:]*:\s*(\d+)\s*chf/i);
  const priceText = free ? 'Gratuit' : clean(priceRaw).slice(0, 200);
  // Family-friendliness evidence: an explicit child tariff, or family/kid keywords.
  const hay = `${listing.title} ${description}`;
  const familyLike = !!childPrice || /enfants?|famille|d[èe]s\s*\d+\s*ans|conte|potager|champignon|[âa]ne|chauve|animal|nature en famille/i.test(hay);
  return { description, address, city: cityMatch ? clean(cityMatch[1]) : '', priceText, childPrice: childPrice ? Number(childPrice[1]) : null, familyLike };
}

async function scrapeParcJuraVaudois() {
  let html;
  try {
    html = fetchParcJuraHtml(SOURCES.parcJuraVaudois.url, 30000);
  } catch (e) {
    return [{ source: 'parcJuraVaudois', title: 'Parc Jura vaudois — activités', url: SOURCES.parcJuraVaudois.url, error: e.message }];
  }
  const dated = assignParcJuraVaudoisYears(extractParcJuraVaudoisListings(html));
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = dated.filter(l => ((l.endDate || l.startDate) || '').slice(0, 10) >= today);
  const events = [];
  const batchSize = 6;
  for (let i = 0; i < upcoming.length; i += batchSize) {
    const batch = upcoming.slice(i, i + batchSize);
    const parsed = await Promise.all(batch.map(async (l) => {
      let detail = { description: l.title, address: '', city: '', priceText: '', childPrice: null, familyLike: false };
      try { detail = parseParcJuraVaudoisDetail(await fetchHtml(l.url, 20000), l); } catch { /* listing-level fallback */ }
      const city = detail.city || (l.location || '').replace(/^Saint Cergue$/i, 'Saint-Cergue');
      const locationText = clean([detail.address, l.location].filter(Boolean).join(' · ')) || l.location;
      const caveats = l.complet ? 'COMPLET (activité affichée complète — à vérifier avant déplacement)' : '';
      return normalizeEvent({
        source: 'parcJuraVaudois', title: l.title,
        startDate: isoDateZurich(l.startDate, l.startTime), endDate: l.endDate,
        locationName: (locationText || 'Parc Jura vaudois').split('·')[0].trim() || 'Parc Jura vaudois',
        locationText: locationText || 'Parc naturel régional Jura vaudois',
        city,
        url: l.url,
        description: clean([detail.description, caveats].filter(Boolean).join(' — ')),
        ageText: detail.familyLike ? (detail.childPrice != null ? `famille (tarif enfant ${detail.childPrice} CHF)` : 'tout public / famille') : '',
        priceText: detail.priceText,
        tags: inferTags(`${l.title} ${detail.description} ${l.location} nature plein air découverte Jura vaudois famille terroir`),
        sourceProvenance: `Parc naturel régional Jura vaudois — activités: ${l.url} (${l.dateText}${l.startTime ? ' ' + l.startTime : ''})`,
        officialSources: [l.url],
        evidence: clean([l.dateText, l.startDate, l.endDate, l.startTime && `${l.startTime}${l.endTime ? '–' + l.endTime : ''}`, l.location, detail.address, detail.priceText, l.complet ? 'COMPLET' : ''].filter(Boolean).join(' | ')).slice(0, 1200)
      });
    }));
    events.push(...parsed);
  }
  return uniqBy(events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today), e => recommendationKey(e));
}

// --- Swiss Wine Vaud (ex-Office des Vins Vaudois, OVV) — agenda du vignoble vaudois ---
// Since 2026-09 `ovv.ch/agenda` 301-redirects to `swisswinevaud.ch/event`, an **Odoo 17
// `website_event`** site (the old static Drupal `a.teaser-event` listing is gone, which
// silently dropped this source to 0 events). The Odoo JSON-RPC endpoint needs a session,
// so the public HTML is the authority:
//   - listing `/event?date=upcoming` + `/event/page/<n>?date=upcoming` (12 cards/page):
//     one `a[href^="/event/<slug>-<id>/register"]` per occurrence wrapping an
//     `article[itemtype*="schema.org/Event"]` with `[itemprop=name]` (title),
//     `small[itemprop=description]` (domaine/organizer), badges (type d'événement +
//     région AOC), `[itemprop=addressLocality]` (commune) and a `oct. / 10` date chip
//     WITHOUT year or time;
//   - detail `/event/<slug>-<id>/register`: `meta[itemprop=startDate|endDate]` in UTC
//     (`2026-10-10 07:00:00Z`, authoritative date+time), `div[itemprop=description]`,
//     event `[itemprop=streetAddress]` (street<br>NPA commune<br>Suisse) and the
//     organizer's « Visiter le site Web » link.
// Odoo shows a default **« Gratuit » registration ticket** even on paid events (e.g. a
// CHF 25.– brisolée), so the price comes from the description; only a non-zero CHF ticket
// is trusted. Detail fetch failure falls back to the listing chip with an inferred year.
function fetchOvvHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
}

const OVV_REGIONS = ['Chablais', 'Vully', 'Lavaux', "Côtes de l'Orbe", 'La Côte', 'Bonvillars', 'Vaud'];

// The listing chip has no year: take the current year, or next year when the date is
// more than ~45 days in the past (upcoming-only listing crossing New Year).
function ovvInferYear(month, day, now = new Date()) {
  const y = now.getUTCFullYear();
  const candidate = Date.UTC(y, Number(month) - 1, Number(day));
  return candidate < now.getTime() - 45 * 86400000 ? y + 1 : y;
}

// City from an address ("Chemin de la Cave 1 1427 Bonvillars Suisse" -> "Bonvillars").
function ovvCityFromAddress(address) {
  const t = clean(String(address || '').replace(/<br\s*\/?>/gi, ' ')).replace(/[\s,]*(?:Suisse|Switzerland|Schweiz)\s*$/i, '');
  const m = t.match(/(?<!\d)\d{4}\s+([A-Za-zÀ-ÿ'’()\-. ]+?)\s*$/);
  return m ? clean(m[1]) : '';
}

function ovvEventId(href) {
  const m = String(href || '').match(/\/event\/([a-z0-9-]*?-?(\d+))(?:\/register)?\/?(?:[?#].*)?$/i);
  return m ? { slug: m[1], id: m[2] } : null;
}

function extractOvvListings(html, baseUrl = SOURCES.ovv.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('a[href*="/event/"]').each((_, a) => {
    const $a = $(a);
    const $card = $a.find('article[itemtype*="schema.org/Event"]').first();
    if (!$card.length) return;
    const ref = ovvEventId($a.attr('href'));
    if (!ref) return;
    const title = clean($card.find('[itemprop="name"]').first().text());
    if (!title) return;
    const badges = $card.find('.badge').map((__, b) => clean($(b).text())).get().filter(Boolean);
    const region = badges.find(b => OVV_REGIONS.some(r => r.toLowerCase() === b.toLowerCase())) || '';
    const types = badges.filter(b => b !== region).map(b => clean(b.replace(/^[^\p{L}]+/u, '')));
    const locationRaw = clean($card.find('[itemprop="location"]').first().text()).replace(/^-+\s*|\s*-+$/g, '');
    const city = clean($card.find('[itemprop="addressLocality"]').first().text()) || ovvCityFromAddress(locationRaw.replace(/,/g, ' '));
    const monthRaw = clean($card.find('.o_wevent_event_month').first().text()).toLowerCase().replace(/\.$/, '');
    const day = clean($card.find('.o_wevent_event_day').first().text());
    const month = MONTHS[monthRaw] || MONTHS[monthRaw.normalize('NFD').replace(/[̀-ͯ]/g, '')] || null;
    items.push({
      id: ref.id,
      url: `${baseUrl}/event/${ref.slug}/register`,
      title,
      domain: clean($card.find('[itemprop="description"]').first().text()),
      region, types, city,
      address: locationRaw.replace(/\s*,\s*Suisse$/i, ''),
      chipMonth: month, chipDay: /^\d{1,2}$/.test(day) ? day.padStart(2, '0') : null
    });
  });
  return uniqBy(items, i => i.url);
}

function ovvUtcToZurichIso(value) {
  const v = clean(String(value || ''));
  if (!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(v)) return null;
  return castrumUtcToZurichIso(v.replace(' ', 'T').replace(/Z?$/, 'Z'));
}

function parseOvvDetail(html) {
  const $ = cheerio.load(html);
  const startDate = ovvUtcToZurichIso($('meta[itemprop="startDate"]').attr('content'));
  const endDate = ovvUtcToZurichIso($('meta[itemprop="endDate"]').attr('content'));
  const $desc = $('div[itemprop="description"]').first().clone();
  $desc.find('br').replaceWith(' ');
  $desc.find('p, li, h1, h2, h3, h4, h5, h6').each((_, el) => { $(el).append(' '); });
  const description = clean($desc.text());
  // The event location is the streetAddress inside an `itemprop=location` block; the
  // organizer sidebar repeats contact details but not a street.
  const streetHtml = $('[itemprop="location"] [itemprop="streetAddress"]').first().html() || '';
  const address = clean(streetHtml.replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]+>/g, ' ')).replace(/(?:^|\s*,)\s*(?:Suisse)?\s*$/i, '').replace(/\s+,/g, ',');
  let website = '';
  $('a[href]').each((_, a) => {
    if (website) return;
    const href = $(a).attr('href') || '';
    if (/visiter le site/i.test($(a).text()) && /^https?:/i.test(href)) website = href;
  });
  const ticketTexts = $('#registration_form').find('.oe_currency_value, [itemprop="price"]').map((_, el) => clean($(el).attr('content') || $(el).text())).get();
  const ticketPrice = ticketTexts.map(t => Number(String(t).replace(/[^\d.]/g, ''))).filter(n => Number.isFinite(n) && n > 0).sort((a, b) => a - b)[0] || null;
  return { startDate, endDate, description, address, city: ovvCityFromAddress(address.replace(/,/g, ' ')), website, ticketPrice };
}

// Price evidence from the description first (Odoo's default « Gratuit » ticket is not
// evidence of a free event); a non-zero CHF ticket is used only as a fallback.
function ovvPrice(description, ticketPrice) {
  const d = clean(description || '');
  const chf = d.match(/CHF\s*\d+(?:[.,]\d{1,2})?(?:\s*[.–-]+)?(?:\s*(?:par personne|\/\s*pers\w*|p\.p\.))?/i)
    || d.match(/\d+(?:[.,]\d{1,2})?\s*(?:CHF|francs)(?:\s*(?:par personne|\/\s*pers\w*))?/i);
  if (chf) return clean(chf[0].replace(/[–-]+$/, ''));
  const free = d.match(/entr[ée]e (?:libre|gratuite)|gratuit\w*|libre acc[èe]s/i);
  if (free) return clean(free[0]);
  return ticketPrice ? `CHF ${ticketPrice} (billet)` : '';
}

function ovvEventFromListing(l, detail = null, now = new Date()) {
  const d = detail || {};
  let startDate = d.startDate || null;
  let endDate = d.endDate || null;
  if (!startDate && l.chipMonth && l.chipDay) {
    startDate = `${ovvInferYear(l.chipMonth, l.chipDay, now)}-${l.chipMonth}-${l.chipDay}`;
  }
  if (!startDate) return null;
  // Same-day occurrence: keep only the start (times live in startDate/evidence).
  if (endDate && endDate.slice(0, 10) === startDate.slice(0, 10)) endDate = null;
  const description = d.description || '';
  const priceText = ovvPrice(description, d.ticketPrice);
  const typeText = l.types.join(' ');
  const hay = `${l.title} ${l.domain} ${typeText} ${description}`;
  // The generic « Dégustations & caves ouvertes » category tags every tasting, so only
  // the title/description (or the marchés / balades categories) decide the famille flag.
  const familyLike = (/caves? ouvertes|f[êe]te|festival|balade|march[ée]|portes ouvertes|vendanges|guinguette|brisol[ée]e|torr[ée]e|famille|enfants?|petits et grands/i.test(`${l.title} ${description}`)
    || l.types.some(t => /march[ée]s|balades/i.test(t)))
    && !/^bar à vins|^ap[ée]ro|d[ée]gustation th[ée]matique|accords? mets/i.test(l.title);
  const city = d.city || l.city;
  const address = d.address || l.address;
  const locationText = clean([l.domain, address || city].filter(Boolean).join(' · ')) || 'Vignoble vaudois';
  const endTime = d.endDate ? d.endDate.slice(11, 16) : '';
  const officialSources = uniqBy([l.url, d.website].filter(h => /^https?:/i.test(h || '')), x => x);
  return normalizeEvent({
    source: 'ovv', title: l.title,
    startDate, endDate,
    locationName: l.domain || (city ? `Vignoble vaudois — ${city}` : 'Vignoble vaudois'),
    locationText,
    city,
    url: l.url,
    // The Swiss Wine Vaud category (« Apéros & soirées », « Vins & gastronomie »…) is
    // kept in the description: it is the only wine cue on many terse fiches, which lets
    // the shared adult/alcohol filter see recurring apéros for what they are.
    description: clean(`${description || `${l.title} — ${l.domain || 'vignoble vaudois'}.`}${typeText ? ` Catégorie Swiss Wine Vaud : ${l.types.join(', ')}.` : ''}`),
    ageText: familyLike ? 'tout public / famille (terroir)' : '',
    priceText,
    tags: inferTags(`${hay} vin vignoble terroir cave dégustation ${familyLike ? 'famille plein air' : ''} Vaud`),
    sourceProvenance: `Swiss Wine Vaud (ex-OVV) — agenda: ${l.url}${l.region ? ` (région ${l.region})` : ''}`,
    officialSources,
    evidence: clean([startDate, endDate && `→ ${endDate}`, endTime && `fin ${endTime}`, typeText, l.region, l.domain, address, city, priceText, detail ? '' : 'date du listing (fiche détail indisponible)'].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeOvv() {
  const listUrl = `${SOURCES.ovv.url}?date=upcoming`;
  let first;
  try {
    first = fetchOvvHtml(listUrl, 30000);
  } catch (e) {
    return [{ source: 'ovv', title: 'Swiss Wine Vaud — agenda', url: SOURCES.ovv.url, error: e.message }];
  }
  let listings = extractOvvListings(first);
  // Walk `/event/page/<n>` until a page adds nothing new (Odoo only links a window of
  // pages around the current one, so the pager is not a reliable total).
  for (let p = 2; p <= (SOURCES.ovv.maxPages || 15); p++) {
    let html;
    try { html = fetchOvvHtml(`${SOURCES.ovv.baseUrl}/event/page/${p}?date=upcoming`, 20000); } catch { break; }
    const before = listings.length;
    listings = uniqBy([...listings, ...extractOvvListings(html)], i => i.url);
    if (listings.length === before) break;
  }
  const today = new Date().toISOString().slice(0, 10);
  const events = [];
  const batchSize = 10;
  for (let i = 0; i < listings.length; i += batchSize) {
    const batch = listings.slice(i, i + batchSize);
    const parsed = await Promise.all(batch.map(async (l) => {
      let detail = null;
      try { detail = parseOvvDetail(await fetchHtml(l.url, 15000)); } catch { /* listing-level fallback */ }
      return ovvEventFromListing(l, detail);
    }));
    events.push(...parsed.filter(Boolean));
  }
  return uniqBy(events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today), e => recommendationKey(e));
}

// --- Centre Pro Natura de Champ-Pittet (Cheseaux-Noréaz, Grande Cariçaie) ------
// Drupal listing; use a curl-backed fetch for the same reliability the other CMS
// sources rely on.
function fetchChampPittetHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Convert a DD.MM.YYYY card query-string date to YYYY-MM-DD (numeric, unambiguous).
function champPittetIsoDate(text) {
  const m = clean(text).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (!m) return null;
  const day = m[1].padStart(2, '0'), month = m[2].padStart(2, '0');
  if (Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) return null;
  return `${m[3]}-${month}-${day}`;
}

// Extract the event cards from the /fr/agenda listing. Each `.cards__wrapper a.card`
// links a stable /fr/<slug> detail page and carries its date range in the href
// query-string (startDate/endDate DD.MM.YYYY). Titles use soft hyphens + &nbsp;,
// which are stripped here (the detail JSON-LD name is preferred later anyway).
function extractChampPittetListings(html, baseUrl = SOURCES.champPittet.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('.cards__wrapper a.card').each((_, a) => {
    const $a = $(a);
    const href = $a.attr('href') || '';
    const slugMatch = href.match(/^(\/fr\/[^?#]+)/);
    if (!slugMatch) return;
    const q = href.match(/startDate=([\d.]+)[^]*?endDate=([\d.]+)/);
    const startDate = q ? champPittetIsoDate(q[1]) : null;
    let endDate = q ? champPittetIsoDate(q[2]) : null;
    if (!startDate) return;
    if (endDate === startDate) endDate = null;
    const title = clean($a.find('.card__title').first().text().replace(/\u00AD/g, '').replace(/\u00A0/g, ' '));
    if (!title) return;
    const category = clean($a.find('.card__tags').first().text());
    items.push({
      url: canonicalUrl(slugMatch[1], baseUrl) || `${baseUrl}${slugMatch[1]}`,
      slug: slugMatch[1], startDate, endDate, title, category
    });
  });
  return uniqBy(items, x => x.url);
}

// Enrich a card from its /fr/<slug> detail page: schema.org Event name/description,
// the visible local "Heure HH:MM - HH:MM" (`.hero__cta__time .cta-value`), price
// ("Coûts") and the location name. The JSON-LD start/end datetimes are UTC and are
// intentionally NOT used for the time-of-day — the visible Heure field is local.
function parseChampPittetDetail(html, listing) {
  const $ = cheerio.load(html);
  let name = '', description = '';
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (ld) {
    try {
      const graph = JSON.parse(ld[1])['@graph'] || [];
      const ev = graph.find(g => g['@type'] === 'Event');
      if (ev) { name = clean(ev.name || ''); description = clean(ev.description || ''); }
    } catch { /* fall back to the listing title */ }
  }
  const timeVal = clean($('.hero__cta__time .cta-value').first().text());
  const timeM = timeVal.match(/(\d{1,2}:\d{2})(?:\s*[-–]\s*(\d{1,2}:\d{2}))?/);
  const startTime = timeM ? timeM[1] : '';
  const endTime = timeM ? (timeM[2] || '') : '';
  const priceRaw = clean($('.field--name-field-price .field__item').first().text());
  const locationName = clean($('.field--name-field-location-name .field__item').first().text()) || (listing && listing.locationName) || 'Centre Pro Natura de Champ-Pittet';
  const hay = `${priceRaw} ${description}`;
  const free = /gratuit|entr[ée]e libre|offert/i.test(hay);
  const priceText = free ? (hay.match(/gratuit\w*|entr[ée]e libre|offert/i) || [''])[0] : priceRaw;
  return { name, description, startTime, endTime, priceText: clean(priceText), locationName };
}

async function scrapeChampPittet() {
  const base = SOURCES.champPittet.url;
  let listings = [];
  try {
    const first = fetchChampPittetHtml(base, 25000);
    listings = extractChampPittetListings(first);
    const totalM = clean(cheerio.load(first)('body').text()).match(/de\s+(\d+)\s+sont affich/i);
    const total = totalM ? Number(totalM[1]) : listings.length;
    for (let page = 1; listings.length < total && page < 8; page++) {
      const more = extractChampPittetListings(fetchChampPittetHtml(`${base}?page=${page}`, 25000));
      if (!more.length) break;
      listings = uniqBy([...listings, ...more], x => x.url);
    }
  } catch (e) {
    return [{ source: 'champPittet', title: 'Centre Pro Natura de Champ-Pittet — agenda', url: base, error: e.message }];
  }
  const today = new Date().toISOString().slice(0, 10);
  listings = listings.filter(l => ((l.endDate || l.startDate) || '').slice(0, 10) >= today);
  const venue = 'Centre Pro Natura de Champ-Pittet';
  const events = [];
  const batchSize = 6;
  for (let i = 0; i < listings.length; i += batchSize) {
    const batch = listings.slice(i, i + batchSize);
    const parsed = batch.map((l) => {
      let detail = { name: '', description: '', startTime: '', endTime: '', priceText: '', locationName: venue };
      try { detail = parseChampPittetDetail(fetchChampPittetHtml(l.url, 15000), l); } catch { /* listing-level fallback */ }
      const title = detail.name || l.title;
      // Single-day activities carry a local "Heure HH:MM - HH:MM"; multi-day expos
      // (ongoing) stay date-level.
      const multiDay = !!l.endDate;
      const startDate = multiDay ? l.startDate : isoDateZurich(l.startDate, detail.startTime);
      const endDate = multiDay ? l.endDate : (detail.endTime ? isoDateZurich(l.startDate, detail.endTime) : null);
      const hay = `${title} ${detail.description} ${l.category}`;
      const familyLike = /famille|enfants?|atelier|bricolage|sentier|expo|nature|for[êe]t|jardin|abeille|conte|d[ée]couverte|bibliothèque|bain de for[êe]t|tout public/i.test(hay);
      return normalizeEvent({
        source: 'champPittet', title,
        startDate, endDate,
        locationName: detail.locationName || venue,
        locationText: `${detail.locationName || venue}, Cheseaux-Noréaz`,
        city: 'Cheseaux-Noréaz',
        url: l.url,
        description: detail.description || title,
        ageText: familyLike ? 'tout public / famille' : '',
        priceText: detail.priceText,
        tags: inferTags(`${hay} ${l.category} nature Grande Cariçaie lac roselière plein air famille Champ-Pittet Cheseaux-Noréaz`),
        sourceProvenance: `Centre Pro Natura de Champ-Pittet — agenda: ${l.url}${l.category ? ` (${l.category})` : ''}`,
        officialSources: [l.url],
        evidence: clean([l.category, l.startDate, l.endDate && `→ ${l.endDate}`, detail.startTime && `${detail.startTime}${detail.endTime ? `-${detail.endTime}` : ''}`, detail.priceText, detail.description].filter(Boolean).join(' | ')).slice(0, 1200)
      });
    });
    events.push(...parsed);
  }
  return uniqBy(events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today), e => recommendationKey(e));
}

// --- Buskers Festival de Neuchâtel (arts de la rue) ---------------------------
// WordPress/Elementor site; the home page mixes leftover text from several past
// editions, so use the /programme/horaires/ page which carries the current dated
// edition. Node fetch works, but use a curl-backed fetch for the same reliability
// the other CMS/WordPress sources rely on.
function fetchBuskersHtml(url, maxTime = 25) {
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Parse the Buskers horaires page text into festival-level editions. Returns the
// main street festival (a dated day-day month YEAR range in Neuchâtel's pedestrian
// zone, starting "dès HHhMM") plus the family day at La Ramée in Marin. The main
// range requires an explicit 4-digit year, which isolates the current edition from
// the daily-schedule lines ("du 11 au 13 août: de 17h00 à 23h00") that have none.
function parseBuskersEditions(text, fallbackYear = new Date().getFullYear()) {
  const t = clean(text).replace(/&nbsp;/gi, ' ');
  const out = [];
  const dayName = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche';

  const rangeRe = new RegExp(`du\\s+(?:${dayName})?\\s*(\\d{1,2})\\s+au\\s+(?:${dayName})?\\s*(\\d{1,2})\\s+(${MONTH_RE})\\.?\\s+(\\d{4})`, 'i');
  const r = t.match(rangeRe);
  if (r) {
    const month = MONTHS[r[3].toLowerCase().replace(/\.$/, '')];
    const year = r[4];
    // Start time: the first "dès HHhMM" that follows the dated range.
    const after = t.slice(r.index + r[0].length, r.index + r[0].length + 160);
    const tm = after.match(/d[èe]s\s+(\d{1,2})\s*h\s*(\d{2})?/i);
    out.push({
      kind: 'street',
      startDate: `${year}-${month}-${String(r[1]).padStart(2, '0')}`,
      endDate: `${year}-${month}-${String(r[2]).padStart(2, '0')}`,
      startTime: tm ? `${tm[1]}h${tm[2] || '00'}` : '',
      dateText: clean(r[0]),
      year
    });
  }

  // La Ramée family day: "Dimanche 16 août à la Ramée à Marin de 11h00 à 18h00".
  const rameeRe = new RegExp(`(?:${dayName})?\\s*(\\d{1,2})\\s+(${MONTH_RE})\\.?\\s+[àa]\\s+la\\s+ram[ée]e[^.]*?\\bde\\s+(\\d{1,2})\\s*h\\s*(\\d{2})?\\s+[àa]\\s+(\\d{1,2})\\s*h\\s*(\\d{2})?`, 'i');
  const rm = t.match(rameeRe);
  if (rm) {
    const month = MONTHS[rm[2].toLowerCase().replace(/\.$/, '')];
    // The La Ramée line carries no year; inherit from the main range when present.
    const year = (out[0] && out[0].year) || String(fallbackYear);
    out.push({
      kind: 'ramee',
      startDate: `${year}-${month}-${String(rm[1]).padStart(2, '0')}`,
      endDate: null,
      startTime: `${rm[3]}h${rm[4] || '00'}`,
      endTime: `${rm[5]}h${rm[6] || '00'}`,
      dateText: clean(rm[0]),
      year
    });
  }
  return out;
}

async function scrapeBuskers() {
  const html = fetchBuskersHtml(SOURCES.buskers.url);
  const text = htmlToText(html);
  const editions = parseBuskersEditions(text);
  const today = new Date().toISOString().slice(0, 10);
  const officialSources = [SOURCES.buskers.url, SOURCES.buskers.baseUrl + '/'];
  const events = editions.map(ed => {
    if (ed.kind === 'ramee') {
      return normalizeEvent({
        source: 'buskers',
        title: 'Buskers Festival – La Ramée (journée famille au bord du lac)',
        startDate: isoDateZurich(ed.startDate, ed.startTime), endDate: ed.endDate,
        locationName: 'La Ramée',
        locationText: 'La Ramée, Chem. de la Ramée 4, 2074 Marin-Epagnier',
        city: 'Marin-Epagnier',
        url: `${SOURCES.buskers.url}#${sha(`ramee|${ed.startDate}`)}`,
        description: `Journée familiale de clôture du Buskers Festival à La Ramée (rive du lac, Marin-Epagnier), concerts et spectacles de rue de ${ed.startTime} à ${ed.endTime}. Ambiance plein-air/famille, accès participatif (chapeau).`,
        ageText: 'tout public / famille',
        priceText: 'Gratuit / chapeau (soutien)',
        tags: inferTags('festival arts de la rue concert spectacle plein air lac famille gratuit chapeau La Ramée Marin'),
        sourceProvenance: `Buskers Festival Neuchâtel – horaires: ${SOURCES.buskers.url} (${ed.dateText})`,
        officialSources,
        evidence: clean(`${ed.dateText} | ${ed.startDate} ${ed.startTime}-${ed.endTime} | La Ramée, Marin-Epagnier`).slice(0, 1200)
      });
    }
    return normalizeEvent({
      source: 'buskers',
      title: `Buskers Festival Neuchâtel ${ed.year} (arts de la rue)`,
      startDate: isoDateZurich(ed.startDate, ed.startTime), endDate: ed.endDate,
      locationName: 'Vieille ville de Neuchâtel (zone piétonne)',
      locationText: 'Vieille ville / zone piétonne, Neuchâtel',
      city: 'Neuchâtel',
      url: `${SOURCES.buskers.url}#${sha(`street|${ed.startDate}`)}`,
      description: `Le plus ancien festival de musique et d'arts de la rue de Suisse (depuis 1990) : une vingtaine de compagnies déambulent dans la zone piétonne de Neuchâtel${ed.startTime ? `, dès ${ed.startTime}` : ''}. Spectacles de rue en accès libre (modèle chapeau/soutien, programme papier CHF 10), ambiance familiale et plein-air.`,
      ageText: 'tout public / famille',
      priceText: 'Spectacles de rue gratuits (chapeau) – programme CHF 10',
      tags: inferTags('festival musique arts de la rue cirque concert spectacle déambulation plein air famille gratuit chapeau Neuchâtel'),
      sourceProvenance: `Buskers Festival Neuchâtel – horaires: ${SOURCES.buskers.url} (${ed.dateText})`,
      officialSources,
      evidence: clean(`${ed.dateText} | ${ed.startDate} → ${ed.endDate} | Neuchâtel zone piétonne | dès ${ed.startTime || '17h00'}`).slice(0, 1200)
    });
  });
  return uniqBy(events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today), e => recommendationKey(e));
}

// Parse the Neuchâtel Street Food Festival Squarespace home into the current
// edition. The hero H2 carries the DATED range ("DU 27 AU 30 AOÛT 2026", or a
// cross-month "du 30 août au 2 septembre 2027" where only the second month is
// spelled out). An explicit 4-digit year is REQUIRED, which isolates the live
// edition from any undated marketing copy. A "Lieu … <NPA> Neuchâtel … Horaires"
// block gives the venue/city. Returns null when no dated edition is present.
function parseNeuchatelStreetFoodInfo(html) {
  const text = htmlToText(html);
  const dayName = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche';
  const re = new RegExp(`du\\s+(?:${dayName})?\\s*(\\d{1,2})\\s*(${MONTH_RE})?\\.?\\s+au\\s+(?:${dayName})?\\s*(\\d{1,2})\\s+(${MONTH_RE})\\.?\\s+(\\d{4})`, 'i');
  const m = text.match(re);
  if (!m) return null;
  const year = m[5];
  const startMonth = MONTHS[(m[2] || m[4]).toLowerCase().replace(/\.$/, '')];
  const endMonth = MONTHS[m[4].toLowerCase().replace(/\.$/, '')];
  if (!startMonth || !endMonth) return null;
  const startDate = `${year}-${startMonth}-${String(m[1]).padStart(2, '0')}`;
  const endDate = `${year}-${endMonth}-${String(m[3]).padStart(2, '0')}`;
  let city = 'Neuchâtel';
  let locationText = 'Place du Port, 2000 Neuchâtel';
  // Anchor on the "Lieu<venue>, <NPA> <city>" summary. The negative lookahead skips
  // the "Lieu & accès" nav item, and the guard rejects any nav/menu text that slips in.
  // City is a single capitalised token so it stops at the next capital when blocks
  // are glued without a space by htmlToText ("2000 NeuchâtelHoraires" → "Neuchâtel").
  const loc = text.match(/Lieu(?!\s*&)\s*([^,\d]{3,45}?),?\s*(\d{4})\s+([A-ZÀ-Ÿ][a-zà-ÿ'’-]{2,})/);
  if (loc) {
    const venue = clean(loc[1]);
    if (venue && !/exposant|acc[èe]s|menu|festival|galerie|inscription/i.test(venue)) {
      city = clean(loc[3]);
      locationText = `${venue}, ${loc[2]} ${city}`;
    }
  }
  const free = /entr[ée]e[^?]{0,30}gratuite\s*\?\s*oui/i.test(text) || /entr[ée]e\s+libre/i.test(text);
  return { startDate, endDate, year, dateText: clean(m[0]), locationText, city, free };
}

async function scrapeNeuchatelStreetFood() {
  let html;
  try {
    html = fetchBuskersHtml(SOURCES.neuchatelStreetFood.url);
  } catch (e) {
    return [{ source: 'neuchatelStreetFood', title: 'Neuchâtel Street Food Festival', url: SOURCES.neuchatelStreetFood.url, error: e.message }];
  }
  const info = parseNeuchatelStreetFoodInfo(html);
  if (!info) return [];
  const today = new Date().toISOString().slice(0, 10);
  const venue = info.locationText.split(',')[0];
  const event = normalizeEvent({
    source: 'neuchatelStreetFood',
    title: `Neuchâtel Street Food Festival ${info.year}`,
    startDate: info.startDate,
    endDate: info.endDate,
    locationName: venue,
    locationText: info.locationText,
    city: info.city,
    url: `${SOURCES.neuchatelStreetFood.url}#${sha(`nsf|${info.startDate}`)}`,
    description: `Festival de street food au bord du lac de Neuchâtel (${venue}): des dizaines de food trucks et stands (cuisines du monde, sucré/salé), bars, musique et animations dans une ambiance conviviale et familiale en plein air.${info.free ? ' Entrée libre.' : ''}`,
    ageText: 'tout public / famille',
    priceText: info.free ? 'Entrée libre' : '',
    tags: inferTags('festival street food food trucks plein air lac famille convivial gratuit Neuchâtel cuisine'),
    sourceProvenance: `Neuchâtel Street Food Festival – ${SOURCES.neuchatelStreetFood.url} (${info.dateText})`,
    officialSources: [SOURCES.neuchatelStreetFood.url],
    evidence: clean(`${info.dateText} | ${info.startDate} → ${info.endDate} | ${info.locationText}${info.free ? ' | entrée libre' : ''}`).slice(0, 1200)
  });
  return [event].filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
}

function fetchCastrumData(url, maxTime = 30) {
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 24 * 1024 * 1024 });
}

// Convert a Payload/CMS UTC ISO instant ("2026-08-08T19:00:00.000Z") to a DST-aware
// Europe/Zurich ISO string. Le Castrum stores session start/end in UTC while the site
// displays local wall-clock time (Fri 18:30Z → "vendredi 20h30" in August), so we must
// shift, never take the Z time verbatim.
function castrumUtcToZurichIso(iso) {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return iwebTimestampToZurichIso(ms);
}

// Le Castrum's /programme is a SvelteKit route whose `__data.json` uses devalue's
// flattened pool: every value (including strings/numbers) is stored once in a flat array
// and referenced by its integer index; negative indices are devalue specials (undefined
// etc.). `deref` follows one index into the pool; the extractor only walks the few fields
// it needs (title, slug, category name, booking, sessions{location,startDate,endDate}),
// deliberately never descending into the cyclic `edition`/`theme` graph.
function derefCastrum(pool, idx) {
  if (typeof idx !== 'number' || idx < 0) return null;
  return pool[idx];
}

function extractCastrumListings(json, now = new Date()) {
  const nodes = json && Array.isArray(json.nodes) ? json.nodes : [];
  const node = nodes.find(n => n && n.type === 'data' && Array.isArray(n.data)
    && n.data[0] && typeof n.data[0] === 'object' && 'events' in n.data[0]);
  if (!node) return [];
  const pool = node.data;
  const D = i => derefCastrum(pool, i);
  const eventsArr = D(pool[0].events);
  if (!Array.isArray(eventsArr)) return [];
  const todayIso = now.toISOString().slice(0, 10);
  const rows = [];
  for (const ei of eventsArr) {
    const ev = D(ei);
    if (!ev || typeof ev !== 'object') continue;
    const title = clean(D(ev.title) || '');
    const slug = clean(D(ev.slug) || '');
    if (!title || !slug) continue;
    const shortDescription = clean(D(ev.shortDescription) || '');
    const info = D(ev.info) || {};
    const catObj = D(info.category);
    const category = catObj && typeof catObj === 'object' ? clean(D(catObj.name) || '') : '';
    const booking = D(info.booking) === true;
    const bookingLink = clean(D(info.bookingLink) || '');
    const sessionsArr = D(info.sessions);
    if (!Array.isArray(sessionsArr)) continue;
    for (const si of sessionsArr) {
      const s = D(si);
      if (!s || typeof s !== 'object') continue;
      const startIso = castrumUtcToZurichIso(D(s.startDate));
      if (!startIso) continue;
      const endIso = castrumUtcToZurichIso(D(s.endDate));
      const locObj = D(s.location);
      const locationName = locObj && typeof locObj === 'object' ? clean(D(locObj.name) || '') : '';
      const startDay = startIso.slice(0, 10);
      if (startDay < todayIso) continue;
      const endDay = (endIso || '').slice(0, 10);
      rows.push({
        title, slug, shortDescription, category, booking, bookingLink,
        locationName,
        startDate: startIso,
        // Keep endDate only for genuine multi-day items; same-day end times collapse to null.
        endDate: endDay && endDay !== startDay ? endIso : null
      });
    }
  }
  return rows;
}

function castrumEventFromRow(row) {
  const cat = row.category ? `${row.category}` : '';
  const catLc = cat.toLowerCase();
  const childCentricCat = /atelier|conte|jeune|famille|installation|exposition/.test(catLc);
  const priceText = row.booking ? 'Sur réservation (billetterie Castrum)' : 'Accès libre — festival majoritairement gratuit';
  const locationText = [row.locationName, 'Yverdon-les-Bains'].filter(Boolean).join(', ');
  const url = `${SOURCES.castrum.eventBase}${row.slug}#${row.startDate.slice(0, 10)}`;
  const officialSources = [SOURCES.castrum.eventBase + row.slug, SOURCES.castrum.baseUrl + '/grille-horaire'];
  if (row.bookingLink) officialSources.push(row.bookingLink);
  return normalizeEvent({
    source: 'castrum',
    title: cat ? `${row.title} (${cat}, Le Castrum)` : `${row.title} (Le Castrum)`,
    startDate: row.startDate,
    endDate: row.endDate,
    locationName: row.locationName || 'Le Castrum',
    locationText,
    city: 'Yverdon-les-Bains',
    url,
    description: clean([
      row.shortDescription,
      `Programmé au festival Le Castrum d'Yverdon-les-Bains (cœur historique / esplanade du Château)${row.locationName ? `, ${row.locationName}` : ''}.`,
      'Festival pluridisciplinaire estival, majoritairement gratuit, plein-air en centre-ville.'
    ].filter(Boolean).join(' ')),
    ageText: childCentricCat ? 'famille / tout public' : 'tout public',
    priceText,
    tags: inferTags(`festival ${cat} ${row.title} ${row.locationName} plein air Yverdon centre-ville gratuit famille spectacle`),
    sourceProvenance: `Le Castrum – programme: ${SOURCES.castrum.eventBase}${row.slug} (${cat || 'événement'})`,
    officialSources,
    evidence: clean(`${row.title} | ${cat} | ${row.startDate}${row.endDate ? ` → ${row.endDate}` : ''} | ${locationText} | ${priceText}`).slice(0, 1200)
  });
}

async function scrapeCastrum() {
  const json = JSON.parse(fetchCastrumData(SOURCES.castrum.url));
  const rows = extractCastrumListings(json);
  const today = new Date().toISOString().slice(0, 10);
  const events = rows.map(castrumEventFromRow)
    .filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(events, e => recommendationKey(e));
}

function fetchMaisonAilleursData(url, maxTime = 25) {
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 24 * 1024 * 1024 });
}

// Maison d'Ailleurs stores each activity's date in its slug, which is the only
// deterministic machine-readable date on the record (ACF date fields are not exposed
// via REST). Two shapes exist, both trailing the slug: single day `<title>-JJ-MM-AAAA`
// and same-month range `<title>-J1-J2-MM-AAAA` (e.g. `50-ans-musee-2-3-05-2026`). The
// range shape is tested first, but only accepted when its month segment is a valid month
// (<=12) so a title ending in a number can't be mis-read as a 4th date token.
function parseMaisonAilleursSlugDate(slug) {
  const s = String(slug || '');
  const range = s.match(/-(\d{1,2})-(\d{1,2})-(\d{1,2})-(20\d{2})$/);
  if (range) {
    const d1 = +range[1], d2 = +range[2], mm = +range[3], yyyy = +range[4];
    if (mm >= 1 && mm <= 12 && d1 >= 1 && d1 <= 31 && d2 >= 1 && d2 <= 31) {
      const month = String(mm).padStart(2, '0');
      const start = `${yyyy}-${month}-${String(d1).padStart(2, '0')}`;
      const end = `${yyyy}-${month}-${String(d2).padStart(2, '0')}`;
      return { startDate: start, endDate: end !== start ? end : null };
    }
  }
  const single = s.match(/-(\d{1,2})-(\d{1,2})-(20\d{2})$/);
  if (single) {
    const dd = +single[1], mm = +single[2], yyyy = +single[3];
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return { startDate: `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`, endDate: null };
    }
  }
  return null;
}

// Reduce a REST content.rendered blob to the human lead, dropping the Gravity/booking
// form boilerplate that trails many activity pages ("Sur inscription", "« * » indique
// les champs nécessaires", the country <select>, etc.). The structured date/horaire/
// public/prix lines all sit in this lead.
function maisonAilleursLead(contentHtml) {
  let text = htmlToText(contentHtml || '');
  for (const cut of ['Sur inscription', '« * » indique', 'indique les champs', 'Inscription inscription', 'Nom de l’activité', "Nom de l'activité"]) {
    const i = text.indexOf(cut);
    if (i > 0) text = text.slice(0, i);
  }
  return clean(text);
}

function maisonAilleursTime(lead) {
  // "14h-16h" / "Départ à 19h30, 20h30 ou 21h30" / "dès 14h00" → first HHh(MM) token.
  return parseTime(lead) ? parseTime(lead).slice(0, 5) : '';
}

function maisonAilleursPrice(lead) {
  const chf = lead.match(/CHF\s*\d+[.\-\d]*\s*(?:\.-)?\s*(?:par\s+(?:enfant|personne|famille|adulte)|\/[^.]*)?/i);
  if (chf) return clean(chf[0]);
  if (/acc[èe]s\s+libre/i.test(lead)) return 'Accès libre (visiteurs du musée)';
  if (/gratuit|entr[ée]e\s+libre/i.test(lead)) return 'Gratuit';
  return '';
}

function maisonAilleursAgeText(lead) {
  const m = lead.match(/(?:enfants?\s+)?d[èe]s\s+\d{1,2}\s*ans(?:\s*(?:&|et)\s*familles?)?/i)
    || lead.match(/\d{1,2}\s*(?:-|à)\s*\d{1,2}\s*ans/i)
    || lead.match(/tout\s+public/i);
  return m ? clean(m[0]) : '';
}

function maisonAilleursEventFromRecord(rec) {
  const title = clean(htmlToText(rec.title && rec.title.rendered || ''));
  const slug = clean(rec.slug || '');
  const link = clean(rec.link || `${SOURCES.maisonAilleurs.baseUrl}/activites/${slug}/`);
  if (!title || !slug) return null;
  const slugDate = parseMaisonAilleursSlugDate(slug);
  const lead = maisonAilleursLead(rec.content && rec.content.rendered || '');
  // Slug is authoritative for the day; fall back to a French date in the lead only when
  // the slug carries none (e.g. evergreen slugs like `crea-lab-ete-2026`).
  let startDay = slugDate && slugDate.startDate;
  let endDay = slugDate && slugDate.endDate;
  if (!startDay) {
    const contentDate = parseFrenchDate(lead);
    if (!contentDate) return null; // no concrete date → skip (evergreen/recurring pass)
    startDay = contentDate;
    endDay = null;
  }
  const time = maisonAilleursTime(lead);
  const ageText = maisonAilleursAgeText(lead);
  const priceText = maisonAilleursPrice(lead);
  const isKids = /atelier\s+kids/i.test(lead) || /enfants?\s+d[èe]s/i.test(lead);
  const startDate = isoDateZurich(startDay, time);
  const endDate = endDay && endDay !== startDay ? endDay : null;
  const description = clean(`${lead.slice(0, 480)}${isKids ? '' : ''}`) ||
    'Activité à la Maison d’Ailleurs (musée de la science-fiction, Yverdon-les-Bains).';
  return normalizeEvent({
    source: 'maisonAilleurs',
    title: `${title} (Maison d’Ailleurs)`,
    startDate,
    endDate,
    locationName: 'Maison d’Ailleurs',
    locationText: 'Maison d’Ailleurs, Place Pestalozzi 14, Yverdon-les-Bains',
    city: 'Yverdon-les-Bains',
    url: link,
    description,
    ageText: ageText || (isKids ? 'enfants / famille' : ''),
    priceText,
    tags: inferTags(`${isKids ? 'atelier enfants famille ' : ''}science-fiction musée exposition découverte culture atelier ${title} ${lead}`),
    sourceProvenance: `Maison d’Ailleurs — activités: ${link}`,
    officialSources: [link, `${SOURCES.maisonAilleurs.baseUrl}/activites/`],
    evidence: clean(`${title} | slug:${slug} | ${startDay}${endDay ? ` → ${endDay}` : ''}${time ? ` ${time}` : ''} | ${ageText || (isKids ? 'ATELIER KIDS' : 'tout public')} | ${priceText || 'prix n/c'}`).slice(0, 1200)
  });
}

async function scrapeMaisonAilleurs() {
  let records = [];
  try {
    records = JSON.parse(fetchMaisonAilleursData(SOURCES.maisonAilleurs.url));
  } catch (e) {
    return [{ source: 'maisonAilleurs', title: 'Maison d’Ailleurs — activités', url: SOURCES.maisonAilleurs.baseUrl, error: e.message }];
  }
  if (!Array.isArray(records)) return [];
  const today = new Date().toISOString().slice(0, 10);
  const events = records
    .map(maisonAilleursEventFromRecord)
    .filter(e => e && e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(events, e => recommendationKey(e));
}

// --- Laténium — Parc et musée d'archéologie (Hauterive/Neuchâtel) --------------
// WordPress + Polylang. The `event` custom post type is public via the WP REST API
// (`/wp-json/wp/v2/event`). Each record carries a top-level `start_date` (YYYY-MM-DD,
// authoritative for the day) and `content.rendered` whose lead sentence holds the FR
// date + horaire (« Dimanche 13 décembre de 14h à 16h30 », « à 11h45 ») and price cue.
// `lang=fr` drops the it/en/de Polylang duplicates so one request returns the whole
// upcoming French agenda; no detail fetch is needed.
function fetchLateniumData(url, maxTime = 25) {
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 24 * 1024 * 1024 });
}

// Reduce content.rendered to the human lead and strip the leading « Home » Laténium »
// breadcrumb + the repeated title, so what remains begins with the date/horaire sentence.
function lateniumLead(contentHtml, title = '') {
  let text = htmlToText(contentHtml || '');
  text = text.replace(/^\s*Home\s*[»>]\s*Laténium\s*/i, '');
  const t = clean(title);
  if (t && text.slice(0, t.length + 4).includes(t)) {
    text = text.slice(text.indexOf(t) + t.length);
  }
  return clean(text);
}

// The date sentence sits right after the title; the descriptive prose (which is full of
// sub-activity times on multi-activity week-ends) follows without a period. Bound the
// time lookup to the first ~80 chars so we read the event's own start time and correctly
// return no time for range days like « Samedi 12 et dimanche 13 septembre » (a date-level
// week-end whose first "de HHh" belongs to a sub-activity deep in the programme).
function lateniumTime(lead) {
  const head = clean(lead).slice(0, 80);
  const t = parseTime(head);
  return t ? t.slice(0, 5) : '';
}

function lateniumPrice(lead) {
  const l = clean(lead);
  const chf = l.match(/CHF\s*\d+[.\-\d]*/i) || l.match(/\d+[.\-]\s*CHF/i);
  if (chf) return clean(chf[0]);
  const freeVisit = /(?:visite|activit[ée]s?|entr[ée]e\s+et\s+(?:la\s+)?visite)[^.]{0,40}gratuit|gratuit[^.]{0,40}(?:visite|activit)/i.test(l);
  const paidMuseum = /entr[ée]e\s+(?:au\s+mus[ée]e\s+)?(?:est\s+)?payante|mus[ée]e\s+est\s+payante/i.test(l);
  if (/entr[ée]e\s+libre|entr[ée]e\s+et\s+(?:la\s+)?visite\s+sont\s+gratuites|entr[ée]e\s+gratuite/i.test(l) && !paidMuseum) return 'Gratuit';
  if (freeVisit && paidMuseum) return 'Activité gratuite (entrée du musée payante)';
  if (/gratuit/i.test(l) && paidMuseum) return 'Activité gratuite (entrée du musée payante)';
  if (/gratuit/i.test(l)) return 'Gratuit';
  return '';
}

function lateniumAgeText(lead) {
  const l = clean(lead);
  const m = l.match(/d[èe]s\s+\d{1,2}\s*ans/i)
    || l.match(/\d{1,2}\s*(?:-|à)\s*\d{1,2}\s*ans/i)
    || l.match(/jusqu['’]à\s+\d{1,2}\s*ans/i)
    || l.match(/tout\s+public/i);
  return m ? clean(m[0]) : '';
}

function lateniumEventFromRecord(rec) {
  const title = clean(htmlToText(rec.title && rec.title.rendered || ''));
  const startDay = clean(rec.start_date || '').slice(0, 10);
  const link = clean(rec.link || '');
  if (!title || !/^20\d{2}-\d{2}-\d{2}$/.test(startDay)) return null;
  const lead = lateniumLead(rec.content && rec.content.rendered || '', title);
  const excerpt = clean(htmlToText(rec.excerpt && rec.excerpt.rendered || ''));
  const time = lateniumTime(lead);
  const priceText = lateniumPrice(lead);
  const ageText = lateniumAgeText(lead);
  const isFamily = /dimanche\s+malin|enfants?|famille|petit-?e?s?\s+et\s+grand|concours\s+de\s+cabanes|atelier/i.test(lead) || /dimanche\s+malin/i.test(title);
  const startDate = isoDateZurich(startDay, time);
  const description = clean(lead.slice(0, 480)) || excerpt ||
    'Activité au Laténium (Parc et musée d’archéologie, Hauterive/Neuchâtel).';
  return normalizeEvent({
    source: 'latenium',
    title: `${title} (Laténium)`,
    startDate,
    endDate: null,
    locationName: 'Laténium',
    locationText: 'Laténium — Parc et musée d’archéologie, Espace Paul Vouga, Hauterive (NE)',
    city: 'Hauterive',
    url: link || SOURCES.latenium.baseUrl,
    description,
    ageText: ageText || (isFamily ? 'famille / enfants' : ''),
    priceText,
    tags: inferTags(`${isFamily ? 'famille enfants atelier ' : ''}musée archéologie découverte culture patrimoine lac plein-air parc ${title} ${lead}`),
    sourceProvenance: `Laténium — agenda: ${link}`,
    officialSources: [link, `${SOURCES.latenium.baseUrl}/agenda/`].filter(Boolean),
    evidence: clean(`${title} | start:${startDay}${time ? ` ${time}` : ''} | ${ageText || (isFamily ? 'famille' : 'tout public')} | ${priceText || 'prix n/c'}`).slice(0, 1200)
  });
}

async function scrapeLatenium() {
  let records = [];
  try {
    records = JSON.parse(fetchLateniumData(SOURCES.latenium.url));
  } catch (e) {
    return [{ source: 'latenium', title: 'Laténium — agenda', url: SOURCES.latenium.baseUrl, error: e.message }];
  }
  if (!Array.isArray(records)) return [];
  const today = new Date().toISOString().slice(0, 10);
  const events = records
    .map(lateniumEventFromRecord)
    .filter(e => e && e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(events, e => recommendationKey(e));
}

// --- Jura & Trois-Lacs (J3L) — agenda régional géo-restreint -------------------
// MyCity Tourism agenda: the page embeds a GeoJSON FeatureCollection in a
// `<script id="list-data" type="application/json">` blob (~1600 events). Each
// feature carries a Point geometry ([lon, lat]) plus title/subtitle/text/href,
// categorytype/objectCategory, city/region/subregion and dateFrom/dateTo. There is
// no time or price at listing level, so extraction is intentionally date-level
// (like `avenches`). The canton is too broad, so events are geo-scoped to a radius
// around Yverdon (straight-line haversine on the feature coordinates).
const J3L_YVERDON = { lat: 46.7785, lon: 6.6410 };

function fetchJ3lHtml(url, timeoutMs = 30000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 24 * 1024 * 1024 });
}

function haversineKm(lat1, lon1, lat2, lon2) {
  if (![lat1, lon1, lat2, lon2].every(v => Number.isFinite(v))) return null;
  const R = 6371, toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Pull the embedded `#list-data` GeoJSON FeatureCollection out of the agenda page.
function extractJ3lFeatures(html) {
  const m = /id="list-data"[^>]*>/.exec(html || '');
  if (!m) return [];
  const start = m.index + m[0].length;
  const end = html.indexOf('</script>', start);
  if (end < 0) return [];
  let data;
  try { data = JSON.parse(html.slice(start, end).trim()); } catch { return []; }
  return Array.isArray(data && data.features) ? data.features : [];
}

// Keep features within the geo scope of Yverdon (straight-line) that have a valid
// upcoming date, carrying the computed distance for evidence/annotation.
// Two rings: everything within `radiusKm` (30 km, all cities), plus the Neuchâtel
// lakeshore band out to `lakeshoreRadiusKm` (40 km) but only for cities matching the
// `lakeshoreCities` allowlist — so Neuchâtel-ville & littoral come in without pulling
// the mountains (La Chaux-de-Fonds / Le Locle / Val-de-Ruz) that share that band.
function j3lScopedRows(features, radiusKm = SOURCES.j3l.radiusKm, todayIso = new Date().toISOString().slice(0, 10), lakeshoreRadiusKm = SOURCES.j3l.lakeshoreRadiusKm, lakeshoreCities = SOURCES.j3l.lakeshoreCities) {
  const rows = [];
  const lakeMax = lakeshoreRadiusKm || radiusKm;
  for (const f of features || []) {
    const p = f && f.properties;
    const g = f && f.geometry;
    if (!p || !g || g.type !== 'Point' || !Array.isArray(g.coordinates)) continue;
    const [lon, lat] = g.coordinates;
    const km = haversineKm(J3L_YVERDON.lat, J3L_YVERDON.lon, lat, lon);
    if (km == null) continue;
    const inNear = km <= radiusKm;
    const inLakeshore = km <= lakeMax && lakeshoreCities && lakeshoreCities.test(clean(decodeHtmlEntities(p.city || p.label || p.subregion || '')));
    if (!inNear && !inLakeshore) continue;
    const startDate = j3lIsoDate(p.dateFrom);
    if (!startDate) continue;
    const endIso = j3lIsoDate(p.dateTo);
    const endDate = endIso && endIso !== startDate ? endIso : null;
    if ((endDate || startDate) < todayIso) continue;
    rows.push({ p, startDate, endDate, straightKm: Math.round(km * 10) / 10 });
  }
  return rows;
}

function j3lIsoDate(v) {
  const m = clean(v || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function j3lEventFromRow(row) {
  const p = row.p;
  const title = clean(decodeHtmlEntities(p.title || ''));
  const category = clean(decodeHtmlEntities(p.objectCategory || p.subtitle || ''));
  const city = clean(decodeHtmlEntities(p.city || p.label || p.subregion || ''));
  const desc = clean(decodeHtmlEntities(p.text || ''));
  const href = p.href || (p.id ? `/fr/P${p.id}` : '');
  const url = canonicalUrl(href, SOURCES.j3l.baseUrl);
  const subregion = clean(decodeHtmlEntities(p.subregion || ''));
  const locationText = [city, subregion && subregion !== city ? subregion : ''].filter(Boolean).join(', ') || city;
  const hay = `${title} ${desc} ${category}`.toLowerCase();
  const ageText = /famille|enfant|jeune public|tout public|kids|petits/.test(hay) ? 'famille / tout public (à confirmer)' : '';
  const priceText = /gratuit|entrée libre|entree libre|accès libre|acces libre|offert|chapeau/.test(hay) ? 'Gratuit / accès libre (à confirmer)' : '';
  return normalizeEvent({
    source: 'j3l',
    title,
    startDate: row.startDate,
    endDate: row.endDate,
    locationName: city,
    locationText,
    city,
    url,
    description: [desc, category ? `Catégorie: ${category}.` : ''].filter(Boolean).join(' '),
    ageText,
    priceText,
    tags: inferTags(`${title} ${desc} ${category} ${city} plein air festival terroir`),
    sourceProvenance: `Jura & Trois-Lacs (J3L) — agenda régional (${category || 'manifestation'}, ~${row.straightKm} km d'Yverdon): ${url}`,
    officialSources: [url].filter(Boolean),
    evidence: clean([
      title,
      `${row.startDate}${row.endDate ? ` → ${row.endDate}` : ''}`,
      city && `lieu ${city}`,
      category,
      `≈${row.straightKm} km d'Yverdon`,
      desc
    ].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeJ3l() {
  let html;
  try {
    html = fetchJ3lHtml(SOURCES.j3l.url);
  } catch (e) {
    return [{ source: 'j3l', title: 'J3L agenda', url: SOURCES.j3l.url, error: e.message }];
  }
  const features = extractJ3lFeatures(html);
  const rows = j3lScopedRows(features);
  const today = new Date().toISOString().slice(0, 10);
  const events = rows.map(j3lEventFromRow)
    .filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(events, e => recommendationKey(e));
}

// --- Château de Grandson — agenda du château médiéval -----------------------
function fetchGrandsonChateauHtml(url, timeoutMs = 25000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Parse the château's French date label into one or more {startDate,endDate} ISO
// occurrences. Handles:
//   "Dimanche 6 septembre 2026"          -> single day
//   "Samedi 8 et dimanche 9 août 2026"   -> contiguous days  -> one multi-day range
//   "12, 16, 19 et 23 août 2026"         -> discrete list    -> N single-day events
//   "Du 8 au 15 août 2026" / cross-month -> explicit range
// The card label carries no time; the time comes from the separate horaire field.
function parseGrandsonChateauDates(text, fallbackYear = new Date().getFullYear()) {
  const raw = clean(text).toLowerCase().replace(/1er/g, '1');
  const yearM = raw.match(/\b(20\d{2})\b/);
  const year = yearM ? yearM[1] : String(fallbackYear);
  const t = yearM ? raw.replace(yearM[0], ' ') : raw;
  const months = [...t.matchAll(new RegExp(`(${MONTH_RE})`, 'gi'))]
    .map(m => ({ i: m.index, month: MONTHS[m[1].toLowerCase().replace(/\.$/, '')] }))
    .filter(m => m.month);
  if (!months.length) return [];
  const monthFor = (pos) => (months.find(m => m.i >= pos) || months[months.length - 1]).month;
  const iso = (day, month) => `${year}-${month}-${String(day).padStart(2, '0')}`;
  // Explicit range: "X [mois] au Y", "du X au Y", "X–Y" (no comma list).
  const rangeM = t.match(new RegExp(`(\\d{1,2})\\s*(?:${MONTH_RE})?\\.?\\s*(?:au|–|—|-)\\s*(\\d{1,2})`, 'i'));
  if (rangeM && !/,/.test(t)) {
    const start = iso(rangeM[1], monthFor(rangeM.index));
    const d2Pos = t.indexOf(rangeM[2], rangeM.index + rangeM[0].length - rangeM[2].length);
    const end = iso(rangeM[2], monthFor(d2Pos < 0 ? rangeM.index : d2Pos));
    return [{ startDate: start, endDate: end === start ? null : end }];
  }
  // Discrete day numbers (the year has been stripped, no times in this field).
  const seen = new Set();
  const items = [];
  for (const m of t.matchAll(/\d{1,2}/g)) {
    const n = Number(m[0]);
    if (n < 1 || n > 31) continue;
    const month = monthFor(m.index);
    const key = `${month}-${m[0]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ day: n, month, startDate: iso(m[0], month) });
  }
  if (!items.length) return [];
  items.sort((a, b) => a.startDate.localeCompare(b.startDate));
  const sameMonth = items.every(x => x.month === items[0].month);
  const contiguous = sameMonth && items.length > 1 && items[items.length - 1].day - items[0].day === items.length - 1;
  if (contiguous) return [{ startDate: items[0].startDate, endDate: items[items.length - 1].startDate }];
  return items.map(x => ({ startDate: x.startDate, endDate: null }));
}

// "13h30 - 17h00" / "14h00" / "17h00 – 22h00" -> { startTime, endTime } as HH:MM.
function parseGrandsonChateauTime(text) {
  const times = [...clean(text).matchAll(/(\d{1,2})\s*h\s*(\d{2})?/gi)]
    .map(m => `${m[1].padStart(2, '0')}:${(m[2] || '00').padStart(2, '0')}`);
  return { startTime: times[0] || '', endTime: times[1] || '' };
}

// Extract event cards from the /agenda/ listing. Each `grid-cols-[1fr_2fr_1fr]` card
// carries a title anchor to `/agenda/<slug>/`, a French date label, a horaire and a
// mix of category/public/price tags.
function extractGrandsonChateauListings(html, baseUrl = SOURCES.grandsonChateau.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('div[class*="grid-cols-[1fr_2fr_1fr]"]').each((_, el) => {
    const $c = $(el);
    const $title = $c.find('a[class*="text-xl"]').first();
    const title = clean($title.text());
    const href = $title.attr('href') || $c.find('a[href*="/agenda/"]').first().attr('href') || '';
    if (!title || !/\/agenda\/[a-z0-9]/i.test(href)) return;
    const info = $c.find('div[class*="row-span-2"]').first();
    const dateText = clean(info.find('div[class*="font-medium"]').first().text());
    const timeM = clean(info.text()).match(/\d{1,2}\s*h\s*\d{0,2}(?:\s*[-–—]\s*\d{1,2}\s*h\s*\d{0,2})?/i);
    const timeText = timeM ? timeM[0] : '';
    const tags = info.find('div[class*="bg-neutral-100"]').map((__, t) => clean($(t).text())).get().filter(Boolean);
    items.push({ url: canonicalUrl(href, baseUrl) || href, title, dateText, timeText, tags });
  });
  return uniqBy(items, x => x.url);
}

// Enrich a card from its /agenda/<slug>/ detail page: Yoast JSON-LD WebPage
// description, the "Informations pratiques" Tarifs value, and the first external
// billetterie/organisateur link (non-social).
function parseGrandsonChateauDetail(html) {
  let description = '';
  const ld = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  if (ld) {
    try {
      const graph = JSON.parse(ld[1])['@graph'] || [];
      const wp = graph.find(g => g['@type'] === 'WebPage');
      if (wp && wp.description) description = clean(wp.description);
    } catch { /* fall back to the listing title */ }
  }
  const tarifM = html.match(/Tarifs\s*<\/[^>]+>\s*<[^>]*>\s*([^<]+?)\s*</i);
  const tarifs = tarifM ? clean(decodeHtmlEntities(tarifM[1])) : '';
  const social = /facebook|instagram|tiktok|youtube|linkedin|twitter|x\.com|gmpg\.org|antistatique|whatsapp|maps\.google/i;
  const mainM = html.match(/<main[\s\S]*?<\/main>/i);
  const main = mainM ? mainM[0] : html;
  let externalLink = '';
  for (const m of main.matchAll(/href="(https?:\/\/[^"]+)"/g)) {
    const u = m[1];
    if (!/chateau-grandson\.ch/.test(u) && !social.test(u)) { externalLink = u; break; }
  }
  return { description, tarifs, externalLink };
}

// Build one normalized event per date occurrence (multi-date labels expand to N).
function grandsonChateauEventsFromListing(l, detail = {}) {
  const occurrences = parseGrandsonChateauDates(l.dateText);
  if (!occurrences.length) return [];
  const { startTime, endTime } = parseGrandsonChateauTime(l.timeText);
  const tags = l.tags || [];
  const isAge = (t) => /d[èe]s\s*\d+\s*ans|tout public|alles publikum/i.test(t);
  const freeTag = tags.some(t => /^gratuit$/i.test(t));
  const ageTag = tags.find(isAge) || '';
  const categoryTags = tags.filter(t => !/^gratuit$/i.test(t) && !isAge(t));
  const free = freeTag || /gratuit|entr[ée]e libre/i.test(detail.tarifs || '');
  const priceText = free ? 'Gratuit' : clean(detail.tarifs || '');
  const officialSources = uniqBy([l.url, detail.externalLink].filter(Boolean), x => x);
  const venue = 'Château de Grandson';
  return occurrences.map((occ) => {
    const multiDay = !!occ.endDate;
    const startDate = multiDay ? occ.startDate : isoDateZurich(occ.startDate, startTime);
    const endDate = multiDay ? occ.endDate : (endTime ? isoDateZurich(occ.startDate, endTime) : null);
    const hay = `${l.title} ${detail.description || ''} ${categoryTags.join(' ')}`;
    const familyLike = !!ageTag || /famille|enfants?|atelier|initiation|conte|spectacle|m[ée]di[ée]val|chevalier|visite|d[ée]couverte|jeu/i.test(hay);
    return normalizeEvent({
      source: 'grandsonChateau', title: l.title, startDate, endDate,
      locationName: venue,
      locationText: `${venue}, Place du Château 1, 1422 Grandson`,
      city: 'Grandson',
      url: l.url,
      description: detail.description || l.title,
      ageText: ageTag || (familyLike ? 'tout public / famille' : ''),
      priceText,
      tags: inferTags(`${hay} château médiéval patrimoine famille Grandson ${categoryTags.join(' ')}`),
      sourceProvenance: `Château de Grandson — agenda: ${l.url}${categoryTags.length ? ` (${categoryTags.join(', ')})` : ''}`,
      officialSources,
      evidence: clean([l.dateText, l.timeText, categoryTags.join(', '), ageTag, priceText, detail.description].filter(Boolean).join(' | ')).slice(0, 1200)
    });
  });
}

async function scrapeGrandsonChateau() {
  const base = SOURCES.grandsonChateau.url;
  let listings = [];
  try {
    listings = extractGrandsonChateauListings(fetchGrandsonChateauHtml(base, 25000));
    // Defensive pagination (the site currently lists all upcoming events on page 1).
    for (let page = 2; page <= 4; page++) {
      let more = [];
      try { more = extractGrandsonChateauListings(fetchGrandsonChateauHtml(`${SOURCES.grandsonChateau.baseUrl}/agenda/page/${page}/`, 20000)); } catch { break; }
      const before = listings.length;
      listings = uniqBy([...listings, ...more], x => x.url);
      if (listings.length === before) break;
    }
  } catch (e) {
    return [{ source: 'grandsonChateau', title: 'Château de Grandson — agenda', url: base, error: e.message }];
  }
  const events = [];
  const batchSize = 6;
  for (let i = 0; i < listings.length; i += batchSize) {
    const batch = listings.slice(i, i + batchSize);
    const parsed = batch.map((l) => {
      let detail = { description: '', tarifs: '', externalLink: '' };
      try { detail = parseGrandsonChateauDetail(fetchGrandsonChateauHtml(l.url, 15000)); } catch { /* listing-level fallback */ }
      return grandsonChateauEventsFromListing(l, detail);
    });
    for (const arr of parsed) events.push(...arr);
  }
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(upcoming, e => recommendationKey(e));
}

function fetchMuseeYverdonHtml(url, timeoutMs = 20000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Parse a Musée d'Yverdon agenda card-date label into a date-level occurrence + the
// wall-clock start/end times (applied DST-aware by the caller). Handles:
//   "Dimanche 4 octobre, 10h00-18h00"  -> single day, times 10:00/18:00
//   "Samedi 3 janvier"                 -> single day, no time (year inferred forward)
//   "Du 4 au 12 octobre 2026"          -> multi-day range
//   "Du 30 août au 2 septembre 2026"   -> cross-month range
// Single-day labels carry no year on this site, so the next upcoming year is inferred.
function parseMuseeYverdonDate(text, now = new Date()) {
  const raw = clean(text);
  const times = [...raw.matchAll(/(\d{1,2})\s*h\s*(\d{2})?/gi)].map(m => `${m[1].padStart(2, '0')}:${(m[2] || '00').padStart(2, '0')}`);
  const startTime = times[0] || '';
  const endTime = times[1] || '';
  const t = raw.toLowerCase().replace(/1er/g, '1').replace(/\d{1,2}\s*h\s*\d{0,2}/g, ' ');
  const wd = '(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)';
  const yearM = t.match(/\b(20\d{2})\b/);
  const explicitYear = yearM ? yearM[1] : null;
  const today = now.toISOString().slice(0, 10);
  const yearFor = (month, day) => {
    if (explicitYear) return explicitYear;
    const y = now.getUTCFullYear();
    const cand = `${y}-${month}-${String(day).padStart(2, '0')}`;
    return cand < today ? String(y + 1) : String(y);
  };
  const monthNum = (name) => MONTHS[clean(name).toLowerCase().replace(/\.$/, '')];
  const range = t.match(new RegExp(`du\\s+${wd}?\\s*(\\d{1,2})\\s*(?:(${MONTH_RE})\\.?)?\\s+au\\s+${wd}?\\s*(\\d{1,2})\\s+(${MONTH_RE})`, 'i'));
  if (range) {
    const endMonth = monthNum(range[4]);
    const startMonth = monthNum(range[2] || range[4]);
    if (startMonth && endMonth) {
      const year = yearFor(startMonth, range[1]);
      const startDate = `${year}-${startMonth}-${range[1].padStart(2, '0')}`;
      const endYear = endMonth < startMonth ? String(Number(year) + 1) : year;
      const endDate = `${endYear}-${endMonth}-${range[3].padStart(2, '0')}`;
      return { occurrences: [{ startDate, endDate: endDate === startDate ? null : endDate }], startTime, endTime };
    }
  }
  const single = t.match(new RegExp(`${wd}?\\s*(\\d{1,2})\\s+(${MONTH_RE})`, 'i'));
  if (single) {
    const month = monthNum(single[2]);
    if (month) {
      const year = yearFor(month, single[1]);
      return { occurrences: [{ startDate: `${year}-${month}-${single[1].padStart(2, '0')}`, endDate: null }], startTime, endTime };
    }
  }
  return { occurrences: [], startTime, endTime };
}

// Extract event cards from the /agenda/ listing. Each `.event-card` carries a
// `a.card-link` to `/event/<slug>/`, a `.card-title`, a `.card-date` FR label and a
// `.card-excerpt`.
function extractMuseeYverdonListings(html, baseUrl = SOURCES.museeYverdon.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('.event-card').each((_, el) => {
    const $c = $(el);
    const $link = $c.find('a.card-link').first();
    const href = $link.attr('href') || $c.find('a[href*="/event/"]').first().attr('href') || '';
    const title = clean($c.find('.card-title').first().text());
    const dateText = clean($c.find('.card-date').first().text());
    const excerpt = clean($c.find('.card-excerpt').first().text());
    if (!title || !/\/event\//i.test(href)) return;
    items.push({ url: canonicalUrl(href, baseUrl) || href, title, dateText, excerpt });
  });
  return uniqBy(items, x => x.url);
}

// Enrich a card from its /event/<slug>/ detail page: the `.event-infos` practical
// block carries `Lieu:` and `Prix:` `.event-meta` rows; `.entry-content-main` holds
// the description (share widget text trimmed off).
function parseMuseeYverdonDetail(html) {
  const $ = cheerio.load(html);
  let lieu = '';
  let prix = '';
  $('.event-infos .event-meta').each((_, el) => {
    const txt = clean($(el).text());
    if (/^Lieu\s*:/i.test(txt)) lieu = clean(txt.replace(/^Lieu\s*:/i, ''));
    else if (/^Prix\s*:/i.test(txt)) prix = clean(txt.replace(/^Prix\s*:/i, ''));
  });
  let description = clean($('.entry-content-main').first().text()).replace(/\s*Partage\s*:.*$/i, '').trim();
  return { lieu, prix, description };
}

function museeYverdonEventsFromListing(l, detail = {}, now = new Date()) {
  const { occurrences, startTime, endTime } = parseMuseeYverdonDate(l.dateText, now);
  if (!occurrences.length) return [];
  const lieu = clean(detail.lieu || '');
  const venue = lieu || 'Château d’Yverdon-les-Bains';
  const priceRaw = clean(detail.prix || '');
  const free = /entr[ée]e libre|gratuit/i.test(priceRaw);
  const priceText = free ? (priceRaw || 'Entrée libre') : priceRaw;
  const desc = clean(detail.description || l.excerpt || l.title);
  return occurrences.map((occ) => {
    const multiDay = !!occ.endDate;
    const startDate = multiDay ? occ.startDate : isoDateZurich(occ.startDate, startTime);
    const endDate = multiDay ? occ.endDate : (endTime ? isoDateZurich(occ.startDate, endTime) : null);
    const hay = `${l.title} ${desc}`;
    const age = parseAge('', hay);
    return normalizeEvent({
      source: 'museeYverdon', title: l.title, startDate, endDate,
      locationName: venue,
      locationText: `${venue}, Place Pestalozzi 11, 1400 Yverdon-les-Bains`,
      city: 'Yverdon-les-Bains',
      url: l.url,
      description: desc,
      ageText: age.ageText,
      priceText,
      tags: inferTags(`${hay} musée château patrimoine histoire archéologie exposition atelier famille Yverdon`),
      sourceProvenance: `Musée d’Yverdon et région — agenda: ${l.url}`,
      officialSources: uniqBy([l.url, SOURCES.museeYverdon.url].filter(Boolean), x => x),
      evidence: clean([l.dateText, lieu, priceText, desc].filter(Boolean).join(' | ')).slice(0, 1200)
    });
  });
}

async function scrapeMuseeYverdon() {
  const base = SOURCES.museeYverdon.url;
  let listings = [];
  try {
    listings = extractMuseeYverdonListings(fetchMuseeYverdonHtml(base, 20000));
  } catch (e) {
    return [{ source: 'museeYverdon', title: 'Musée d’Yverdon et région — agenda', url: base, error: e.message }];
  }
  const events = [];
  const batchSize = 6;
  for (let i = 0; i < listings.length; i += batchSize) {
    const batch = listings.slice(i, i + batchSize);
    const parsed = batch.map((l) => {
      let detail = { lieu: '', prix: '', description: '' };
      try { detail = parseMuseeYverdonDetail(fetchMuseeYverdonHtml(l.url, 15000)); } catch { /* listing-level fallback */ }
      return museeYverdonEventsFromListing(l, detail);
    });
    for (const arr of parsed) events.push(...arr);
  }
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(upcoming, e => recommendationKey(e));
}

// --- Bibliothèque publique et scolaire d'Yverdon-les-Bains (TYPO3 news) --------
function fetchBibliothequeYverdonHtml(url, timeoutMs = 20000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Parse the card `a[title]` label into date-level occurrence + the event title.
//   "15.08.2026 | Travelling : ..."           -> single day
//   "Du 13.06 au 20.08.2026 | Exposition ..." -> range (start year inferred from end)
//   "Le Coffre à histoires"                   -> no date (evergreen) -> null
// Range start years are inferred from the end year: a start month later than the end
// month means the range crosses the new year, so start year = end year - 1.
function parseBibliothequeYverdonTitleDate(titleAttr) {
  const raw = clean(titleAttr);
  const range = raw.match(/^Du\s+(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\s+au\s+(\d{1,2})\.(\d{1,2})\.(\d{4})\s*\|\s*(.+)$/i);
  if (range) {
    const [, sd, sm, syRaw, ed, em, ey, title] = range;
    let startYear = syRaw || ey;
    if (!syRaw && Number(sm) > Number(em)) startYear = String(Number(ey) - 1);
    const startDate = `${startYear}-${sm.padStart(2, '0')}-${sd.padStart(2, '0')}`;
    const endDate = `${ey}-${em.padStart(2, '0')}-${ed.padStart(2, '0')}`;
    return { startDate, endDate: endDate === startDate ? null : endDate, title: clean(title) };
  }
  const single = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s*\|\s*(.+)$/);
  if (single) {
    const [, d, m, y, title] = single;
    return { startDate: `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`, endDate: null, title: clean(title) };
  }
  return null;
}

// Extract event cards from /activites. Each `div.list-article` carries an `a[title]`
// to `/activites/detail/<slug>`, a `.news-list-category` rubric and a `[itemprop=description]`
// teaser. Evergreen items whose title attr carries no concrete date are dropped.
function extractBibliothequeYverdonListings(html, baseUrl = SOURCES.bibliothequeYverdon.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('div.list-article').each((_, el) => {
    const $c = $(el);
    const $a = $c.find('a[href*="/activites/detail/"]').first();
    const href = $a.attr('href') || '';
    const titleAttr = clean($a.attr('title') || $a.text());
    const parsed = parseBibliothequeYverdonTitleDate(titleAttr);
    if (!href || !parsed) return; // evergreen / undated -> skip
    const category = clean($c.find('.news-list-category').first().text());
    const teaser = clean($c.find('[itemprop=description]').first().text());
    items.push({
      url: canonicalUrl(href, baseUrl) || href,
      title: parsed.title,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      category,
      teaser
    });
  });
  return uniqBy(items, x => x.url);
}

// Enrich a card from its detail page. `[itemprop=articleBody]` holds the description;
// the practical line (time / price / place) is free text at the end, e.g.
// "Dimanche 15 août / 19h00 / Gratuit" + "Aura lieu à La Dérivée (Quai de Nogent)".
function parseBibliothequeYverdonDetail(html) {
  const $ = cheerio.load(html);
  const description = clean($('[itemprop=articleBody]').first().text());
  const timeM = description.match(/(\d{1,2})\s*h\s*(\d{2})/i);
  const timeText = timeM ? `${timeM[1].padStart(2, '0')}h${timeM[2]}` : '';
  let priceText = '';
  if (/gratuit|entr[ée]e libre|accès libre/i.test(description)) priceText = 'Gratuit';
  else {
    const chf = description.match(/(?:CHF|Fr\.?)\s*\d+(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?\s*(?:CHF|francs?)/i);
    if (chf) priceText = clean(chf[0]);
  }
  let placeText = '';
  const placeM = description.match(/(?:Aura lieu (?:à|au|à la)|Rendez-vous (?:à|au|à la)|Lieu\s*:)\s*([^.,\n]+)/i);
  if (placeM) placeText = clean(placeM[1]);
  return { description, timeText, priceText, placeText };
}

function bibliothequeYverdonEventFromListing(l, detail = {}) {
  const placeHay = `${l.title} ${l.teaser} ${detail.placeText || ''}`;
  const atChampPittet = /champ-?pittet/i.test(placeHay);
  const atDerivee = /d[ée]riv[ée]e/i.test(placeHay);
  const venue = clean(detail.placeText)
    || (atChampPittet ? 'Centre Pro Natura de Champ-Pittet' : 'Bibliothèque publique et scolaire d’Yverdon-les-Bains');
  const city = atChampPittet ? 'Cheseaux-Noréaz' : 'Yverdon-les-Bains';
  const locationText = atChampPittet
    ? `${venue}, Cheseaux-Noréaz`
    : (atDerivee ? `${venue}, Quai de Nogent, Yverdon-les-Bains` : `${venue}, Yverdon-les-Bains`);
  const multiDay = !!l.endDate;
  const startDate = multiDay ? l.startDate : isoDateZurich(l.startDate, detail.timeText || '');
  const endDate = multiDay ? l.endDate : null;
  const desc = clean(detail.description || l.teaser || l.title);
  const jeunePublic = /jeunes?|enfant/i.test(l.category || '');
  const hay = `${l.title} ${desc} ${l.category}`;
  const age = parseAge('', jeunePublic ? `${hay} jeune public enfants` : hay);
  const tagHint = jeunePublic ? `${hay} bibliothèque médiathèque lecture conte jeune public enfants famille culture` : `${hay} bibliothèque médiathèque culture famille`;
  return normalizeEvent({
    source: 'bibliothequeYverdon',
    title: l.title,
    startDate,
    endDate,
    locationName: venue,
    locationText,
    city,
    url: l.url,
    description: desc,
    ageText: age.ageText,
    priceText: detail.priceText || '',
    tags: inferTags(tagHint),
    sourceProvenance: `Bibliothèque publique et scolaire d’Yverdon-les-Bains — activités: ${l.url}`,
    officialSources: uniqBy([l.url, SOURCES.bibliothequeYverdon.url].filter(Boolean), x => x),
    evidence: clean([l.category, detail.placeText, detail.timeText, detail.priceText, desc].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeBibliothequeYverdon() {
  const base = SOURCES.bibliothequeYverdon.url;
  let listings = [];
  try {
    listings = extractBibliothequeYverdonListings(fetchBibliothequeYverdonHtml(base, 20000));
  } catch (e) {
    return [{ source: 'bibliothequeYverdon', title: 'Bibliothèque d’Yverdon — activités', url: base, error: e.message }];
  }
  const events = [];
  const batchSize = 6;
  for (let i = 0; i < listings.length; i += batchSize) {
    const batch = listings.slice(i, i + batchSize);
    const parsed = batch.map((l) => {
      let detail = { description: '', timeText: '', priceText: '', placeText: '' };
      try { detail = parseBibliothequeYverdonDetail(fetchBibliothequeYverdonHtml(l.url, 15000)); } catch { /* listing-level fallback */ }
      return bibliothequeYverdonEventFromListing(l, detail);
    });
    events.push(...parsed);
  }
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(upcoming, e => recommendationKey(e));
}

// ---------------------------------------------------------------------------
// CACY — Centre d'art contemporain d'Yverdon-les-Bains (TYPO3 tx_news agenda)
// ---------------------------------------------------------------------------
function fetchCacyHtml(url, timeoutMs = 20000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Build the stable canonical detail URL for a tx_news item (drop the volatile cHash
// and the action/controller params so the same event keeps one identity run to run).
function cacyDetailUrl(newsId, baseUrl = SOURCES.cacy.baseUrl) {
  return `${baseUrl}/agenda/detail?tx_news_pi1%5Bnews%5D=${newsId}`;
}

// Infer the calendar year for a bare "DD <mois>" French date (CACY prints no year).
// Pick the year that puts the event closest to today without landing more than ~45
// days in the past, so a "5 février" seen in August rolls to next year while a very
// recent past date is left in the current year.
function cacyInferYear(month, day, today = new Date()) {
  const y = today.getUTCFullYear();
  const todayStr = today.toISOString().slice(0, 10);
  const cand = `${y}-${month}-${day}`;
  const diffDays = (Date.parse(cand) - Date.parse(todayStr)) / 86400000;
  if (Number.isFinite(diffDays) && diffDays < -45) return y + 1;
  return y;
}

// Parse the CACY teaser date line, e.g.
//   "Jeudi 17 septembre à 18h | DÉPART DU CACY"      -> single day + time
//   "Du 12 au 20 septembre 2026"                     -> range (date-level)
//   "Vernissage le 5 février dès 18h30"              -> single day + time (year rolled)
// Returns { startDate, endDate } (ISO, DST-aware time on single days) or null.
function parseCacyDateLine(line, today = new Date()) {
  const datePart = clean(line).split('|')[0];
  const t = datePart.toLowerCase();
  const timeM = t.match(/(\d{1,2})\s*h(?:\s*(\d{2}))?/);
  const timeText = timeM ? `${timeM[1]}h${timeM[2] || '00'}` : '';
  const range = t.match(new RegExp(`du\\s+(\\d{1,2})\\s*(${MONTH_RE})?\\.?\\s+au\\s+(\\d{1,2})\\s+(${MONTH_RE})\\.?(?:\\s+(\\d{4}))?`, 'i'));
  if (range) {
    const endMonth = MONTHS[range[4].toLowerCase()];
    const startMonth = MONTHS[(range[2] || range[4]).toLowerCase()];
    const endYear = range[5] || String(cacyInferYear(endMonth, range[3].padStart(2, '0'), today));
    let startYear = endYear;
    if (Number(startMonth) > Number(endMonth)) startYear = String(Number(endYear) - 1); // crosses new year
    const startDate = `${startYear}-${startMonth}-${range[1].padStart(2, '0')}`;
    const endDate = `${endYear}-${endMonth}-${range[3].padStart(2, '0')}`;
    return { startDate, endDate: endDate === startDate ? null : endDate };
  }
  const single = t.match(new RegExp(`(\\d{1,2})\\s+(${MONTH_RE})\\.?(?:\\s+(\\d{4}))?`, 'i'));
  if (!single) return null;
  const month = MONTHS[single[2].toLowerCase()];
  const day = single[1].padStart(2, '0');
  const year = single[3] || String(cacyInferYear(month, day, today));
  return { startDate: isoDateZurich(`${year}-${month}-${day}`, timeText), endDate: null };
}

function extractCacyListings(html, baseUrl = SOURCES.cacy.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('.news.list-article, div.list-article').each((_, el) => {
    const $c = $(el);
    const $a = $c.find('a[href*="/agenda/detail"]').first();
    const href = $a.attr('href') || '';
    const idM = href.match(/tx_news_pi1%5Bnews%5D=(\d+)|tx_news_pi1\[news\]=(\d+)/i);
    const newsId = idM ? (idM[1] || idM[2]) : '';
    const title = clean($a.attr('title') || $a.find('[itemprop=description]').prev().text());
    const dateLine = clean($c.find('[itemprop=description]').first().text());
    if (!newsId || !title || !dateLine) return;
    items.push({ url: cacyDetailUrl(newsId, baseUrl), newsId, title, dateLine });
  });
  return uniqBy(items, x => x.newsId);
}

// Enrich a card from its detail page: the fuller description (`[itemprop=articleBody]`),
// the authoritative teaser date line, the price ("Entrée libre" / CHF) and an optional
// off-site venue hint ("hors les murs …" / a named place in the body).
function parseCacyDetail(html) {
  const $ = cheerio.load(html);
  const description = clean($('.news-single [itemprop=articleBody]').first().text() || $('[itemprop=articleBody]').first().text());
  const dateLine = clean($('.news-single [itemprop=description]').first().text() || $('[itemprop=description]').first().text());
  const hay = `${description} ${dateLine}`;
  let priceText = '';
  if (/gratuit|entr[ée]e libre|acc[èe]s libre/i.test(hay)) priceText = 'Entrée libre';
  else {
    const chf = hay.match(/(?:CHF|Fr\.?)\s*\d+(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?\s*(?:CHF|francs?)/i);
    if (chf) priceText = clean(chf[0]);
  }
  let venueText = '';
  const horsM = hay.match(/hors[- ]les[- ]murs\s*[:\-–]?\s*([^.,\n|]+)/i);
  if (horsM) venueText = clean(horsM[1]);
  return { description, dateLine, priceText, venueText };
}

function cacyEventFromListing(l, detail = {}, today = new Date()) {
  const parsed = parseCacyDateLine(detail.dateLine || l.dateLine, today) || {};
  const startDate = parsed.startDate || null;
  const endDate = parsed.endDate || null;
  const venueBase = 'CACY — Centre d’art contemporain Yverdon';
  const venue = detail.venueText ? `${venueBase} (hors les murs : ${detail.venueText})` : venueBase;
  const desc = clean(detail.description || l.dateLine || l.title);
  const hay = `${l.title} ${desc} ${l.dateLine}`;
  const age = parseAge('', /famille|enfant|tout public|jeune public/i.test(hay) ? `${hay} tout public famille` : hay);
  const tagHint = `${hay} centre d'art contemporain exposition vernissage visite art culture yverdon plein air entrée libre famille`;
  return normalizeEvent({
    source: 'cacy',
    title: l.title,
    startDate,
    endDate,
    locationName: venueBase,
    locationText: `${venue}, Place Pestalozzi, Yverdon-les-Bains`,
    city: 'Yverdon-les-Bains',
    url: l.url,
    description: desc,
    ageText: age.ageText,
    priceText: detail.priceText || '',
    tags: inferTags(tagHint),
    sourceProvenance: `CACY — Centre d’art contemporain d’Yverdon-les-Bains — agenda: ${l.url}`,
    officialSources: uniqBy([l.url, SOURCES.cacy.url].filter(Boolean), x => x),
    evidence: clean([l.dateLine, detail.venueText, detail.priceText, desc].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeCacy() {
  const base = SOURCES.cacy.url;
  let listings = [];
  try {
    listings = extractCacyListings(fetchCacyHtml(base, 20000));
  } catch (e) {
    return [{ source: 'cacy', title: 'CACY — agenda', url: base, error: e.message }];
  }
  const events = [];
  const batchSize = 6;
  for (let i = 0; i < listings.length; i += batchSize) {
    const batch = listings.slice(i, i + batchSize);
    const parsed = batch.map((l) => {
      let detail = { description: '', dateLine: '', priceText: '', venueText: '' };
      try { detail = parseCacyDetail(fetchCacyHtml(l.url, 15000)); } catch { /* listing-level fallback */ }
      return cacyEventFromListing(l, detail);
    });
    events.push(...parsed);
  }
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(upcoming, e => recommendationKey(e));
}

// ---------------------------------------------------------------------------
// La Marive — salle de spectacles / congrès d'Yverdon-les-Bains (TYPO3 tx_news)
// ---------------------------------------------------------------------------
function fetchLaMariveHtml(url, timeoutMs = 20000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// Stable, cHash-free detail URL for a tx_news item (constant identity run to run).
function laMariveDetailUrl(newsId, baseUrl = SOURCES.laMarive.baseUrl) {
  return `${baseUrl}/manifestations/manifestations-details?tx_news_pi1%5Bnews%5D=${newsId}`;
}

// Parse a "DD.MM.YYYY" (detail) or "DD-MM-YYYY" (listing) date to an ISO YYYY-MM-DD.
function laMariveDateToIso(text) {
  const m = clean(text).match(/(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})/);
  if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

function extractLaMariveListings(html, baseUrl = SOURCES.laMarive.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('.gym-list-item').each((_, el) => {
    const $c = $(el);
    const $a = $c.find('a[href*="manifestations-details"]').first();
    const href = $a.attr('href') || '';
    const idM = href.match(/tx_news_pi1(?:%5B|\[)news(?:%5D|\])=(\d+)/i);
    const newsId = idM ? idM[1] : '';
    const title = clean($c.find('h2 a').first().text() || $a.text());
    // The date cell wraps the raw text in HTML comments (the pretty French form)
    // plus the machine "DD-MM-YYYY"; strip comments before reading it.
    const dateCell = $c.find('.gym-list-date').first();
    dateCell.find('*').remove();
    const dateText = clean(dateCell.text());
    const category = clean($c.find('.gym-list-cat').first().text());
    if (!newsId || !title) return;
    items.push({ url: laMariveDetailUrl(newsId, baseUrl), newsId, title, dateText, category });
  });
  return uniqBy(items, x => x.newsId);
}

// Enrich a card from its detail page: authoritative date range + Horaire (from the
// `.gym-single-additional-info` block), a free-text description (`.gym-single-date`,
// with the leading raw date stripped), plus age / price evidence read from that text.
function parseLaMariveDetail(html) {
  const $ = cheerio.load(html);
  const info = clean($('.gym-single-additional-info').first().text());
  const dateRange = info.match(/Date\s*:\s*(\d{1,2}[.\-/]\d{1,2}[.\-/]\d{4})(?:\s*au\s*(\d{1,2}[.\-/]\d{1,2}[.\-/]\d{4}))?/i);
  const startDate = dateRange ? laMariveDateToIso(dateRange[1]) : null;
  const endRaw = dateRange && dateRange[2] ? laMariveDateToIso(dateRange[2]) : null;
  const endDate = endRaw && endRaw !== startDate ? endRaw : null;
  const timeM = info.match(/Horaire\s*:\s*(\d{1,2})\s*[:h]\s*(\d{2})/i);
  const timeText = timeM ? `${timeM[1]}:${timeM[2]}` : '';
  // The free-text description lives as bare <p> paragraphs inside `.gym-single-item`
  // (duration, "Age conseillé, dès N ans", "GRATUIT pour les moins de 7 ans", plus
  // billetterie boilerplate). The date sits in its own `.gym-single-date` cell, so the
  // paragraphs never repeat it. Fall back to the date cell text if there are no <p>.
  let body = clean($('.gym-single-item p').map((_, p) => $(p).text()).get().join(' '));
  if (!body) {
    body = clean($('.gym-single-date').first().text())
      .replace(/^\s*\d{1,2}[.\-/]\d{1,2}[.\-/]\d{4}(?:\s*au\s*\d{1,2}[.\-/]\d{1,2}[.\-/]\d{4})?/i, '');
    body = clean(body);
  }
  const hay = `${info} ${body}`;
  // Only trust the explicit free-entry signals here. Ticketing is routed to an external
  // provider (Ticketcorner), so any "CHF …" in the body is billetterie boilerplate —
  // notably the "CHF 1.19/min." premium phone tariff — never the actual ticket price.
  let priceText = '';
  if (/gratuit|entr[ée]e libre|acc[èe]s libre/i.test(hay)) priceText = clean((hay.match(/entr[ée]e libre|acc[èe]s libre|gratuit[^.]{0,55}/i) || [''])[0]).slice(0, 90);
  return { startDate, endDate, timeText, description: body, priceText };
}

function laMariveEventFromListing(l, detail = {}) {
  const startIso = detail.startDate || laMariveDateToIso(l.dateText);
  const startDate = startIso ? (detail.timeText ? isoDateZurich(startIso, detail.timeText) : startIso) : null;
  const endDate = detail.endDate && detail.endDate !== startIso ? detail.endDate : null;
  const desc = clean(detail.description || l.title);
  const hay = `${l.title} ${l.category} ${desc}`;
  const age = parseAge('', hay);
  const tagHint = `${hay} la marive yverdon spectacle concert théâtre danse cirque humour famille scène`;
  return normalizeEvent({
    source: 'laMarive',
    title: l.title,
    startDate,
    endDate,
    locationName: 'La Marive — Yverdon-les-Bains',
    locationText: 'La Marive, Quai de Nogent, Yverdon-les-Bains',
    city: 'Yverdon-les-Bains',
    url: l.url,
    description: desc,
    ageText: age.ageText,
    priceText: detail.priceText || '',
    tags: inferTags(tagHint),
    sourceProvenance: `La Marive (Yverdon-les-Bains) — programme des manifestations: ${l.url}`,
    officialSources: uniqBy([l.url, SOURCES.laMarive.url].filter(Boolean), x => x),
    evidence: clean([l.category, l.dateText, detail.timeText, detail.priceText, desc].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeLaMarive() {
  const base = SOURCES.laMarive.url;
  let listings = [];
  try {
    listings = extractLaMariveListings(fetchLaMariveHtml(base, 20000));
  } catch (e) {
    return [{ source: 'laMarive', title: 'La Marive — manifestations', url: base, error: e.message }];
  }
  const events = [];
  const batchSize = 6;
  for (let i = 0; i < listings.length; i += batchSize) {
    const batch = listings.slice(i, i + batchSize);
    const parsed = batch.map((l) => {
      let detail = { startDate: null, endDate: null, timeText: '', description: '', priceText: '' };
      try { detail = parseLaMariveDetail(fetchLaMariveHtml(l.url, 15000)); } catch { /* listing-level fallback */ }
      return laMariveEventFromListing(l, detail);
    });
    events.push(...parsed);
  }
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return uniqBy(upcoming, e => recommendationKey(e));
}

// --- Vaud.ch — agenda officiel des manifestations du Canton de Vaud -----------
// Agrégateur cantonal haut rendement géo-restreint autour d'Yverdon. Détails du
// backend et de la stratégie dans SOURCES.vaudTourisme.
// Async POST (never execFileSync) so the ~horizon day-requests never block the
// shared event loop / SOURCE_TIMEOUT guard, and can run with bounded concurrency.
async function fetchVaudAjax(params, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const body = Object.entries(params).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
    const res = await fetch(SOURCES.vaudTourisme.ajaxUrl, {
      method: 'POST', signal: controller.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)',
        'x-requested-with': 'XMLHttpRequest',
        referer: SOURCES.vaudTourisme.referer,
        'content-type': 'application/x-www-form-urlencoded; charset=UTF-8'
      },
      body
    });
    if (!res.ok) throw new Error(`${params.action} -> HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Derive a clean city from a DMO/region label ("Moudon Tourisme" -> "Moudon",
// "Yverdon-les-Bains Région" -> "Yverdon-les-Bains"), preferring an explicit city
// recognised in the title/label, and leaving multi-word destination brands
// ("Jura & Trois-Lacs", "Vallée de Joux") untouched when nothing better is found.
function vaudTourismeCity(region, title = '') {
  const known = cityFromLocation(`${title} ${region}`, '');
  if (known) return known;
  const stripped = clean((region || '').replace(/\s*\b(tourisme|tourism|région|region)\b\s*$/i, ''));
  return stripped || clean(region);
}

// Build ulid -> {lat,lng} index from the carto endpoint. The map ids carry an
// occurrence suffix ("<ulid>-0") that the search-card data-id omits, so we key on
// the bare ulid.
function vaudTourismeMapIndex(mapJson) {
  const index = new Map();
  const items = (mapJson && mapJson.data && Array.isArray(mapJson.data.items)) ? mapJson.data.items : [];
  for (const it of items) {
    if (!it || !it.id) continue;
    const ulid = String(it.id).replace(/-\d+$/, '');
    const lat = Number(it.lat), lng = Number(it.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) continue;
    if (!index.has(ulid)) index.set(ulid, { lat, lng });
  }
  return index;
}

// Parse the HTML event cards returned by `search_events` into light listing rows.
function parseVaudEventCards(contentHtml, baseUrl = SOURCES.vaudTourisme.baseUrl) {
  const $ = cheerio.load(contentHtml || '');
  const rows = [];
  $('a.event-card').each((_, a) => {
    const $a = $(a);
    const id = clean($a.attr('data-id') || '');
    if (!id) return;
    const url = canonicalUrl($a.attr('href'), baseUrl);
    const title = clean(decodeHtmlEntities($a.find('h3').first().text()));
    const category = clean(decodeHtmlEntities($a.find('.event-cat').first().text()));
    const location = clean(decodeHtmlEntities($a.find('.location').first().text()));
    if (!title) return;
    rows.push({ id, url, title, category, location });
  });
  return rows;
}

// Merge a sorted list of ISO day strings into contiguous {startDate,endDate} runs.
// Consecutive calendar days collapse into one multi-day range; gaps (e.g. a weekly
// recurrence) split into separate occurrences. endDate is null for single days,
// matching the rest of the schema.
function collapseDateRuns(isoDays) {
  const days = [...new Set((isoDays || []).filter(Boolean))].sort();
  const nextDay = iso => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  const runs = [];
  let start = null, prev = null;
  for (const day of days) {
    if (start == null) { start = prev = day; continue; }
    if (day === nextDay(prev)) { prev = day; continue; }
    runs.push({ startDate: start, endDate: start === prev ? null : prev });
    start = prev = day;
  }
  if (start != null) runs.push({ startDate: start, endDate: start === prev ? null : prev });
  return runs;
}

// Turn one grouped manifestation (all the days it was seen) into normalized events,
// geo-scoped by the map coordinates to a radius around Yverdon.
function vaudTourismeEventsFromGroup(group, coords, radiusKm = SOURCES.vaudTourisme.radiusKm) {
  const km = coords ? haversineKm(J3L_YVERDON.lat, J3L_YVERDON.lon, coords.lat, coords.lng) : null;
  if (km == null || km > radiusKm) return [];
  const straightKm = Math.round(km * 10) / 10;
  const title = clean(decodeHtmlEntities(group.title || ''));
  const category = clean(decodeHtmlEntities(group.category || ''));
  const region = clean(decodeHtmlEntities(group.location || ''));
  const city = vaudTourismeCity(region, title);
  const hay = `${title} ${category} ${region}`.toLowerCase();
  const ageText = /famille|enfant|jeune public|tout public|kids|petits|jeunesse/.test(hay) ? 'famille / tout public (à confirmer)' : '';
  const priceText = /gratuit|entrée libre|entree libre|accès libre|acces libre|offert|chapeau/.test(hay) ? 'Gratuit / accès libre (à confirmer)' : '';
  return collapseDateRuns(group.dates).map(run => normalizeEvent({
    source: 'vaudTourisme',
    title,
    startDate: run.startDate,
    endDate: run.endDate,
    locationName: region || city,
    locationText: region,
    city,
    url: group.url,
    description: [category ? `Catégorie: ${category}.` : '', region ? `Région: ${region}.` : ''].filter(Boolean).join(' '),
    ageText,
    priceText,
    tags: inferTags(`${title} ${category} ${region} plein air festival terroir famille`),
    sourceProvenance: `Vaud.ch — agenda officiel Canton de Vaud (${category || 'manifestation'}, ~${straightKm} km d'Yverdon): ${group.url}`,
    officialSources: [group.url].filter(Boolean),
    evidence: clean([
      title,
      `${run.startDate}${run.endDate ? ` → ${run.endDate}` : ''}`,
      region && `région ${region}`,
      category,
      `≈${straightKm} km d'Yverdon`
    ].filter(Boolean).join(' | ')).slice(0, 1200)
  }));
}

async function scrapeVaudTourisme() {
  const cfg = SOURCES.vaudTourisme;
  let mapIndex;
  try {
    mapIndex = vaudTourismeMapIndex(await fetchVaudAjax({ action: 'fetch_events_map', lang: 'fr' }, 30000));
  } catch (e) {
    return [{ source: 'vaudTourisme', title: 'Vaud.ch agenda', url: cfg.referer, error: e.message }];
  }
  // Walk a bounded forward horizon one day at a time so each returned card can be
  // pinned to an exact date (the date filter is exact but the card carries no date).
  // Days fetch with bounded concurrency to keep the pass well under the 90s guard.
  const today = new Date().toISOString().slice(0, 10);
  const days = Array.from({ length: cfg.horizonDays }, (_, i) => {
    const d = new Date(today + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
  const groups = new Map(); // ulid -> { title, url, category, location, dates:Set }
  let queried = 0, cursor = 0;
  async function worker() {
    while (cursor < days.length) {
      const day = days[cursor++];
      let json;
      try {
        json = await fetchVaudAjax({ action: 'search_events', start: day, end: day, posts_limit: 300, version_2: 'true', data_type: 'events', lang: 'fr' }, 20000);
      } catch { continue; }
      queried++;
      for (const row of parseVaudEventCards(json && json.content)) {
        let g = groups.get(row.id);
        if (!g) { g = { title: row.title, url: row.url, category: row.category, location: row.location, dates: new Set() }; groups.set(row.id, g); }
        g.dates.add(day);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, days.length) }, worker));
  const events = [];
  for (const [ulid, g] of groups) {
    events.push(...vaudTourismeEventsFromGroup({ ...g, dates: [...g.dates] }, mapIndex.get(ulid), cfg.radiusKm));
  }
  const upcoming = events.filter(e => e.title && e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return { events: uniqBy(upcoming, e => recommendationKey(e)), note: `${queried}/${cfg.horizonDays} jours interrogés, ${groups.size} manifestations datées, ${upcoming.length} retenues dans le rayon ${cfg.radiusKm} km` };
}

// --- Terre&Nature — agenda nature / terroir de Suisse romande ----------------

const TERRE_NATURE_DOW = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche';

// The detail page carries exactly one authoritative date line. Observed shapes:
//   "Samedi 26 septembre 2026"                             -> single day
//   "Du mardi 22 au dimanche 27 septembre 2026"            -> range, month+year on the end only
//   "Du jeudi 17 septembre 2026 au dimanche 25 avril 2027" -> range straddling New Year
//   "Les 19 et 20 septembre"                               -> two-day range, year implicit
function parseTerreNatureDateRange(text, today = new Date()) {
  const t = clean(decodeHtmlEntities(text || '')).toLowerCase().replace(/(\d)\s*er\b/g, '$1');
  if (!t) return { startDate: null, endDate: null };
  const day = `(?:(?:${TERRE_NATURE_DOW})\\s+)?(\\d{1,2})`;
  const iso = (y, m, d) => `${y}-${m}-${String(d).padStart(2, '0')}`;
  const range = t.match(new RegExp(`(?:du|des|les)\\s+${day}(?:\\s+(${MONTH_RE})\\.?)?(?:\\s+(\\d{4}))?\\s+(?:au|et)\\s+${day}\\s+(${MONTH_RE})\\.?(?:\\s+(\\d{4}))?`));
  if (range) {
    const [, d1, m1, y1, d2, m2, y2] = range;
    const endMonth = MONTHS[m2];
    const startMonth = MONTHS[m1 || m2];
    if (endMonth && startMonth) {
      let endYear = Number(y2 || y1 || cacyInferYear(endMonth, String(d2).padStart(2, '0'), today));
      // Only the end carries a month in the common shape, so a start month that is
      // later in the calendar means the range crosses New Year.
      const startYear = Number(y1 || (startMonth <= endMonth ? endYear : endYear - 1));
      const startDate = iso(startYear, startMonth, d1);
      // Guards the "Du 17 septembre 2026 au 25 avril" shape, where only the start
      // year is printed and the end silently rolls into the next year.
      if (iso(endYear, endMonth, d2) < startDate) endYear += 1;
      return { startDate, endDate: iso(endYear, endMonth, d2) };
    }
  }
  const single = t.match(new RegExp(`(?:^|\\s)(?:(?:${TERRE_NATURE_DOW})\\s+)?(\\d{1,2})\\s+(${MONTH_RE})\\.?(?:\\s+(\\d{4}))?`));
  if (single) {
    const month = MONTHS[single[2]];
    const d = String(single[1]).padStart(2, '0');
    return { startDate: iso(single[3] || cacyInferYear(month, d, today), month, d), endDate: null };
  }
  return { startDate: null, endDate: null };
}

// Location line shapes seen in the wild: "Estavayer-le-Lac (FR)", the all-lowercase
// "sainte-croix (VD)", the CMS-duplicated "Saint-Leonard (VS) (VS)", and the
// pseudo-location "Dans toute la Suisse (VD)" used for nationwide operations.
function terreNatureLocation(raw) {
  const t = clean(decodeHtmlEntities(raw || '')).replace(/\s*\(([A-Za-z]{2})\)(?:\s*\(\1\))+$/i, ' ($1)');
  const m = t.match(/^(.*?)\s*\(([A-Za-z]{2})\)$/);
  const canton = m ? m[2].toUpperCase() : '';
  let city = clean(m ? m[1] : t);
  if (/^(dans toute la suisse|toute la suisse|suisse romande|plusieurs lieux|divers lieux)$/i.test(city)) {
    return { city: '', canton, nationwide: true };
  }
  if (city && city === city.toLowerCase()) {
    city = city.replace(/(^|[\s\-'’])([a-zà-ÿ])/g, (s, p, c) => p + c.toUpperCase());
  }
  return { city, canton, nationwide: false };
}

// No coordinates on the page, so geo-scoping leans on the curated gazetteer and
// falls back to a neighbouring-canton allowlist for communes not yet mapped.
function terreNatureWithinScope(city, canton, nationwide = false, cfg = SOURCES.terreNature) {
  const km = city ? estimateDistanceKm({ city, locationText: city }) : null;
  if (km != null) return { keep: km <= cfg.radiusKm, km };
  if (nationwide) return { keep: true, km: null };
  return { keep: cfg.nearCantons.includes(canton), km: null };
}

// The last body paragraphs repeat the practical info: "Le 21 septembre, de 10h à 15h.
// Entrée libre." / "Jusqu'au dimanche 4 octobre. Tarif: 8 fr. (adultes et enfants)."
function terreNaturePractical(body = '') {
  const lines = String(body).split('\n').map(clean).filter(Boolean);
  const infoLines = lines.filter(l => /\b\d{1,2}\s*h(?:\d{2})?\b|tarif|prix|entr[ée]e|gratuit|libre|jusqu[’']au|\bfrs?\.|\bchf\b/i.test(l));
  const schedule = infoLines.join(' ');
  let priceText = '';
  // Matched per line, never on the joined text: an amount and the next sentence's
  // schedule live on different paragraphs and must not bleed into the price.
  for (const line of infoLines) {
    const m = line.match(/(?:tarifs?|prix|entr[ée]es?)[^:\n]{0,40}:\s*([^\n]{2,110})/i);
    if (m) { priceText = clean(m[1]).split(/\s+Plus de renseignements/i)[0].replace(/[;,]\s*$/, ''); break; }
  }
  if (!priceText) {
    // Only claim free when a line says so *without* also printing an amount:
    // "12 fr. (adultes), entrée libre (enfants)" is a paid event, not a free one.
    const free = infoLines.find(l => /entr[ée]e\s+(?:libre|gratuite)|acc[èe]s\s+libre|\bgratuit(?:e|es|s)?\b/i.test(l)
      && !/\d\s*(?:fr\.?|frs\.?|chf)/i.test(l));
    if (free) priceText = 'Gratuit / entrée libre (à confirmer)';
  }
  // Only trust a clock time for single-day events; multi-day fairs print per-day
  // hours that cannot be pinned to the range start.
  // Normalised to HH:MM so isoDateZurich picks it up ("10h" alone does not match it).
  const time = schedule.match(/\b(?:de|d[èe]s|à)\s+(\d{1,2})\s*h\s*(\d{2})?/i);
  return { priceText, timeText: time ? `${time[1]}:${time[2] || '00'}` : '', scheduleText: schedule.slice(0, 400) };
}

function extractTerreNatureDetailFields(html) {
  const $ = cheerio.load(html);
  const $article = $('article').first();
  const scope = $article.length ? $article : $.root();
  const monthRe = new RegExp(`\\b(?:${MONTH_RE})\\b`, 'i');
  let dateText = '', locationText = '';
  scope.find('.text-tn-dark-green').each((i, el) => {
    const t = clean($(el).text());
    if (!t) return;
    if (!locationText && /\([A-Za-z]{2}\)\s*$/.test(t)) { locationText = t; return; }
    if (!dateText && monthRe.test(t)) dateText = t;
  });
  const $h1 = scope.find('h1').first();
  return {
    title: clean($h1.text()),
    lead: clean($h1.next().text()),
    dateText,
    locationText,
    body: scope.find('.wysiwyg p').map((i, el) => clean($(el).text())).get().filter(p => p.length > 2).join('\n'),
    links: scope.find('.wysiwyg a[href]').map((i, el) => clean($(el).attr('href'))).get()
      .filter(h => /^https?:\/\//i.test(h) && !/terrenature\.ch/i.test(h))
  };
}

// Returns { event } when in scope, { outOfScope: true } when the commune is too far
// or outside the neighbouring cantons, or null when the page carries no usable date.
function terreNatureEventFromDetail(html, listing = {}, opts = {}) {
  const cfg = SOURCES.terreNature;
  const fields = extractTerreNatureDetailFields(html);
  const title = decodeHtmlEntities(listing?.title?.rendered || listing?.title || '') || fields.title;
  const { startDate, endDate } = parseTerreNatureDateRange(fields.dateText, opts.today);
  if (!title || !startDate) return null;
  const { city, canton, nationwide } = terreNatureLocation(fields.locationText);
  const scope = terreNatureWithinScope(city, canton, nationwide, cfg);
  if (!scope.keep) return { outOfScope: true, city, canton, km: scope.km };
  const url = canonicalUrl(listing.link || '', cfg.baseUrl) || cfg.url;
  const lead = clean(htmlToText(listing?.excerpt?.rendered || '')) || fields.lead;
  const practical = terreNaturePractical(fields.body);
  const locationLabel = nationwide
    ? 'Plusieurs lieux en Suisse (opération nationale)'
    : clean([city, canton && `(${canton})`].filter(Boolean).join(' '));
  return {
    city,
    canton,
    km: scope.km,
    event: normalizeEvent({
      source: 'terreNature',
      // A clock time is only pinned on single-day entries (see terreNaturePractical).
      startDate: endDate ? startDate : isoDateZurich(startDate, practical.timeText),
      endDate,
      title,
      locationName: locationLabel,
      locationText: locationLabel,
      city,
      url,
      description: clean([lead, practical.scheduleText].filter(Boolean).join(' ')),
      priceText: practical.priceText,
      tags: inferTags(`${title} ${lead} ${practical.scheduleText}`),
      sourceProvenance: `Terre&Nature — agenda nature/terroir romand (${locationLabel}${scope.km != null ? `, ~${scope.km} km d'Yverdon` : ', distance à vérifier'}): ${url}`,
      officialSources: uniqBy([url, ...fields.links].filter(Boolean), x => x),
      evidence: clean([
        title,
        fields.dateText && `date « ${fields.dateText} »`,
        `${startDate}${endDate ? ` → ${endDate}` : ''}`,
        locationLabel && `lieu ${locationLabel}`,
        practical.priceText && `tarif ${practical.priceText}`,
        practical.scheduleText,
        lead
      ].filter(Boolean).join(' | ')).slice(0, 1200)
    })
  };
}

async function scrapeTerreNature() {
  const cfg = SOURCES.terreNature;
  let listings;
  try {
    listings = await fetchEmoiJson(`${cfg.apiUrl}?per_page=100&orderby=date&order=desc&_fields=id,slug,link,title,excerpt`, 30000);
  } catch (e) {
    return [{ source: 'terreNature', title: 'Terre&Nature agenda', url: cfg.url, error: e.message }];
  }
  if (!Array.isArray(listings) || !listings.length) return [];
  const today = new Date().toISOString().slice(0, 10);
  const deadline = Date.now() + 70000; // stay under the 90s per-source guard.
  const slice = listings.slice(0, cfg.maxDetails);
  const events = [];
  let fetched = 0, outOfScope = 0, undated = 0;
  for (let i = 0; i < slice.length; i += cfg.detailBatchSize) {
    if (Date.now() > deadline) break;
    // Small batches with a pause between them: robots.txt asks for Crawl-delay 5 and
    // the whole corpus is only ~40 pages, so there is no need to hammer the site.
    if (i) await new Promise(r => setTimeout(r, cfg.detailPauseMs));
    const parsed = await Promise.all(slice.slice(i, i + cfg.detailBatchSize).map(async (listing) => {
      try {
        const html = await fetchHtml(listing.link, 20000);
        fetched++;
        return terreNatureEventFromDetail(html, listing);
      } catch { return null; }
    }));
    for (const r of parsed) {
      if (!r) { undated++; continue; }
      if (r.outOfScope) { outOfScope++; continue; }
      if (r.event) events.push(r.event);
    }
  }
  const upcoming = events.filter(e => e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return {
    events: uniqBy(upcoming, e => e.id),
    note: `${fetched}/${slice.length} fiches lues, ${outOfScope} hors scope (>${cfg.radiusKm} km ou canton éloigné), ${undated} sans date exploitable, ${upcoming.length} retenues`
  };
}

// --- Neuchâtel Vins et Terroir — agenda du vignoble / terroir neuchâtelois -----

// The card date line uses dashes instead of "du … au …":
//   "01 janvier 2026 – 31 décembre 2026", "25 – 27 septembre 2026", "03 octobre 2026"
// Rewritten into the "du X au Y" shape so parseTerreNatureDateRange does the work
// (year inference, month carried from the end, New-Year roll-over).
function parseNeuchatelVinsTerroirDate(text, today = new Date()) {
  const t = clean(decodeHtmlEntities(text || ''));
  const parts = t.split(/\s+[–—-]\s+/);
  if (parts.length === 2) return parseTerreNatureDateRange(`du ${parts[0]} au ${parts[1]}`, today);
  return parseTerreNatureDateRange(t, today);
}

// Place block = uppercase <span> + optional second line. Observed shapes:
//   "Adresse Rue Vallier 1 2088 Cressier (NE)", "Petit-Cortaillod 19 · 2016 Cortaillod",
//   "Mycorama" + "Cernier", "Restaurant La Maison du Prussien à Neuchâtel",
//   "Espace Gruyère / Bulle", "Montagne de Chaumont", "Chaux de Fonds",
//   "" + "Dans tout le canton de Neuchâtel", "Dans toute la Suisse".
function neuchatelVinsTerroirPlace(primary = '', secondary = '', cfg = SOURCES.neuchatelVinsTerroir) {
  const lines = [primary, secondary].map(s => clean(decodeHtmlEntities(s)).replace(/^adresse\s+/i, '')).filter(Boolean);
  const label = lines.join(', ');
  if (/toute la suisse|suisse enti[èe]re/i.test(label)) return { keep: false, nationwide: true, label, city: '', km: null };
  if (/tout le canton de neuch/i.test(label)) {
    // Canton-wide operations (Caves Ouvertes neuchâteloises) run along the whole
    // Littoral, whose near end (Vaumarcus) is ~17 km from Yverdon.
    return { keep: true, cantonWide: true, label: 'Vignoble neuchâtelois (tout le canton)', city: 'Neuchâtel', km: null };
  }
  let city = '';
  const npa = label.match(/\b\d{4}\s+([^,()·]+?)\s*(?:\([A-Z]{2}\))?\s*$/);
  if (npa) city = clean(npa[1]);
  if (!city) {
    // Try the most specific segment first: second line, then text after "à", "/", "·", ",".
    const segments = lines.slice().reverse().flatMap(l => l.split(/\s+(?:à|\/|·)\s+|,\s*/).reverse()).map(clean).filter(Boolean);
    city = segments.find(s => estimateDistanceKm({ city: s }) != null) || segments[0] || '';
  }
  const km = estimateDistanceKm({ city, locationText: label });
  return { keep: km == null || km <= cfg.radiusKm, label, city, km };
}

// Card body = Gutenberg blocks. Returns text lines and the price summary: an event
// can be "Entrée libre" while tastings/activities on site are paid, and both matter.
function neuchatelVinsTerroirPractical(lines = []) {
  const amount = /(?:\bchf|\bfrs?\.?)\s*\d|\d+(?:[.,]\d{1,2})?\s*(?:\.[–-]|[–-])?\s*(?:chf|frs?\.?)(?=\s|$|[),;])/i;
  const paid = lines.filter(l => amount.test(l)).map(l => l.replace(/\s+[–-]\s*$/, ''));
  const free = lines.find(l => /entr[ée]e\s+(?:libre|gratuite)|acc[èe]s\s+libre|\bgratuit(?:e|es|s)?\b/i.test(l) && !amount.test(l));
  let priceText = '';
  if (free && paid.length) priceText = `Entrée libre ; payant sur place : ${paid.slice(0, 4).join(' · ')}`;
  else if (free) priceText = 'Entrée libre';
  else if (paid.length) priceText = paid.slice(0, 3).join(' · ');
  const joined = lines.join(' ');
  // "de 10h à 15h" / "dès 17h" or a programme line starting with a clock time ("09h50 départ…").
  const cued = joined.match(/\b(?:de|d[èe]s|à)\s+(\d{1,2})\s*h\s*(\d{2})?/i) || (lines.find(l => /^\d{1,2}\s*h\s*\d{2}\b/i.test(l)) || '').match(/^(\d{1,2})\s*h\s*(\d{2})/i);
  return { priceText, timeText: cued ? `${cued[1]}:${cued[2] || '00'}` : '' };
}

function extractNeuchatelVinsTerroirCards(html) {
  // <br> separates price/programme rows inside one paragraph: keep them as lines.
  const $ = cheerio.load(String(html || '').replace(/<br\s*\/?>/gi, '\n'));
  const cfg = SOURCES.neuchatelVinsTerroir;
  return $('.grid-item').map((i, el) => {
    const $card = $(el);
    const raw = $.html(el);
    const $place = $card.find('.fa-map-marker').first().parent().find('p').first();
    const placePrimary = clean($place.find('span').first().text());
    const placeSecondary = clean($place.clone().find('span').remove().end().text());
    const detail = raw.match(/href="(https?:\/\/(?:www\.)?neuchatel-vins-terroir\.ch\/evenement\/[^"]+)"/i);
    const headings = $card.find('h2, h3').map((j, h) => clean($(h).text())).get();
    return {
      dateText: clean($card.find('p.uppercase').first().text()),
      title: clean(decodeHtmlEntities($card.find('h4').first().text())),
      subtitle: clean($card.find('p.text-light').first().text()),
      // Bodies mix classed Gutenberg paragraphs and bare <p>; only the date, subtitle
      // and place paragraphs are card chrome.
      lines: $card.find('p, li').not('.uppercase, .text-light, .ml-3').map((j, p) => $(p).text().split('\n')).get().map(clean).filter(Boolean),
      headings,
      placePrimary,
      placeSecondary,
      url: detail ? canonicalUrl(detail[1], cfg.baseUrl) : '',
      links: $card.find('a[href]').map((j, a) => clean($(a).attr('href'))).get()
        .filter(h => /^https?:\/\//i.test(h) && !/neuchatel-vins-terroir\.ch/i.test(h))
    };
  }).get().filter(c => c.title);
}

// Returns { event }, { skipped: 'venue'|'scope'|'nationwide' }, or null when undated.
function neuchatelVinsTerroirEventFromCard(card, opts = {}) {
  const cfg = SOURCES.neuchatelVinsTerroir;
  const { startDate, endDate } = parseNeuchatelVinsTerroirDate(card.dateText, opts.today);
  if (!card.title || !startDate) return null;
  // Permanent caveaux ("Horaires d'ouverture", open all season on Fri/Sat evenings)
  // are venues, not happenings: skip them rather than flood the pool with evergreens.
  if (card.headings.some(h => /horaires d.ouverture/i.test(h))) return { skipped: 'venue' };
  const place = neuchatelVinsTerroirPlace(card.placePrimary, card.placeSecondary, cfg);
  if (place.nationwide) return { skipped: 'nationwide' };
  if (!place.keep) return { skipped: 'scope', km: place.km, city: place.city };
  const practical = neuchatelVinsTerroirPractical(card.lines);
  const url = card.url || `${cfg.url}#${encodeURIComponent(`${card.title}-${startDate}`)}`;
  const description = clean([card.subtitle, ...card.lines.slice(0, 3)].filter(Boolean).join(' '));
  const kmText = place.km != null ? `~${place.km} km d'Yverdon` : place.cantonWide ? 'tout le vignoble, dès ~17 km (Vaumarcus)' : 'distance à vérifier';
  return {
    event: normalizeEvent({
      source: 'neuchatelVinsTerroir',
      // Clock time only on single-day entries: multi-day markets print per-day hours.
      startDate: endDate ? startDate : isoDateZurich(startDate, practical.timeText),
      endDate,
      title: card.title,
      locationName: place.label,
      locationText: place.label,
      city: place.city,
      url,
      description,
      priceText: practical.priceText,
      // Family cues sit deep in the body ("activités pour petits et grands"), past
      // what the description keeps, so they are lifted explicitly.
      ageText: /petits et grands|en famille|pour les enfants|familles?\b/i.test(card.lines.join(' ')) ? 'tout public / famille (petits et grands)' : '',
      tags: inferTags(`${card.title} ${card.subtitle} ${card.lines.join(' ')} terroir`),
      sourceProvenance: `Neuchâtel Vins et Terroir — agenda du vignoble neuchâtelois (${place.label || 'lieu à vérifier'}, ${kmText}): ${url}`,
      officialSources: uniqBy([url, ...card.links].filter(Boolean), x => x),
      evidence: clean([
        card.title,
        card.dateText && `date « ${card.dateText} »`,
        `${startDate}${endDate ? ` → ${endDate}` : ''}`,
        place.label && `lieu ${place.label}`,
        practical.priceText && `tarif ${practical.priceText}`,
        description
      ].filter(Boolean).join(' | ')).slice(0, 1200)
    })
  };
}

async function scrapeNeuchatelVinsTerroir() {
  const cfg = SOURCES.neuchatelVinsTerroir;
  let html;
  try {
    html = await fetchHtml(cfg.url, 30000);
  } catch (e) {
    return [{ source: 'neuchatelVinsTerroir', title: 'Neuchâtel Vins et Terroir agenda', url: cfg.url, error: e.message }];
  }
  const cards = extractNeuchatelVinsTerroirCards(html);
  const today = new Date().toISOString().slice(0, 10);
  const counts = { venue: 0, scope: 0, nationwide: 0, undated: 0 };
  const events = [];
  for (const card of cards) {
    const r = neuchatelVinsTerroirEventFromCard(card);
    if (!r) { counts.undated++; continue; }
    if (r.skipped) { counts[r.skipped]++; continue; }
    events.push(r.event);
  }
  const upcoming = events.filter(e => ((e.endDate || e.startDate) || '').slice(0, 10) >= today);
  return {
    events: uniqBy(upcoming, e => e.id),
    note: `${cards.length} cartes, ${counts.venue} caveaux permanents écartés, ${counts.scope} hors rayon ${cfg.radiusKm} km, ${counts.nationwide} nationales, ${counts.undated} sans date, ${upcoming.length} retenues`
  };
}

// ---------------------------------------------------------------------------
// La Lanterne Magique (6-12 ans) + La Petite Lanterne (4-6 ans) — ciné-clubs Bel-Air, Yverdon
// ---------------------------------------------------------------------------
const LANTERNE_VENUE = 'Cinéma Bel-Air';
const LANTERNE_ADDRESS = 'Place Bel-Air 6, 1400 Yverdon-les-Bains';

function fetchLanterneHtml(url, timeoutMs = 20000) {
  const maxTime = Math.max(5, Math.ceil(timeoutMs / 1000));
  return execFileSync('curl', ['-L', '-A', 'Mozilla/5.0 (OpenClaw Kids Activities v0.2)', '--compressed', '--connect-timeout', '8', '-m', String(maxTime), '-sS', url], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
}

// « Samedi 07 novembre 2026 11:00 » / « 04 novembre 2026 » → { date: 'YYYY-MM-DD', time: 'HH:MM' | '' }.
// The year is mandatory (both sites print it) so a stale page can never be misdated.
function parseLanterneDate(text = '') {
  const t = clean(text).toLowerCase();
  const m = t.match(new RegExp(`(\\d{1,2})\\s+(${MONTH_RE})\\.?\\s+(\\d{4})`, 'i'));
  if (!m) return null;
  const tm = t.slice(m.index + m[0].length).match(/(\d{1,2})\s*[:h]\s*(\d{2})/);
  return {
    date: `${m[3]}-${MONTHS[m[2].toLowerCase()]}-${m[1].padStart(2, '0')}`,
    time: tm ? `${tm[1].padStart(2, '0')}:${tm[2]}` : ''
  };
}

// Club page of La Lanterne Magique → season dates, club schedule, next film, tariff.
function parseLanterneMagiqueClub(html) {
  const $ = cheerio.load(html);
  const dates = [];
  $('li.liste_dates').each((_, el) => {
    const d = parseLanterneDate($(el).text());
    if (d) dates.push({ date: d.date, audioDescription: $(el).find('img.audio-description').length > 0 });
  });
  const header = clean($('#club_detail .rangee_titre .sur_titre_section_date').last().text());
  const sched = header.match(/(\d{1,2}:\d{2})\s*\/\s*(\d{1,2}:\d{2})/) || header.match(/(\d{1,2}:\d{2})/);
  const weekday = (header.match(/(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/i) || [])[1] || '';
  // « Prochaine séance » heading is followed by the film title then « Mercredi 04 novembre 2026 ».
  const heads = $('h2,h3,h4,h5').toArray().map(el => clean($(el).text()));
  const hi = heads.findIndex(h => /^prochaine séance$/i.test(h));
  let nextFilm = null;
  if (hi >= 0 && heads[hi + 1] && heads[hi + 2]) {
    const d = parseLanterneDate(heads[hi + 2]);
    if (d) nextFilm = { title: heads[hi + 1], date: d.date };
  }
  const why = clean($('.why-side-nav .petits_paragraphes').first().text());
  const infos = clean($('#collapse_infos').text());
  const priceMatch = infos.match(/Prix\s*:\s*(.*)$/i);
  const metaDesc = clean($('meta[name=description]').attr('content') || '');
  const age = metaDesc.match(/(\d{1,2})\s*-\s*(\d{1,2})\s*ans/);
  return {
    dates,
    startTime: sched ? sched[1] : '',
    secondTime: sched && sched[2] ? sched[2] : '',
    weekday,
    nextFilm,
    why,
    priceText: priceMatch ? clean(priceMatch[1]) : '',
    ageText: age ? `${age[1]}-${age[2]} ans` : '6-12 ans'
  };
}

// Petite Lanterne cinema page → upcoming séances + tariff + doors time.
function parsePetiteLanterne(html) {
  const $ = cheerio.load(html);
  const sessions = [];
  $('article[class^="seance-"], article[class*=" seance-"]').each((_, el) => {
    const $el = $(el);
    const d = parseLanterneDate($el.find('date').first().text());
    if (!d) return;
    const theme = clean($el.find('h3').first().text()).replace(/^séance\s*/i, '');
    const href = $el.find('h3').first().closest('a').attr('href') || $el.find('a').first().attr('href') || '';
    sessions.push({
      date: d.date,
      time: d.time || '11:00',
      theme,
      subtitle: clean($el.find('.small-gray-text').first().text()),
      url: href,
      ticketUrl: $el.find('a.btn').first().attr('href') || ''
    });
  });
  const text = clean($('body').text());
  const full = text.match(/Tarif plein\s*:\s*(CHF\s*[\d.]+[–-]?)/i);
  const reduced = text.match(/Tarif réduit\s*:\s*(CHF\s*[\d.]+[–-]?)\s*(sur présentation de la CarteCulture)?/i);
  const doors = text.match(/Portes\s*:\s*(\d{1,2}h\d{2})/i);
  const priceText = [full ? `Tarif plein ${full[1]}` : '', reduced ? `tarif réduit ${reduced[1]}${reduced[2] ? ' ' + reduced[2] : ''}` : ''].filter(Boolean).join(', ');
  return { sessions, priceText, doors: doors ? doors[1] : '' };
}

function lanterneMagiqueEvents(club, today = new Date()) {
  const todayIso = today.toISOString().slice(0, 10);
  const total = club.dates.length;
  const out = [];
  club.dates.forEach((d, i) => {
    if (d.date < todayIso) return;
    const film = club.nextFilm && club.nextFilm.date === d.date ? club.nextFilm.title : '';
    const title = film
      ? `La Lanterne Magique Yverdon — « ${film} » (ciné-club enfants ${club.ageText})`
      : `La Lanterne Magique Yverdon — séance ${i + 1}/${total} (ciné-club enfants ${club.ageText})`;
    const url = `${SOURCES.lanterneMagique.url}#${d.date}`;
    const horaire = club.startTime ? `${club.weekday ? club.weekday + ' ' : ''}${club.startTime}${club.secondTime ? ' / ' + club.secondTime : ''}` : '';
    const desc = clean([
      `Ciné-club pour enfants de ${club.ageText} au Cinéma Bel-Air (séance ${i + 1} sur ${total} de la saison).`,
      film ? `Film : « ${film} ».` : 'Film annoncé peu avant la séance.',
      club.why && film ? club.why : '',
      d.audioDescription ? 'Séance avec audiodescription.' : '',
      horaire ? `Horaire du club : ${horaire}.` : ''
    ].filter(Boolean).join(' '));
    out.push(normalizeEvent({
      source: 'lanterneMagique',
      title,
      startDate: isoDateZurich(d.date, club.startTime),
      endDate: null,
      locationName: LANTERNE_VENUE,
      locationText: `${LANTERNE_VENUE}, ${LANTERNE_ADDRESS}`,
      city: 'Yverdon-les-Bains',
      url,
      description: desc,
      ageText: club.ageText,
      priceText: club.priceText || 'Abonnement saison CHF 40.– (8 séances)',
      tags: ['culture', 'indoor', 'discovery'], // fixed: inferTags matches « lac » inside « Place Bel-Air »
      sourceProvenance: `La Lanterne Magique — club d'Yverdon-les-Bains: ${SOURCES.lanterneMagique.url}`,
      officialSources: [SOURCES.lanterneMagique.url, 'https://www.lanterne-magique.org/clubs/'],
      evidence: clean([horaire, d.date, film, club.priceText, 'inscription: Cinéma Bel-Air 30 min avant les séances'].filter(Boolean).join(' | ')).slice(0, 1200)
    }));
  });
  return out;
}

function petiteLanterneEvents(page, today = new Date()) {
  const todayIso = today.toISOString().slice(0, 10);
  return page.sessions.filter(s => s.date >= todayIso).map((s) => {
    const title = `La Petite Lanterne Yverdon — Séance ${s.theme} (ciné dès 4 ans)`;
    const url = `${s.url || SOURCES.lanterneMagique.petiteUrl}#${s.date}`;
    const desc = clean([
      'Petit ciné-club pour les 4-6 ans, à vivre avec ses parents ou grands-parents, au Cinéma Bel-Air (séance d\'environ 1 h de courts films).',
      s.subtitle ? `Thème : ${s.theme} — ${s.subtitle}.` : `Thème : ${s.theme}.`,
      page.doors ? `Ouverture des portes ${page.doors}.` : ''
    ].filter(Boolean).join(' '));
    return normalizeEvent({
      source: 'lanterneMagique',
      title,
      startDate: isoDateZurich(s.date, s.time),
      endDate: null,
      locationName: LANTERNE_VENUE,
      locationText: `${LANTERNE_VENUE}, ${LANTERNE_ADDRESS}`,
      city: 'Yverdon-les-Bains',
      url,
      description: desc,
      ageText: '4-6 ans',
      priceText: page.priceText || 'Tarif plein CHF 10.–, réduit CHF 5.–',
      tags: ['culture', 'indoor', 'discovery'], // fixed: inferTags matches « lac » inside « Place Bel-Air »
      sourceProvenance: `La Petite Lanterne — Yverdon-les-Bains: ${SOURCES.lanterneMagique.petiteUrl}`,
      officialSources: uniqBy([s.url, s.ticketUrl, SOURCES.lanterneMagique.petiteUrl].filter(Boolean), x => x),
      evidence: clean([s.date, s.time, s.theme, s.subtitle, page.priceText, s.ticketUrl && `billets: ${s.ticketUrl}`].filter(Boolean).join(' | ')).slice(0, 1200)
    });
  });
}

async function scrapeLanterneMagique() {
  const cfg = SOURCES.lanterneMagique;
  const events = [];
  const notes = [];
  const errors = [];
  try {
    const club = parseLanterneMagiqueClub(fetchLanterneHtml(cfg.url, 20000));
    const ev = lanterneMagiqueEvents(club);
    events.push(...ev);
    notes.push(`Lanterne Magique: ${club.dates.length} séances saison, ${ev.length} à venir`);
  } catch (e) { errors.push(`Lanterne Magique: ${e.message}`); }
  try {
    const page = parsePetiteLanterne(fetchLanterneHtml(cfg.petiteUrl, 20000));
    const ev = petiteLanterneEvents(page);
    events.push(...ev);
    notes.push(`Petite Lanterne: ${page.sessions.length} séances listées, ${ev.length} à venir`);
  } catch (e) { errors.push(`Petite Lanterne: ${e.message}`); }
  if (!events.length && errors.length) return [{ source: 'lanterneMagique', title: 'La Lanterne Magique / Petite Lanterne', url: cfg.url, error: errors.join(' ; ') }];
  return { events: uniqBy(events, e => e.id), note: [...notes, ...errors].join(' ; ') };
}

// ---------------------------------------------------------------------------
// Lucens — commune agenda on the Quicksite CMS (TASK-204).
// ---------------------------------------------------------------------------
const QUICKSITE_MONTHS = { jan: '01', fev: '02', mar: '03', avr: '04', mai: '05', jui: '06', juin: '06', juil: '07', aou: '08', sep: '09', oct: '10', nov: '11', dec: '12' };

function quicksiteMonth(label) {
  const k = clean(label).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.$/, '');
  return QUICKSITE_MONTHS[k] || QUICKSITE_MONTHS[k.slice(0, 4)] || QUICKSITE_MONTHS[k.slice(0, 3)] || null;
}

// "13 Nov 2026" date-holder → YYYY-MM-DD (null when the month label is unknown).
function parseQuicksiteDateHolder(text) {
  const m = clean(text).match(/^(\d{1,2})\s+([A-Za-zÀ-ÿ.]+)\s+(\d{4})$/);
  if (!m) return null;
  const mm = quicksiteMonth(m[2]);
  return mm ? `${m[3]}-${mm}-${m[1].padStart(2, '0')}` : null;
}

function quicksiteWindowQuery(today = new Date()) {
  const fmt = d => `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
  const end = new Date(today.getTime());
  end.setUTCFullYear(end.getUTCFullYear() + 1);
  return `dtmFrom=${fmt(today)}&dtmTo=${fmt(end)}`;
}

function extractQuicksiteListings(html, baseUrl = SOURCES.lucens.baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('.card-style2').each((_, el) => {
    const $c = $(el);
    const href = $c.find('a[href^="/N"]').first().attr('href') || '';
    const idM = href.match(/^\/N(\d+)\//);
    const title = clean($c.find('.card-title').first().text());
    if (!idM || !title) return;
    const holders = $c.find('.date-holder').map((__, d) => parseQuicksiteDateHolder($(d).text())).get().filter(Boolean);
    items.push({
      id: idM[1], title, url: `${baseUrl}${href}`,
      startDate: holders[0] || null, endDate: holders[1] || null,
      summary: clean($c.find('.card-block > span').first().text())
    });
  });
  return items;
}

function parseQuicksiteMeta(html) {
  const pageCount = Number((String(html).match(/data-pagecount="(\d+)"/) || [])[1] || 1);
  const node = (String(html).match(/lngCurrentNodeFK\s*=\s*(\d+)/) || [])[1] || '';
  return { pageCount, node };
}

function parseQuicksiteDetail(html) {
  const $ = cheerio.load(html);
  const startDate = clean($('abbr.dtstart').first().attr('title') || '');
  const endDate = clean($('abbr.dtend').first().attr('title') || '');
  const place = clean($('.strPlace .location').first().text());
  const subtitle = clean($('h3.strSubTitle').first().text());
  const description = clean([$('.memDescription').first().text(), $('.memXmlArticle').first().text()].filter(Boolean).join(' '));
  return {
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : null,
    endDate: /^\d{4}-\d{2}-\d{2}$/.test(endDate) ? endDate : null,
    place: place || subtitle, description
  };
}

const LUCENS_SKIP = /poste mobile|d[ée]chet|conseil g[ée]n[ée]ral|conseil communal|enqu[êe]te publique/i;

function lucensEventFromListing(l, detail = {}, today = new Date()) {
  if (LUCENS_SKIP.test(l.title)) return null;
  const startDay = detail.startDate || l.startDate;
  let endDay = detail.endDate || l.endDate;
  if (!startDay) return null;
  if (endDay && endDay <= startDay) endDay = null;
  const desc = clean([l.summary, detail.description].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' '));
  const hay = `${l.title} ${desc}`;
  // Time only for single-day events (multi-day summaries list per-day opening hours).
  const startDate = endDay ? startDay : isoDate(startDay, desc);
  const place = detail.place || '';
  const elsewhere = /moudon|oron|payerne|henniez|curtilles|villars-le-comte/i.exec(place);
  const city = elsewhere ? elsewhere[0].replace(/^./, c => c.toUpperCase()) : 'Lucens';
  const venue = place ? (new RegExp(city, 'i').test(place) ? place : `${place}, ${city}`) : city;
  let priceText = '';
  if (/gratuit|entr[ée]e libre|entr[ée]e gratuite/i.test(hay)) priceText = 'Entrée libre';
  else {
    const chf = hay.match(/(?:CHF|Fr\.?)\s*\d+(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?\s*(?:CHF|francs?)/i);
    if (chf) priceText = clean(chf[0]);
  }
  const age = parseAge('', /enfant|famille|tout public/i.test(hay) ? `${hay} tout public famille` : hay);
  const endIso = endDay || null;
  return normalizeEvent({
    source: 'lucens',
    title: l.title,
    startDate,
    endDate: endIso,
    locationName: place || 'Lucens',
    locationText: city === 'Lucens' ? `${venue}, 1522 Lucens` : venue,
    city,
    url: l.url,
    description: desc,
    ageText: age.ageText,
    priceText,
    tags: inferTags(`${hay} village lucens broye`),
    sourceProvenance: `Commune de Lucens — agenda des évènements: ${l.url}`,
    officialSources: uniqBy([l.url, SOURCES.lucens.url], x => x),
    evidence: clean([place, startDay, endDay, priceText, desc].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeLucens(today = new Date()) {
  const cfg = SOURCES.lucens;
  const query = quicksiteWindowQuery(today);
  let first;
  try { first = fetchCacyHtml(`${cfg.url}?${query}`, 20000); } catch (e) {
    return [{ source: 'lucens', title: 'Lucens — agenda', url: cfg.url, error: e.message }];
  }
  const meta = parseQuicksiteMeta(first);
  let listings = extractQuicksiteListings(first, cfg.baseUrl);
  const notes = [];
  for (let page = 2; page <= Math.min(meta.pageCount, 10) && meta.node; page++) {
    try {
      listings.push(...extractQuicksiteListings(fetchCacyHtml(`${cfg.baseUrl}/qsPortal/Ajax/get.asp?Ajax=getnode&NoLimitPage=1&N=${meta.node}&page=${page}&${query}`, 20000), cfg.baseUrl));
    } catch (e) { notes.push(`page ${page}: ${e.message}`); }
  }
  listings = uniqBy(listings, l => l.id).filter(l => !LUCENS_SKIP.test(l.title));
  const details = await fetchDetailsBatched(listings, { parse: html => parseQuicksiteDetail(html), fallback: () => ({}), label: 'lucens' });
  const todayIso = today.toISOString().slice(0, 10);
  const events = listings.map((l, i) => lucensEventFromListing(l, details[i] || {}, today))
    .filter(e => e && ((e.endDate || e.startDate) || '').slice(0, 10) >= todayIso);
  return { events: uniqBy(events, e => e.id), note: [`${listings.length} fiches, ${events.length} à venir`, ...notes].join(' ; ') };
}

// ---------------------------------------------------------------------------
// Romainmôtier-Envy — commune agenda (WordPress accordion, TASK-204)
// ---------------------------------------------------------------------------
const ROMAINMOTIER_SKIP = /bureau communal|ferm[ée]|a[îi]n[ée]s|conseil (?:g[ée]n[ée]ral|communal)|enqu[êe]te publique|d[ée]chet|assembl[ée]e (?:g[ée]n[ée]rale|communale)/i;

function romainmotierDate(text) {
  const m = clean(text).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

function extractRomainmotierListings(html, baseUrl = SOURCES.romainmotier.baseUrl) {
  const $ = cheerio.load(html);
  const out = [];
  $('ul.accordion > li.item, li.item[id^="post-"]').each((_, el) => {
    const li = $(el);
    const id = (li.attr('id') || '').replace(/^post-/, '');
    const dateText = clean(li.find('.postmetadata .date').first().text());
    const dates = [...dateText.matchAll(/\d{1,2}\.\d{1,2}\.\d{4}/g)].map(m => romainmotierDate(m[0]));
    const h4 = li.find('h4').first().clone();
    const city = clean(h4.find('.city').text());
    h4.find('.city, .icon').remove();
    const title = clean(h4.text());
    const body = li.find('.dropdown').first().clone();
    body.find('script, style, img, a.button').remove();
    const description = clean(body.text()).replace(/\b(?:Articles|Télécharger)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!id || !title || !dates[0]) return;
    out.push({
      id, title, city, description,
      startDate: dates[0],
      endDate: dates[1] && dates[1] > dates[0] ? dates[1] : null,
      url: `${baseUrl}/actualite-manifestations/agenda/#post-${id}`
    });
  });
  return uniqBy(out, l => l.id);
}

function romainmotierEventFromListing(l, today = new Date()) {
  if (ROMAINMOTIER_SKIP.test(l.title)) return null;
  // Description of PDF-only invitations ("Invitation_xxx Télécharger") carries no information.
  const desc = /^[\w-]+\s*$/.test(l.description) ? '' : l.description;
  const hay = `${l.title} ${desc}`;
  // Time only for single-day events: multi-day items (Sonnailles) list per-day hours in the text.
  const startDate = l.endDate ? l.startDate : isoDate(l.startDate, desc);
  const todayIso = today.toISOString().slice(0, 10);
  if (((l.endDate || l.startDate) || '') < todayIso) return null;
  let priceText = '';
  if (/gratuit|entr[ée]e libre|offerts? par la commune/i.test(hay)) priceText = /sapins?/i.test(hay) ? 'Gratuit (offert par la Commune)' : 'Entrée libre';
  else if (/entr[ée]es? payantes?/i.test(hay)) priceText = 'Entrée payante (tarif non publié)';
  else {
    const chf = hay.match(/(?:CHF|Fr\.?)\s*\d+(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?\s*(?:CHF|francs?)/i);
    if (chf) priceText = clean(chf[0]);
  }
  const familyHint = /enfant|famille|jouet|tous publics?|destin[ée]e? [àa] tous|sapin|foire populaire|animations?/i.test(hay);
  const age = parseAge('', familyHint ? `${hay} tout public famille` : hay);
  const placeMatch = desc.match(/\b(?:sur la place du Bourg|place du Bourg|Abbatiale|Champbaillard|Grande salle[^.,;]*|salle (?:villageoise|polyvalente)[^.,;]*)/i);
  const place = placeMatch ? clean(placeMatch[0]).replace(/^sur la /i, '').replace(/^(?:à|a) /i, '').replace(/^place du Bourg/i, 'Place du Bourg') : 'Romainmôtier-Envy';
  return normalizeEvent({
    source: 'romainmotier',
    title: l.title.replace(/\s+/g, ' ').trim(),
    startDate,
    endDate: l.endDate || null,
    locationName: place,
    locationText: place === 'Romainmôtier-Envy' ? 'Romainmôtier-Envy, 1323 Romainmôtier-Envy' : `${place}, 1323 Romainmôtier-Envy`,
    city: 'Romainmôtier-Envy',
    url: l.url,
    description: desc,
    ageText: age.ageText,
    priceText,
    tags: inferTags(`${hay} village${familyHint ? ' famille' : ''}`),
    sourceProvenance: `Commune de Romainmôtier-Envy — agenda des manifestations: ${l.url}`,
    officialSources: uniqBy([l.url, SOURCES.romainmotier.url], x => x),
    evidence: clean([l.startDate, l.endDate, priceText, desc].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeRomainmotier(today = new Date()) {
  const cfg = SOURCES.romainmotier;
  let html;
  try { html = await fetchHtml(cfg.url, 20000); } catch (e) {
    return [{ source: 'romainmotier', title: 'Romainmôtier-Envy — agenda', url: cfg.url, error: e.message }];
  }
  const listings = extractRomainmotierListings(html, cfg.baseUrl);
  if (!listings.length) return [{ source: 'romainmotier', title: 'Romainmôtier-Envy — agenda', url: cfg.url, error: 'aucun li.item trouvé (markup changé ?)' }];
  const events = listings.map(l => romainmotierEventFromListing(l, today)).filter(Boolean);
  return { events: uniqBy(events, e => e.id), note: `${listings.length} items, ${events.length} à venir/retenus` };
}

// ---------------------------------------------------------------------------
// Commune d'Oron — agenda communal (Quicksite + Elasticsearch XHR, TASK-204)
// ---------------------------------------------------------------------------
const ORON_SKIP = /[àa] pr[ée]ciser|[àa] d[ée]finir|assembl[ée]e (?:g[ée]n[ée]rale|statutaire|communale)|conseil (?:g[ée]n[ée]ral|communal)|enqu[êe]te publique|d[ée]chet|^\s*$/i;
// Clubs seniors (≈ 3/4 des items de l'agenda : repas, loto, balades, conférences) : hors cible enfants/famille.
const ORON_SENIOR_ORGANIZER = /fil d['’]argent|palme d['’]or/i;
const ORON_SEARCH_PATH = '/coreapi/elasticsearch/projects/oron25/event/search';
const ORON_SEARCH_QUERY = 'q=&elasticsearchNode=18&elasticsearchPagesize=100&elasticsearchNodetype=71&elasticsearchSort=date_asc&elasticsearchView=event';

function extractOronListings(html, baseUrl = SOURCES.oron.baseUrl) {
  const $ = cheerio.load(html);
  const out = [];
  $('[data-qsedit-editnode]').each((_, el) => {
    const card = $(el);
    const id = card.attr('data-qsedit-editnode');
    const a = card.find('.card-body a[title], .card-body a').first();
    const title = clean(a.attr('title') || a.text());
    const day = Number(clean(card.find('.card-header .display-1').first().text()));
    const monthName = clean(card.find('.card-header small').first().text()).toLowerCase();
    const month = MONTHS[monthName];
    const organizer = clean(card.find('.card-body p').first().text());
    const place = clean(card.find('.card-footer').first().text());
    if (!id || !title || !day || !month) return;
    out.push({ id, title, day, month, organizer, place, url: `${baseUrl}/n${id}` });
  });
  return uniqBy(out, l => l.id);
}

// iCal all-day events: `DTSTART;VALUE=DATE:20261220` (the VTIMEZONE block also has a `DTSTART:…T…`, ignored).
function parseOronIcal(ics) {
  const start = /^DTSTART;VALUE=DATE:(\d{4})(\d{2})(\d{2})\s*$/m.exec(ics || '');
  const end = /^DTEND;VALUE=DATE:(\d{4})(\d{2})(\d{2})\s*$/m.exec(ics || '');
  return {
    startDate: start ? `${start[1]}-${start[2]}-${start[3]}` : null,
    endDate: end ? `${end[1]}-${end[2]}-${end[3]}` : null
  };
}

function parseOronTime(text) {
  const t = clean(text);
  const range = t.match(/(\d{1,2})\s*h\s*(\d{2})?\s*(?:-|–|à)\s*(\d{1,2})\s*h\s*(\d{2})?/i);
  if (range) return { start: `${range[1].padStart(2, '0')}:${range[2] || '00'}`, end: `${range[3].padStart(2, '0')}:${range[4] || '00'}` };
  const single = t.match(/(\d{1,2})\s*h\s*(\d{2})?/i);
  return single ? { start: `${single[1].padStart(2, '0')}:${single[2] || '00'}`, end: null } : { start: null, end: null };
}

function parseOronDetail(html) {
  const $ = cheerio.load(html);
  const art = $('article').first();
  const timeText = clean(art.find('i.fa-clock').first().parent().text());
  const website = art.find('a.btn[href^="http"]').first().attr('href') || '';
  const email = clean(art.find('a[href^="mailto:"]').first().text());
  const note = clean(art.find('p.border-start').first().text());
  return { timeText, ...parseOronTime(timeText), website, email, note };
}

function oronEventFromListing(l, detail = {}, today = new Date()) {
  if (ORON_SKIP.test(l.title) || ORON_SENIOR_ORGANIZER.test(l.organizer)) return null;
  const ical = detail.ical || {};
  if (!ical.startDate) return null;
  let endDay = ical.endDate && ical.endDate > ical.startDate ? ical.endDate : null;
  const startDate = !endDay && detail.start ? `${ical.startDate}T${detail.start}:00${zurichOffsetForDate(ical.startDate)}` : ical.startDate;
  const endDate = endDay || (!endDay && detail.end ? `${ical.startDate}T${detail.end}:00${zurichOffsetForDate(ical.startDate)}` : null);
  const todayIso = today.toISOString().slice(0, 10);
  if ((endDay || ical.startDate) < todayIso) return null;
  // « Village - Salle » ; « Lieu à préciser » → commune seule.
  const placeRaw = /pr[ée]ciser/i.test(l.place) ? '' : l.place;
  const [villagePart, ...rest] = placeRaw.split(/\s+-\s+/);
  const venueName = clean(rest.join(' - '));
  const village = clean(villagePart) || 'Oron';
  const city = /^(oron|palézieux|palezieux|ecoteaux|écoteaux|maracon|châtillens|chatillens|les tavernes|les thioleyres|essertes|vuibroye|oron-la-ville|oron-le-châtel)/i.test(village) ? village : (village || 'Oron');
  const locationName = venueName || village;
  const hay = `${l.title} ${l.organizer} ${detail.note || ''}`;
  let priceText = '';
  if (/gratuit|entr[ée]e libre|entr[ée]e gratuite/i.test(hay)) priceText = 'Entrée libre';
  else {
    const chf = hay.match(/(?:CHF|Fr\.?)\s*\d+(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?\s*(?:CHF|francs?)/i);
    if (chf) priceText = clean(chf[0]);
  }
  const familyHint = /enfant|famille|junior|jeunesse|conte|no[ëe]l|tous publics?/i.test(hay);
  const age = parseAge('', familyHint ? `${hay} tout public famille` : hay);
  const description = clean([l.organizer, detail.note && detail.note !== l.organizer ? detail.note : '', detail.timeText ? `Horaire : ${detail.timeText}` : '', detail.email ? `Contact : ${detail.email}` : ''].filter(Boolean).join(' — '));
  const url = detail.finalUrl || l.url;
  // « Soirée annuelle », « Concert annuel »… : titres génériques → on précise la société organisatrice.
  const baseTitle = l.title.replace(/\s+/g, ' ').trim();
  const title = l.organizer && baseTitle.split(' ').length <= 3 && !baseTitle.toLowerCase().includes(l.organizer.toLowerCase()) ? `${baseTitle} — ${l.organizer}` : baseTitle;
  return normalizeEvent({
    source: 'oron',
    title,
    startDate,
    endDate,
    locationName,
    locationText: `${locationName === village ? village : `${locationName}, ${village}`}, commune d'Oron`,
    city,
    url,
    description,
    ageText: age.ageText,
    priceText,
    tags: inferTags(`${hay} village oron jorat${familyHint ? ' famille' : ''}`),
    sourceProvenance: `Commune d'Oron — agenda des évènements: ${url}`,
    officialSources: uniqBy([url, detail.website, SOURCES.oron.url].filter(Boolean), x => x),
    evidence: clean([placeRaw, ical.startDate, detail.timeText, priceText, l.organizer].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

async function scrapeOron(today = new Date()) {
  const cfg = SOURCES.oron;
  let html;
  try { html = await fetchHtml(`${cfg.baseUrl}${ORON_SEARCH_PATH}?${ORON_SEARCH_QUERY}`, 25000); } catch (e) {
    return [{ source: 'oron', title: 'Oron — agenda', url: cfg.url, error: e.message }];
  }
  const all = extractOronListings(html, cfg.baseUrl);
  const listings = all.filter(l => !ORON_SKIP.test(l.title) && !ORON_SENIOR_ORGANIZER.test(l.organizer));
  if (!listings.length) return [{ source: 'oron', title: 'Oron — agenda', url: cfg.url, error: 'API Elasticsearch sans carte (paramètres ou markup changés ?)' }];
  // One call per event: detail page (time, site) + iCal (the only place carrying the year).
  const fetchPage = async url => {
    const id = (url.match(/\/n(\d+)$/i) || [])[1];
    const [page, ics] = await Promise.all([
      fetchHtml(url, 20000),
      fetchHtml(`${cfg.baseUrl}/coreapi/events/ical/${id}/x`, 20000)
    ]);
    return { page, ics };
  };
  const details = await fetchDetailsBatched(listings, {
    parse: ({ page, ics }) => ({ ...parseOronDetail(page), ical: parseOronIcal(ics) }),
    fallback: () => ({}), label: 'oron', fetchPage
  });
  const events = listings.map((l, i) => oronEventFromListing(l, details[i] || {}, today)).filter(Boolean);
  return { events: uniqBy(events, e => e.id), note: `${all.length} cartes, ${all.length - listings.length} écartées (clubs seniors/placeholders), ${events.length} à venir/retenus` };
}

// ---------------------------------------------------------------------------
// EXPLORiT — centre de loisirs / sciences pour enfants (Y-Parc, Yverdon-les-Bains)
// ---------------------------------------------------------------------------
const EXPLORIT_VENUE = 'EXPLORiT (Kindercity / Sciencity / Cinestudio)';
const EXPLORIT_ADDRESS = 'EXPLORiT, Y-Parc, Avenue des Découvertes 1, 1400 Yverdon-les-Bains';

function exploritIsoDate(day, monthName, year) {
  const month = MONTHS[String(monthName || '').toLowerCase().replace(/\.$/, '')];
  if (!month || !year) return null;
  return `${year}-${month}-${String(day).padStart(2, '0')}`;
}

// Parse the Ticketack card date line, e.g. « Le 13 décembre 2026 10:00 »,
// « Du 3 décembre 2026 20:30 » (first session of a series) or
// « Du 3 au 5 décembre 2026 20:30 ». Returns { startDate, endDate } (DST-aware ISO).
function parseExploritDateLine(line) {
  const t = clean(line);
  const timeM = t.match(/(\d{1,2})\s*[:h]\s*(\d{2})/);
  const time = timeM ? `${timeM[1]}:${timeM[2]}` : '';
  const range = t.match(new RegExp(`du\\s+(\\d{1,2})(?:er)?\\s*(${MONTH_RE})?\\.?\\s*(\\d{4})?\\s+au\\s+(\\d{1,2})(?:er)?\\s+(${MONTH_RE})\\.?\\s+(\\d{4})`, 'i'));
  if (range) {
    const endYear = range[6];
    const startMonth = range[2] || range[5];
    let startYear = range[3] || endYear;
    if (!range[3] && MONTHS[startMonth.toLowerCase()] > MONTHS[range[5].toLowerCase()]) startYear = String(Number(endYear) - 1);
    const s = exploritIsoDate(range[1], startMonth, startYear);
    const e = exploritIsoDate(range[4], range[5], endYear);
    if (s && e) return { startDate: isoDateZurich(s, time), endDate: e === s ? null : e };
  }
  const single = t.match(new RegExp(`(\\d{1,2})(?:er)?\\s+(${MONTH_RE})\\.?\\s+(\\d{4})`, 'i'));
  if (!single) return null;
  const d = exploritIsoDate(single[1], single[2], single[3]);
  return d ? { startDate: isoDateZurich(d, time), endDate: null } : null;
}

// Listing: Ticketack cards `.tkt_program_event` (the page renders each card several times
// for the responsive carousels, so dedupe by detail URL).
function extractExploritListings(html) {
  const $ = cheerio.load(html);
  const items = [];
  $('.tkt_program_event').each((_, el) => {
    const $c = $(el);
    const url = ($c.find('a.link[href*="/events/"]').attr('href') || $c.find('a[href*="/events/"]').attr('href') || '').split('#')[0];
    const title = clean($c.find('.title').first().text());
    const dateLine = clean($c.find('.date').first().text());
    const teaser = clean($c.find('.free-text-1 .text').first().text());
    if (!url || !title || !dateLine) return;
    items.push({ url, title, dateLine, teaser, kind: clean($c.attr('data-type') || '') });
  });
  return uniqBy(items, x => x.url);
}

// Detail page: `.synopsis .text` carries the full description (times, programme, tarifs).
function parseExploritDetail(html) {
  const $ = cheerio.load(html);
  // Block elements are glued together by .text() (« discrétion.Espace enfants ») → add spaces.
  $('.synopsis br').replaceWith(' ');
  $('.synopsis p, .synopsis li, .synopsis div, .synopsis h1, .synopsis h2, .synopsis h3, .synopsis h4').each((_, el) => { $(el).append(' '); });
  const description = clean($('.synopsis .text').first().text() || $('.synopsis').first().text());
  let priceText = '';
  const tarifs = description.match(/Tarifs?\s*:\s*([^.]{3,160}?)(?=\s+(?:Conditions|Menu|Animations)|\.\s|$)/i);
  if (tarifs) priceText = clean(tarifs[1]);
  else if (/entr[ée]e libre|gratuit(?!\s+en dessous)/i.test(description)) priceText = 'Gratuit';
  const range = description.match(/de\s+(\d{1,2})\s*h\s*(\d{2})?\s+[àa]\s+(\d{1,2})\s*h\s*(\d{2})?/i);
  const endTime = range ? `${range[3]}:${range[4] || '00'}` : '';
  const startTime = range ? `${range[1]}:${range[2] || '00'}` : '';
  return { description, priceText, startTime, endTime };
}

function exploritEventFromListing(l, detail = {}) {
  const parsed = parseExploritDateLine(l.dateLine) || {};
  let startDate = parsed.startDate || null;
  let endDate = parsed.endDate || null;
  // « de 10h à 18h » : the card shows the opening time only; add the closing time when the
  // description announces a same-day range starting at the card's hour.
  if (startDate && !endDate && detail.endTime && /T/.test(startDate)) {
    const startHour = Number(startDate.slice(11, 13));
    if (startHour === Number((detail.startTime || '').split(':')[0])) endDate = isoDateZurich(startDate.slice(0, 10), detail.endTime);
  }
  const desc = clean(detail.description || l.teaser || l.title);
  const hay = `${l.title} ${l.teaser} ${desc}`;
  const kidsHint = /famille|enfant|kindercity|junior|jeune public/i.test(hay);
  const age = parseAge('', kidsHint ? `${hay} famille` : hay);
  return normalizeEvent({
    source: 'explorit',
    title: l.title,
    startDate,
    endDate,
    locationName: EXPLORIT_VENUE,
    locationText: EXPLORIT_ADDRESS,
    city: 'Yverdon-les-Bains',
    url: l.url,
    description: desc,
    ageText: age.ageText,
    priceText: detail.priceText || '',
    tags: inferTags(`${hay} explorit yverdon-les-bains centre de loisirs${kidsHint ? ' famille enfants' : ''}`),
    sourceProvenance: `EXPLORiT Yverdon — événements (Ticketack): ${l.url}`,
    officialSources: uniqBy([l.url, SOURCES.explorit.url], x => x),
    evidence: clean([l.dateLine, detail.priceText, desc].filter(Boolean).join(' | ')).slice(0, 1200)
  });
}

// Camps de vacances du Kids Club (4–12 ans) : la page publie, en texte libre, les périodes
// de l'année (« Relâches : du lundi 8 au 12 février 2027 », « Pâques : du lundi 29 mars au
// vendredi 9 avril 2027 », « Eté : … », « Automne : … »), les prix et les horaires.
const WEEKDAY_RE = '(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)';
function parseExploritCampPeriods(text) {
  const t = clean(text);
  const section = (t.match(/Dates des camps\s*:?([\s\S]*?)(?:Dates du prochain camp|Prix\s*:)/i) || [])[1] || '';
  const periods = [];
  const re = new RegExp(`([A-Za-zÀ-ÿ'’ ]{2,20}?)\\s*:\\s*du\\s+(?:${WEEKDAY_RE}\\s+)?(\\d{1,2})(?:er)?\\s*(${MONTH_RE})?\\s+au\\s+(?:${WEEKDAY_RE}\\s+)?(\\d{1,2})(?:er)?\\s+(${MONTH_RE})\\s+(\\d{4})`, 'gi');
  let m;
  while ((m = re.exec(section))) {
    const endYear = m[6];
    const startMonth = m[3] || m[5];
    const startYear = MONTHS[startMonth.toLowerCase()] > MONTHS[m[5].toLowerCase()] ? String(Number(endYear) - 1) : endYear;
    const startDate = exploritIsoDate(m[2], startMonth, startYear);
    const endDate = exploritIsoDate(m[4], m[5], endYear);
    if (!startDate || !endDate) continue;
    const label = clean(m[1]).replace(/^(?:et|puis)\s+/i, '').replace(/^Rel[âa]ches?$/i, 'Relâches scolaires').replace(/^Et[ée]$/i, 'Été');
    periods.push({ label, startDate, endDate });
  }
  const nextM = t.match(/Dates du prochain camp\s*:?\s*du\s+(?:\w+\s+)?(\d{1,2})/i);
  const priceDay = (t.match(/(\d{2,3})\.?-?\s*par jour/i) || [])[1];
  const priceWeek = (t.match(/(\d{2,3})\.?-?\s*pour la semaine compl[èe]te/i) || [])[1];
  const sibling = (t.match(/(\d{1,2})\s*%\s*de r[ée]duction pour la fra[tn]erie/i) || [])[1];
  const ageM = t.match(/enfants de\s+(\d{1,2})\s*[àa]\s*(\d{1,2})\s*ans/i);
  const hoursM = t.match(/Accueil entre\s+(\d{1,2}h\d{0,2})\s+et\s+(\d{1,2}h\d{0,2})\s+D[ée]part entre\s+(\d{1,2}h\d{0,2})\s+[àa]\s+(\d{1,2}h\d{0,2})/i);
  return {
    periods,
    price: priceDay ? `CHF ${priceDay}.–/jour${priceWeek ? ` · CHF ${priceWeek}.– la semaine (5 jours)` : ''}${sibling ? ` · −${sibling} % fratrie` : ''}` : '',
    ageMin: ageM ? Number(ageM[1]) : 4,
    ageMax: ageM ? Number(ageM[2]) : 12,
    hours: hoursM ? `accueil ${hoursM[1]}–${hoursM[2]}, départ ${hoursM[3]}–${hoursM[4]}` : '',
    nextCampStartDay: nextM ? Number(nextM[1]) : null
  };
}

function exploritCampEvents(info, campUrl, today = new Date()) {
  const todayIso = today.toISOString().slice(0, 10);
  return info.periods
    .filter(p => p.endDate >= todayIso)
    .map((p) => {
      const title = `Camp de vacances EXPLORiT Kids Club — ${p.label} ${p.startDate.slice(0, 4)}`;
      const desc = `Camp de vacances pour enfants de ${info.ageMin} à ${info.ageMax} ans à EXPLORiT (Y-Parc, Yverdon-les-Bains) : activités encadrées, ateliers créatifs, jeux, film au cinéma, accès gratuit à Kindercity et Sciencity, repas de midi et goûter inclus${info.hours ? `; ${info.hours}` : ''}. Inscription par jour ou à la semaine.`;
      return normalizeEvent({
        source: 'explorit',
        title,
        startDate: p.startDate,
        endDate: p.endDate === p.startDate ? null : p.endDate,
        locationName: EXPLORIT_VENUE,
        locationText: EXPLORIT_ADDRESS,
        city: 'Yverdon-les-Bains',
        url: `${campUrl}#camp-${p.startDate}`,
        description: desc,
        ageText: `${info.ageMin}-${info.ageMax} ans`,
        priceText: info.price,
        tags: inferTags(`${title} ${desc} camp vacances enfants atelier explorit famille`),
        sourceProvenance: `EXPLORiT Yverdon — camps de vacances Kids Club: ${campUrl}`,
        officialSources: [campUrl, SOURCES.explorit.url],
        evidence: clean(`${p.label} du ${p.startDate} au ${p.endDate} | ${info.price} | ${info.hours} | ${info.ageMin}-${info.ageMax} ans`).slice(0, 1200)
      });
    });
}

async function scrapeExplorit() {
  const cfg = SOURCES.explorit;
  const events = [];
  const notes = [];
  const errors = [];
  try {
    const listings = extractExploritListings(await fetchHtml(cfg.url, 20000));
    const details = await fetchDetailsBatched(listings, { parse: html => parseExploritDetail(html), fallback: () => ({}), label: 'explorit' });
    const todayIso = new Date().toISOString().slice(0, 10);
    const ev = listings.map((l, i) => exploritEventFromListing(l, details[i] || {}))
      .filter(e => e.startDate && ((e.endDate || e.startDate) || '').slice(0, 10) >= todayIso);
    events.push(...ev);
    notes.push(`${listings.length} fiches événement, ${ev.length} à venir`);
  } catch (e) { errors.push(`événements: ${e.message}`); }
  try {
    const $ = cheerio.load(await fetchHtml(cfg.campsUrl, 20000));
    $('script, style, nav, header, footer').remove();
    const info = parseExploritCampPeriods($('body').text());
    const ev = exploritCampEvents(info, cfg.campsUrl);
    events.push(...ev);
    notes.push(`camps: ${info.periods.length} périodes publiées, ${ev.length} à venir`);
    if (!info.periods.length) errors.push('camps: aucune période « Dates des camps » trouvée (markup changé ?)');
  } catch (e) { errors.push(`camps: ${e.message}`); }
  if (!events.length && errors.length) return [{ source: 'explorit', title: 'EXPLORiT Yverdon', url: cfg.url, error: errors.join(' ; ') }];
  return { events: uniqBy(events, e => e.id), note: [...notes, ...errors].join(' ; ') };
}

function eventReviewQueueMarkdown(queue) {
  if (!queue.events.length) return '# Event review queue\n\nNo shortlisted recommendations.\n';
  return '# Event review queue — mandatory before final send\n\n'
    + 'Run one dedicated isolated session per event. The final Telegram summary must not be sent from `telegram-summary.txt`; it is only a draft until these reviews exist and are consolidated.\n\n'
    + queue.events.map((e, i) => `${i+1}. **${e.title}**\n`
      + `   - id: \`${e.id}\`\n`
      + `   - url: ${e.url}\n`
      + `   - date: ${e.startDate || 'à vérifier'}\n`
      + `   - place: ${e.location || 'à vérifier'}\n`
      + `   - scraper score: ${e.score}/100 — ${e.label}\n`
      + `   - caveats: ${(e.caveats || []).join('; ') || 'aucun'}\n`
      + `   - artifact required: \`event-reviews/${e.id}.md\`\n`).join('\n');
}

function sourceTrustPriority(e) {
  if (e.source !== 'manualJohan') return 0;
  if ((e.officialSources || []).length && ['confirmed', 'verified'].includes(e.confidenceStatus || e.status)) return 1;
  if (['confirmed', 'verified'].includes(e.confidenceStatus || e.status)) return 2;
  return 9;
}

function canonicalRecommendationPool(events) {
  return uniqBy([...events].sort((a, b) => sourceTrustPriority(a) - sourceTrustPriority(b)), recommendationKey);
}

// Per-source wall-clock guard. Individual fetches already abort at 15-30s, but a
// stalled DNS/body-read or a paginating source can still block collectAll
// indefinitely (root cause of the 2026-06-25 silent collection hang: no artifact
// produced). withTimeout rejects loudly so one bad source is logged as an error
// and the run continues with the remaining sources.
// Kept at 90s (TASK-228): with parallel collection a slow source no longer
// blocks the others, so the guard's only job is to cut a truly hung source. A
// few legitimate sources (yverdon ~45s after batch widening, emoi ~50s) need
// more than 60s under concurrent load, so 90s avoids cutting real coverage while
// still bounding the worst case.
const SOURCE_TIMEOUT_MS = 90000;
// How many sources fetch concurrently. Sources mostly hit distinct hosts, so
// bounded parallelism turns the full pass from sum-of-durations into roughly the
// slowest cluster. Kept at 4 (TASK-228): each scraper also fans out its own
// internal detail fetches (batches of ~8), so a higher source-level concurrency
// saturated the connection pool and made heavy sources like grandson/yverdon
// abort mid-fetch. 4 stays comfortably under the 5-min target while leaving each
// source enough network headroom to finish.
const SOURCE_CONCURRENCY = 4;
function withTimeout(promise, ms, label) {
  let timer;
  const guard = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`source timed out after ${Math.round(ms / 1000)}s (wall-clock guard)`)), ms);
  });
  return Promise.race([promise, guard]).finally(() => clearTimeout(timer));
}

async function collectAll() {
  // Local Johan/manual sources are intentionally listed first: they are durable,
  // fast, and should remain visible even when a slow external source delays the
  // wider collection. Recommendation dedupe still prefers official web sources
  // over manual duplicates via canonicalRecommendationPool().
  const sources = Object.entries({ manualJohan: loadManualJohanEvents, prioritizedTheatreCandidates: loadPrioritizedSourceCandidates, grandson: scrapeGrandson, yverdon: scrapeYverdon, ovv: scrapeOvv, emoi: scrapeEmoi, yverdonVille: scrapeYverdonVille, infomaniakYverdon: scrapeInfomaniakYverdon, agendaCh: scrapeAgendaCh, laDerivee: scrapeLaDerivee, orbe: scrapeOrbe, vallorbe: scrapeVallorbe, sainteCroix: scrapeSainteCroix, champvent: scrapeChampvent, echallens: scrapeEchallens, echallensTourisme: scrapeEchallensTourisme, avenches: scrapeAvenches, valleeDeJoux: scrapeValleeDeJoux, fribourgTerroir: scrapeFribourgTerroir, payerne: scrapePayerne, vullyLesLacs: scrapeVully, murtenMorat: scrapeMurtenMorat, chavornay: scrapeChavornay, laSauge: scrapeLaSauge, parcJuraVaudois: scrapeParcJuraVaudois, champPittet: scrapeChampPittet, buskers: scrapeBuskers, neuchatelStreetFood: scrapeNeuchatelStreetFood, castrum: scrapeCastrum, j3l: scrapeJ3l, grandsonChateau: scrapeGrandsonChateau, maisonAilleurs: scrapeMaisonAilleurs, latenium: scrapeLatenium, museeYverdon: scrapeMuseeYverdon, bibliothequeYverdon: scrapeBibliothequeYverdon, tempsLibre: scrapeTempsLibre, theatreDuPassage: scrapeTheatreDuPassage, lePommier: scrapeLePommier, theatreBennoBesson: scrapeTheatreBennoBesson, echandole: scrapeEchandole, leProgrammeVaudKids: scrapeLeProgrammeVaudKids, sunsetJazz: scrapeSunsetJazz, chateauLaSarraz: scrapeChateauLaSarraz, pomy: scrapePomy, chamblon: scrapeChamblon, mathod: scrapeMathod, cossonay: scrapeCossonay, fontaines: scrapeFontaines, valDeTravers: scrapeValDeTravers, vaudfamille: scrapeVaudfamille, cacy: scrapeCacy, laMarive: scrapeLaMarive, vaudTourisme: scrapeVaudTourisme, terreNature: scrapeTerreNature, neuchatelVinsTerroir: scrapeNeuchatelVinsTerroir, lanterneMagique: scrapeLanterneMagique, lucens: scrapeLucens, explorit: scrapeExplorit, romainmotier: scrapeRomainmotier, oron: scrapeOron });

  // Run sources with bounded concurrency so one slow/hanging source no longer
  // blocks the rest (root fix for the run overrunning the daily window — TASK-228).
  // Results are written back by index so the flattened event order stays
  // deterministic and manual-first, keeping uniqBy() dedupe preference stable
  // regardless of completion order.
  const perSource = new Array(sources.length);
  const sourceLogs = new Array(sources.length);
  let cursor = 0;
  async function worker() {
    while (cursor < sources.length) {
      const idx = cursor++;
      const [source, fn] = sources[idx];
      const started = new Date().toISOString();
      try {
        const result = await withTimeout(fn(), SOURCE_TIMEOUT_MS, source);
        const items = Array.isArray(result) ? result : (result.events || []);
        perSource[idx] = items;
        sourceLogs[idx] = {
          source,
          status: 'ok',
          fetchedAt: started,
          count: items.length,
          ...(result && !Array.isArray(result) && result.note ? { note: result.note } : {}),
          ...(result && !Array.isArray(result) && result.diagnostics ? { diagnostics: result.diagnostics } : {})
        };
        console.log(`[OK] ${source}: ${items.length} events${result && !Array.isArray(result) && result.note ? ` — ${result.note}` : ''}`);
      } catch (e) {
        perSource[idx] = [];
        sourceLogs[idx] = { source, status: 'error', fetchedAt: started, error: e.message };
        console.log(`[ERR] ${source}: ${e.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(SOURCE_CONCURRENCY, sources.length) }, worker));

  const out = perSource.flat();
  return { events: uniqBy(out, e => e.id || `${e.url}|${e.title}`), sourceLogs };
}

async function runFixtureTests() {
  const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-corpus/events-fixtures.json'), 'utf8')).fixtures;
  const window = { start: '2026-05-23', endExclusive: '2026-05-25' };
  for (const f of fixtures) {
    const e = normalizeEvent(f.input);
    const reason = rejectionReason(e, window);
    const scored = scoreEvent(e, window);
    if (f.expected.recommendable) assert(!reason && scored.total >= 60, `${f.name} should be recommendable: ${reason} ${scored.total}`);
    else assert(reason || scored.total < 60, `${f.name} should be rejected/low score`);
    if (f.expected.reject_reason) assert(reason, `${f.name} expected a rejection reason`);
    if (f.expected.primary_tags) for (const tag of f.expected.primary_tags) assert(e.tags.includes(tag), `${f.name} missing tag ${tag}; got ${e.tags}`);
    assert(typeof scored.components.ageFitAndy === 'number', `${f.name} missing Andy age component`);
    assert(typeof scored.components.ageFitLennon === 'number', `${f.name} missing Lennon age component`);
    assert(scored.details && scored.reasons && scored.caveats, `${f.name} missing transparent scoring details`);
    if (f.name === 'daisy_cosy_secondary_option') assert.strictEqual(scored.label, 'option secondaire');
    if (f.name === 'age_mismatch_event') assert.strictEqual(reason, 'age_mismatch');
    if (f.name === 'navigation_false_positive') assert(/navigation|non_event|missing_date/.test(reason), `${f.name} wrong rejection reason ${reason}`);
  }
  assert.strictEqual(parseFrenchDate('SAMEDI 23 mai 2026'), '2026-05-23');
  assert.strictEqual(parseFrenchDate('MARDI 05 MAI 2026'), '2026-05-05');
  assert.strictEqual(parseFrenchDate('3 Oct 2026'), '2026-10-03');
  assert.deepStrictEqual(parseInfomaniakDateRange('Du vendredi 22 au samedi 23 mai', 2026), { startDate: '2026-05-22', endDate: '2026-05-23' });
  assert.strictEqual(parseInfomaniakDateRange('Dimanche 24 mai - 13h30', 2026).startDate, '2026-05-24T13:30:00+02:00');
  const agendaProbe = extractAgendaChProfiles('<html><head><title>Coach sportif à Yverdon-les-bains – Séances et disponibilités</title></head><body><a href="/fr/s/sport/yverdon/kalambay-training-sarl-Er757Rvn">Kalambay Training Sàrl</a><p>Prenez rendez-vous en ligne avec un thérapeute ou un coach. Disponibilités et séances.</p></body></html>');
  assert.strictEqual(agendaProbe.profileLinks.length, 1);
  assert(agendaProbe.appointmentSignals >= 2, 'agenda.ch probe should detect appointment-directory signals');
  assert.strictEqual(agendaProbe.eventSignals, false);
  assert.strictEqual(extractLaDeriveeApiToken('Authorization:"Bearer "+String("abc123")'), 'abc123');
  const laDerivee = parseLaDeriveeEvent({ id: 1, date_start: '2026-06-06', date_end: '2026-06-06', title: 'Marché des artisan.ne.s', subtitle: 'Animation', slug: 'marche-des-artisan-ne-s', time_start: '14:00:00.000', teaser: '<p>marché artisanal, stands de nourriture, henné, animations et performances</p>', tags: [{ name: 'Animation' }], partners: [{ title: 'CULMINA' }], buttons: [] });
  assert.strictEqual(laDerivee.source, 'la-derivee');
  assert.strictEqual(laDerivee.startDate, '2026-06-06T14:00:00+02:00');
  assert.strictEqual(laDerivee.city, 'Yverdon-les-Bains');
  assert(laDerivee.tags.includes('outdoor') && laDerivee.priceText.includes('Gratuit'), 'La Dérivée fixture should keep taste/price evidence');
  const yverdonRecurring = parseYverdonDetail('<h1>Marchés d’été ArtYsans Yverdon 2026</h1><div class="jet-listing-dynamic-field__content">9 Mai 2026</div><div class="jet-listing-dynamic-field__content">- 3 Oct 2026</div><div class="elementor-widget-text-editor">Marchés artisanaux</div><div class="elementor-widget-text-editor">De 8h à 13h30. Dates 2026 : – Samedi 9 mai – Samedi 6 juin – Samedi 3 octobre</div><div class="elementor-widget-text-editor">Association ArtYsans Yverdon</div><div class="elementor-widget-text-editor">Centre ville</div><div class="elementor-widget-text-editor">1400</div><div class="elementor-widget-text-editor">Yverdon-les-Bains</div>', 'https://yverdonlesbainsregion.ch/evenement/marches-dete-artysans-yverdon-2026/');
  assert.strictEqual(yverdonRecurring.length, 3);
  assert.strictEqual(yverdonRecurring[1].startDate, '2026-06-06T08:00:00+02:00');
  assert.strictEqual(yverdonRecurring[1].locationText, 'Association ArtYsans Yverdon, Centre ville, 1400, Yverdon-les-Bains');
  const grandsonOccurrences = extractGrandsonCalendarOccurrences('<table class="agenda"><tr><td>Lundi</td><td>Mardi</td></tr><tr><td>8</td><td>9</td></tr><tr class="cal-texte"><td><span class="cal"><a href="/agenda/fete/">&gt; Fête familiale</a></span></td><td class="gris"><a href="/agenda/passe/">&gt; Passé</a></td></tr></table>', 'https://www.grandson.ch/vie-locale/agenda-des-manifestations/?mois=6&annee=2026');
  assert.deepStrictEqual(grandsonOccurrences, [{ title: 'Fête familiale', url: 'https://www.grandson.ch/agenda/fete/', date: '2026-06-08' }]);
  const grandsonEvent = parseGrandsonDetail('<main><div class="container"><div class="content">Fête familiale DIMANCHE 14 JUIN 2026 Jeux et buvette pour enfants Organisation Association Grandson Lieu Salle des Quais Rue Basse Horaires 13h-17h Prix Gratuit Contact info@example.ch Retour</div></div></main>', { title: 'Fête familiale', url: 'https://www.grandson.ch/agenda/fete/', date: '2026-06-15' });
  assert.strictEqual(grandsonEvent.startDate, '2026-06-15T13:00:00+02:00');
  assert.strictEqual(isoDate('2026-12-05', 'Dès 18h30'), '2026-12-05T18:30:00+01:00', 'isoDate should use winter offset in December');
  assert.strictEqual(isoDate('2026-07-05', 'Dès 18h30'), '2026-07-05T18:30:00+02:00', 'isoDate should use summer offset in July');
  assert.strictEqual(isoDate('2027-03-27', '20h'), '2027-03-27T20:00:00+01:00', 'isoDate: day before DST switch is still winter');
  assert.strictEqual(isoDate('2027-03-28', '20h'), '2027-03-28T20:00:00+02:00', 'isoDate: DST switch day is summer');
  assert.strictEqual(laDeriveeDateTime('2026-12-05', '19:00'), '2026-12-05T19:00:00+01:00', 'La Dérivée winter offset');
  assert.strictEqual(normalizeTempsLibreDateTime('2026-11-20 18:00:00'), '2026-11-20T18:00:00+01:00', 'TempsLibre winter offset');
  assert.strictEqual(grandsonEvent.priceText, 'Gratuit');
  assert.strictEqual(grandsonEvent.locationName, 'Association Grandson');
  const orbeEvent = parseOrbeEvent({ properties: { id: 32442, title: "T'as où les jeux", starts_at: '2026-06-10T18:30:00+02:00', ends_at: '2026-06-10T23:00:00+02:00', location_details: 'Hessel Espace Culturel, Rue Davall 3, 1350 Orbe', summary: 'Jeux de sociétés à disposition', pricing: '0.-', schedule: 'Dès 18h30', publics: 'Familles', genre_evenement: 'Culture', organizer_name: 'Association Hessel Espace Culturel' } });
  assert.strictEqual(orbeEvent.source, 'orbe');
  assert.strictEqual(orbeEvent.city, 'Orbe');
  assert.strictEqual(orbeEvent.startDate, '2026-06-10T18:30:00+02:00');
  assert.strictEqual(orbeEvent.priceText, '0.-');
  assert.strictEqual(orbeEvent.ageText, 'Familles');
  assert(orbeEvent.url.includes('#/event/32442'), 'Orbe event should keep stable agenda event URL');
  const vallorbeFixtureEntities = JSON.stringify({ data: [{ id: '7564447', name: '<a href="/_rte/anlass/7564447">Séance du Conseil communal</a>', _datumVon: '2026-08-31', _datumBis: '2026-08-31', _ort: 'Vallorbe', lokalitaet: 'Grande salle', organisator: 'Commune' }] }).replace(/"/g, '&quot;');
  const vallorbeRows = extractVallorbeListings(`<table id="anlassList" data-entities="${vallorbeFixtureEntities}"></table>`);
  assert.strictEqual(vallorbeRows.length, 1);
  const vallorbeEvent = parseVallorbeDetail('<main><h1 class="contentTitle">Séance du Conseil communal</h1>31 août 2026, 18h30 - 22h00 Lieu Grande salle, 1er étage du Casino Place du Pont 3 1337 Vallorbe Contact conseil@vallorbe.ch</main>', vallorbeRows[0]);
  assert.strictEqual(vallorbeEvent.source, 'vallorbe');
  assert.strictEqual(vallorbeEvent.startDate, '2026-08-31T18:30:00+02:00');
  assert.strictEqual(vallorbeEvent.city, 'Vallorbe');
  // Fiche I-Web structurée (lead + wysiwyg + Conditions) : heure d'hiver +01:00, fin, prix, âge, pas de pollution menu.
  const vallorbeStructured = `<main><h1 class="contentTitle">Contes joyeux en musique</h1><nav>Activités en plein air Refuges &amp; cabanes</nav><div class="maincontent"><div class="icms-lead-container">Bibliothèque de Vallorbe<br>Grand-Rue 24<br>1337 Vallorbe<br>11 nov. 2026, 18h30 - 19h30</div><div class="icms-text-container"><div class="icms-wysiwyg">Spectacle avec la compagnie Contes Joyeux</div></div><address class="icms-contact-container">Bibliothèque <br>Marie Ruchonnet<br><a href="mailto:b@vallorbe.ch" class="icms-link-contact-block">b@vallorbe.ch</a><br><a class="icms-link-ext">Site web</a></address><div class="icms-desclist-container"><dl><dt>Conditions</dt><dd><div class="icms-wysiwyg">Gratuit, pour les enfants d&egrave;s 5 ans et familles, entr&eacute;e libre</div></dd></dl></div></div></main>`;
  const vallorbeWinter = parseVallorbeDetail(vallorbeStructured, { id: '7725760', title: 'Contes joyeux en musique', startDate: '2026-11-11', endDate: '2026-11-11', city: 'Vallorbe', url: 'https://www.vallorbe.ch/_rte/anlass/7725760' });
  assert.strictEqual(vallorbeWinter.startDate, '2026-11-11T18:30:00+01:00');
  assert.strictEqual(vallorbeWinter.endDate, '2026-11-11T19:30:00+01:00');
  assert.strictEqual(vallorbeWinter.priceText, 'Gratuit');
  assert.strictEqual(vallorbeWinter.ageText, 'pour les enfants dès 5 ans et familles');
  assert.ok(/Grand-Rue 24/.test(vallorbeWinter.locationText));
  assert.ok(!/plein air|Refuges|Site web/.test(vallorbeWinter.evidence), 'menu/lien externe ne doit pas polluer la preuve');
  const vallorbeMulti = parseVallorbeDetail(`<main><div class="maincontent"><div class="icms-lead-container">Juraparc SA<br>Route de la Vallée 3<br>1337 Vallorbe<br>28 nov. 2026 - 29 nov. 2026</div><div class="icms-text-container"><div class="icms-wysiwyg">Marché. Entr&eacute;e libre!</div></div></div></main>`, { id: '1', title: 'Comptoir de Noël 2026', startDate: '2026-11-28', endDate: '2026-11-29', city: 'Vallorbe', url: 'https://www.vallorbe.ch/_rte/anlass/1' });
  assert.strictEqual(vallorbeMulti.startDate, '2026-11-28');
  assert.strictEqual(vallorbeMulti.endDate, '2026-11-29');
  assert.ok(/entr[ée]e libre/i.test(vallorbeMulti.priceText));
  assert.strictEqual(parseVallorbeDateTime('11 nov. 2026, 18h30', '2026-11-11'), '2026-11-11T18:30:00+01:00');
  assert.strictEqual(parseVallorbeDateTime('', '2027-07-05'), '2027-07-05');
  assert.strictEqual(parseVallorbeEndTime('18h30 - 19h30', '2027-07-05T18:30:00+02:00', '2027-07-06'), '2027-07-06', 'multi-jour : garder la fin du listing');
  assert.strictEqual(vallorbeFallbackEvent({ title: 'X', startDate: '2026-11-11', url: 'https://www.vallorbe.ch/_rte/anlass/2', city: 'Vallorbe' }).source, 'vallorbe');
  const sainteEntities = JSON.stringify({ data: [{ id: '6986620', name: '<a href="/_rte/anlass/6986620">Cinéma Royal - Journée des Réfugié.es</a>', lokalitaet: 'Cinéma Royal', datumVon: '1781906400000', datumBis: '1781906400000', organisator: 'Cinéma Royal', hauptkategorieId: '<svg class="cms-icon cms-icon-art"></svg>' }] }).replace(/"/g, '&quot;');
  const sainteRows = extractSainteCroixListings(`<table id="anlassList" data-entities="${sainteEntities}"></table>`);
  assert.strictEqual(sainteRows.length, 1);
  assert.strictEqual(sainteRows[0].startDate, '2026-06-20');
  const sainteEvent = parseSainteCroixDetail('<main><h1>Cinéma Royal - Journée des Réfugié.es</h1>Cinéma Royal Av. de la Gare 2 1450 Sainte-Croix 20 juin 2026, 16h00 animations en entrée libre, danses, chants, exposition et plats traditionnels.</main>', sainteRows[0]);
  assert.strictEqual(sainteEvent.source, 'sainteCroix');
  assert.strictEqual(sainteEvent.city, 'Sainte-Croix');
  assert.strictEqual(sainteEvent.startDate, '2026-06-20T16:00:00+02:00');
  assert(sainteEvent.priceText.match(/entrée libre/i), 'Sainte-Croix fixture should keep free-entry evidence');
  {
    // Sainte-Croix : fenêtre glissante, année dérivée de la listing (pas codée en dur), détails en lots parallèles.
    assert.strictEqual(iwebRangeUrl('https://x.ch/evenements', { now: new Date('2026-10-26T00:00:00Z') }), 'https://x.ch/evenements?datumVon=26.10.2026&datumBis=26.10.2027');
    assert.strictEqual(parseSainteCroixDateTime('Concert 12 mars, 20h00', '2027-03-12'), '2027-03-12T20:00:00+01:00');
    let inflight = 0, maxInflight = 0, calls = 0;
    const items = Array.from({ length: 20 }, (_, i) => ({ id: String(i), title: 'E' + i, url: 'https://x.ch/evenements/' + i, startDate: '2027-01-01', locationText: 'Sainte-Croix', city: 'Sainte-Croix' }));
    const fetchPage = async url => { calls++; inflight++; maxInflight = Math.max(maxInflight, inflight); await new Promise(r => setTimeout(r, 5)); inflight--; if (url.endsWith('/3') && calls < 40 && !fetchPage.failed3) { fetchPage.failed3 = true; throw new Error('502'); } if (url.endsWith('/7')) throw new Error('500'); return '<main><h1>Détail</h1>Sainte-Croix 1 janvier 2027, 15h00</main>'; };
    const out = await fetchDetailsBatched(items, { parse: parseSainteCroixDetail, fallback: sainteCroixFallbackEvent, label: 'test', fetchPage });
    assert.strictEqual(out.length, 20);
    assert(maxInflight > 1 && maxInflight <= 8, 'Sainte-Croix details should be fetched in bounded parallel');
    assert.strictEqual(out[3].title, 'Détail', 'one retry recovers a transient 502');
    assert.strictEqual(out[7].title, 'E7', 'persistent failure falls back to listing-level event');
    const late = await fetchDetailsBatched(items, { parse: parseSainteCroixDetail, fallback: sainteCroixFallbackEvent, label: 'test', fetchPage: async () => '<main><h1>Détail</h1></main>', deadlineMs: -1 });
    assert.strictEqual(late.length, 20);
    assert(late.every((e, i) => e.title === 'E' + i), 'expired deadline returns all listing-level fallbacks');
  }
  const emoiEvent = parseEmoiEvent({ properties: { id: 30501, title: 'Sur les traces du trésor du Duc, parcours libre et concours', starts_at: '2026-06-01T00:00:00+02:00', ends_at: '2026-06-30T23:59:00+02:00', location_details: 'Grandson, 1422', summary: 'Parcours libre en famille dans le bourg.', pricing: 'Offert par la Commune', publics: ['Tous publics'], genre_evenement: ['Evénement'], website: 'https://www.grandson.ch/agenda/grandson-morat-2026-parcours-libre-concours/' } });
  assert.strictEqual(emoiEvent.source, 'emoi');
  assert.strictEqual(emoiEvent.city, 'Grandson');
  {
    // Geocity detail fetch: parallel batches, one retry, deadline returns partial results.
    const realFetch = global.fetch;
    const calls = { n: 0, inflight: 0, maxInflight: 0 };
    global.fetch = async (url) => {
      calls.n++; calls.inflight++; calls.maxInflight = Math.max(calls.maxInflight, calls.inflight);
      await new Promise(r => setTimeout(r, 20));
      calls.inflight--;
      const id = Number(String(url).split('/').pop());
      if (id === 3 && calls.n < 20 && !global.__geoRetried) { global.__geoRetried = true; return { ok: false, status: 502 }; }
      if (id === 4) return { ok: false, status: 500 };
      return { ok: true, json: async () => ({ properties: { id, title: `Evt ${id}`, starts_at: '2026-11-01T10:00:00+01:00', location_details: 'Yverdon-les-Bains' } }) };
    };
    try {
      const res = await fetchGeocityDetails([1, 2, 3, 4, 5, 6], { apiUrl: 'https://x/rest/agenda', concurrency: 3, build: raw => parseEmoiEvent({ properties: raw }) });
      assert.deepStrictEqual(res.events.map(e => e.title).sort(), ['Evt 1', 'Evt 2', 'Evt 3', 'Evt 5', 'Evt 6']);
      assert(calls.maxInflight > 1 && calls.maxInflight <= 3, 'detail fetches run in bounded parallel batches');
      assert.strictEqual(res.skipped.length, 0);
      const late = await fetchGeocityDetails([7, 8, 9, 10], { apiUrl: 'https://x/rest/agenda', concurrency: 2, deadlineMs: -1, build: raw => parseEmoiEvent({ properties: raw }) });
      assert.strictEqual(late.events.length, 0);
      assert.deepStrictEqual(late.skipped, [7, 8, 9, 10]);
    } finally { global.fetch = realFetch; delete global.__geoRetried; }
  }
  assert(/tout public|famille/i.test(emoiEvent.ageText));

  const tempsLibreListings = extractTempsLibreListings('<a class="container-link" href="/vaud/manifestations/449853-dans-la-peau-des-mangakas" title="Dans la peau des mangakas"><article><div class="exergue date"><div class="dark"><span class="day">14</span><span class="month-year">juin 2026</span></div></div><p class="categories"><strong>Ateliers</strong></p><h3>Dans la peau des mangakas</h3><p class="teaser">Atelier créatif manga</p><p class="place"><strong>Musée romain de Lausanne-Vidy</strong>, Lausanne</p><ul class="tagInfos"><li class="free">Gratuit</li></ul></article></a>', SOURCES.tempsLibre.url);
  assert.strictEqual(tempsLibreListings.length, 1);
  const tempsLibreEvent = parseTempsLibreDetail('<head><link rel="canonical" href="https://www.tempslibre.ch/vaud/manifestations/449853-dans-la-peau-des-mangakas"><script>window.dataLayer = window.dataLayer || []; window.dataLayer.push({"pageSection":"manifestations","pageCategories":["Manifestations","Ateliers"],"city":"Lausanne","canton":"vaud","public":["6 à 12 ans","Adolescents"]});</script><script type="application/ld+json">{"@context":"http://schema.org","@type":"Event","name":"Dans la peau des mangakas","description":"Atelier manga pour enfants","startDate":"2026-06-14 15:00","endDate":"2026-06-14 16:00","url":"https://www.tempslibre.ch/vaud/manifestations/449853-dans-la-peau-des-mangakas","location":{"@type":"Place","name":"Musée romain de Lausanne-Vidy","address":"Ch. du Bois-de-Vaux 24, Lausanne, CH"}}</script></head><main><h1>Dans la peau des mangakas</h1><p>Gratuit, réservation conseillée.</p></main>', tempsLibreListings[0]);
  assert.strictEqual(tempsLibreEvent.source, 'tempsLibre');
  assert.strictEqual(tempsLibreEvent.startDate, '2026-06-14T15:00:00+02:00');
  assert.strictEqual(tempsLibreEvent.city, 'Lausanne');
  assert(tempsLibreEvent.priceText.includes('Gratuit'), 'TempsLibre fixture should keep free evidence');
  const theatreRows = extractTheatreDuPassageFamilyListings('<main><p><input aria-label="Tu comprendras quand tu seras grand" type="checkbox" name="evenements_dates_id[]" value="355"> Tu comprendras quand tu seras grand - 25 octobre 2026 - 11:00</p></main>');
  assert.strictEqual(theatreRows.length, 1);
  assert.strictEqual(theatreRows[0].startDate, '2026-10-25T11:00:00+01:00');
  const theatreEvent = parseTheatreDuPassageDetail('<body>Tarif plein35.-Tarif réduit25.-Tarif enfant10.- Théâtre d’ombres Tu comprendras quand tu seras grand Date DI 25 OCT 2026 11:00, 17:00 Durée 50 min Âge Dès 6 ans Lieu Grande salle Par le Théâtre des Marionnettes de Genève Une aventure drôle et tendre.</body>', { ...theatreRows[0], url: 'https://www.theatredupassage.ch/programme/detail/162-tu-comprendras-quand-tu-seras-grand' });
  assert.strictEqual(theatreEvent.source, 'theatreDuPassage');
  assert.strictEqual(theatreEvent.city, 'Neuchâtel');
  assert.strictEqual(theatreEvent.ageText, 'Dès 6 ans');
  assert(theatreEvent.priceText.includes('Tarif enfant'), 'Théâtre du Passage fixture should keep price evidence');
  const bennoEvents = extractTheatreBennoBessonListings('<main><div id="comp-mbunoa8k__item1"><p id="comp-mbunoa8p2__item1">ME 11 NOVEMBRE</p><h2 id="comp-mbunoa8s__item1"><a href="https://www.theatrebennobesson.ch/programme-25-26/pistache">Cosimo</a></h2><p id="comp-mbunp8b8__item1">Cie L’Oiseau à Ressort</p><p id="comp-mbunoa8t2__item1">THÉÂTRE / DÈS 7 ANS</p><p id="comp-mbunqfsw__item1">Les élèves de 9-10S d’Yverdon-les-Bains verront ce spectacle avec l’école</p><div id="comp-mbuo7ime1__item1"><a href="https://www.theatrebennobesson.ch/programme-26-27/cosimo">Read All</a></div></div><div id="comp-mbyu0lxn__item2"><p id="comp-mbyu0lyi__item2">THÉÂTRE</p><h2 id="comp-mbyu0lyy__item2">La Tente</h2><p id="comp-mbyu0lz3__item2">Les filles d’Artémis</p><p id="comp-mbyu0lz52__item2">Sa 31 octobre 2026 dès 5 ans</p></div></main>');
  assert.strictEqual(bennoEvents.length, 2);
  assert.strictEqual(bennoEvents[0].startDate, '2026-11-11');
  assert.strictEqual(bennoEvents[0].ageText, 'DÈS 7 ANS');
  assert(bennoEvents[1].url.includes('#tente'), 'Benno fixture should create stable fragment URLs for unlinked cards');
  const echandoleListings = extractEchandoleListings('<section class="event-item"><a href="https://echandole.ch/spectacles/lidole-des-petites-houles/"><div class="date"><span>dim 05.10.25</span></div><h2>L’idole des petites houles</h2><div class="infos category">Comme un poisson dans l\'eau</div><div class="infos">Dès 3 ans</div></a></section>', SOURCES.echandole.url);
  assert.strictEqual(echandoleListings.length, 1);
  const echandoleEvents = parseEchandoleDetail('<main class="single-event"><h1>L’idole des petites houles</h1><p>La toute petite compagnie</p><div class="date full-event">dim 05.10.25 11:00</div><div class="date">dim 05.10.25 14:00</div><div class="infos category">Comme un poisson dans l\'eau</div><div class="infos">Dès 3 ans</div><div class="infos time">40 min</div><div class="infos">Tarif unique 15.- | CarteCulture 10.- | Passculture 5.-</div><p class="wp-block-paragraph">Campés sur leur navire de théâtre, trois marins racontent la vie d’un petit poisson.</p></main>', echandoleListings[0]);
  assert.strictEqual(echandoleEvents.length, 2);
  assert.strictEqual(echandoleEvents[0].source, 'echandole');
  assert.strictEqual(echandoleEvents[0].startDate, '2025-10-05T11:00:00+02:00');
  assert.strictEqual(echandoleEvents[0].city, 'Yverdon-les-Bains');
  assert.strictEqual(echandoleEvents[0].ageMin, 3);
  assert(echandoleEvents[0].priceText.includes('15.-'), 'Échandole fixture should keep tariff evidence');
  const leProgrammeListings = extractLeProgrammeVaudListings('<a href="https://vd.leprogramme.ch/concerts/concerts-bebe-ensemble-les-variations-musicales-14/lausanne/cpo//spectacle-enfants/" class="card card-spectacle card-horizontal has-description theme-music"><div class="card-body"><h5 class="card-title">Concerts Bébé | Ensemble Les Variations Musicales</h5><p class="card-text">Le 22 Juin 2026 à 09:30 et 10:30<br>CPO, Lausanne</p><p class="card-description">Tout public. Les Concerts Bébé ont été pensés pour les tout petits et leurs parents.</p><ul class="card-tags"><li>Musique classique</li></ul></div></a>', SOURCES.leProgrammeVaudKids.url);
  assert.strictEqual(leProgrammeListings.length, 1);
  assert.strictEqual(leProgrammeListings[0].occurrences.length, 2);
  const leProgrammeEvents = parseLeProgrammeVaudDetail('<body><h1>Concerts Bébé | Ensemble Les Variations Musicales</h1>Enfant et famille Musique classique Infos pratiques CPO, Lausanne Durée : 30 minutes 10 CHF Dates & horaires Le 22 Juin 2026 à 09:30 et 10:30 Infos pratiques CPO, Lausanne Durée : 30 minutes 10 CHF Lieu de l’événement CPO Ch. de Beau-Rivage 2 1006 Lausanne Contact cpo.ch Les Concerts Bébé ont été pensés pour les tout petits et leurs parents.</body>', leProgrammeListings[0]);
  assert.strictEqual(leProgrammeEvents.length, 2);
  assert.strictEqual(leProgrammeEvents[0].source, 'leProgrammeVaudKids');
  assert.strictEqual(leProgrammeEvents[0].startDate, '2026-06-22T09:30:00+02:00');
  assert.strictEqual(leProgrammeEvents[1].startDate, '2026-06-22T10:30:00+02:00');
  assert.strictEqual(leProgrammeEvents[0].city, 'Lausanne');
  assert(leProgrammeEvents[0].priceText.includes('10 CHF'), 'leprogramme.ch fixture should keep tariff evidence');
  const etListings = extractEchallensTourismeListings('<article class="wpgb-card wpgb-card-3 wpgb-post-2510"><div class="wpgb-block-3 date_event">27 mai au 26 juin 2026</div><div class="wpgb-block-2 lieu_event"><span>Echallens</span></div><h3><a href="https://echallens-tourisme.ch/evenement/la-halte-estivale/">La Halte Estivale</a></h3></article>', SOURCES.echallensTourisme.url);
  assert.strictEqual(etListings.length, 1);
  assert.strictEqual(etListings[0].startDate, '2026-05-27');
  assert.strictEqual(etListings[0].endDate, '2026-06-26');
  const etEvent = parseEchallensTourismeDetail('<body class="public-cible-tout-public public-cible-famille type-devenement-fete-et-festival"><div class="event-details details"><h2>La Halte Estivale</h2><h4>27 mai au 26 juin 2026</h4><div class="description"><p>Concerts, animations et stands gourmands.</p></div><div class="contact-infos"><p>Place de la Gare, 1040 Echallens</p></div><div class="cta-evenements"><a href="https://www.echallens.ch/vivre-a-echallens/manifestations/halte-estivale.html">Site web</a></div></div></body>', etListings[0]);
  {
    const r = (t, now = new Date('2026-11-23T00:00:00Z')) => parseEchallensTourismeDateRange(t, null, now);
    assert.deepStrictEqual(r('Du 2 octobre 2025 au 31 décembre 2027'), { startDate: '2025-10-02', endDate: '2027-12-31' }, 'Echallens Tourisme multi-year range must not match "25 au 31"');
    assert.deepStrictEqual(r('Du 31 décembre 2026 au 1 janvier 2027'), { startDate: '2026-12-31', endDate: '2027-01-01' }, 'Echallens Tourisme cross-year range');
    assert.deepStrictEqual(r('Du 20 au 22 novembre 2026'), { startDate: '2026-11-20', endDate: '2026-11-22' });
    assert.deepStrictEqual(r('Du 14 novembre au 6 décembre 2026'), { startDate: '2026-11-14', endDate: '2026-12-06' });
    assert.deepStrictEqual(r('Du 20 décembre au 3 janvier 2027'), { startDate: '2026-12-20', endDate: '2027-01-03' }, 'start month after end month → previous year');
    assert.deepStrictEqual(r('19 février 202720 février 2027'), { startDate: '2027-02-19', endDate: '2027-02-20' }, 'glued full dates');
    assert.deepStrictEqual(r('14 novembre 2026'), { startDate: '2026-11-14', endDate: null });
    assert.deepStrictEqual(r('1er mars 2027'), { startDate: '2027-03-01', endDate: null });
    assert.deepStrictEqual(r('15 janvier'), { startDate: '2027-01-15', endDate: null }, 'year-less date rolls to next year (no hard-coded 2026)');
    assert.deepStrictEqual(r('15 janvier', new Date('2027-01-05T00:00:00Z')), { startDate: '2027-01-15', endDate: null });
    assert.deepStrictEqual(r('Du 5 au 7 février', new Date('2026-11-23T00:00:00Z')), { startDate: '2027-02-05', endDate: '2027-02-07' });
    assert.deepStrictEqual(r('rien'), { startDate: null, endDate: null });
  }
  assert.strictEqual(etEvent.source, 'echallensTourisme');
  assert.strictEqual(etEvent.city, 'Echallens');
  assert(/famille/.test(etEvent.ageText), 'Echallens Tourisme fixture should preserve family/public evidence');
  assert(etEvent.officialSources.some(u => /echallens\.ch/.test(u)), 'Echallens Tourisme fixture should preserve official website link');
  {
    const detailHtml = '<div class="event-details details"><h2>Détail</h2><h4>27 mai au 26 juin 2026</h4><div class="description">Entrée libre</div></div>';
    const mk = n => ({ title: `Ev ${n}`, url: `https://echallens-tourisme.ch/evenement/ev-${n}/`, dateText: '27 mai au 26 juin 2026', startDate: '2026-05-27', endDate: '2026-06-26', placeText: 'Echallens' });
    const calls = {};
    let inflight = 0, maxInflight = 0;
    const fetchPage = async url => {
      calls[url] = (calls[url] || 0) + 1;
      inflight++; maxInflight = Math.max(maxInflight, inflight);
      await new Promise(r => setTimeout(r, 5));
      inflight--;
      if (/ev-2\//.test(url) && calls[url] === 1) throw new Error('HTTP 502'); // retried once, then OK
      if (/ev-3\//.test(url)) throw new Error('HTTP 500'); // always fails -> listing fallback
      return detailHtml;
    };
    const res = await fetchEchallensTourismeDetails([1, 2, 3, 4, 5, 6].map(mk), { concurrency: 3, fetchPage });
    assert.strictEqual(res.length, 6, 'every listing yields an event (detail or listing fallback)');
    assert(maxInflight > 1 && maxInflight <= 3, 'detail fetches run in bounded parallel batches');
    assert.strictEqual(calls['https://echallens-tourisme.ch/evenement/ev-2/'], 2, 'transient detail failure is retried once');
    assert(res.find(e => /ev-3/.test(e.url)).description.includes('Détails à confirmer'), 'persistent failure falls back to listing event');
    const late = await fetchEchallensTourismeDetails([1, 2, 3, 4].map(mk), { concurrency: 2, deadlineMs: -1, fetchPage: async () => { throw new Error('should not fetch'); } });
    assert.strictEqual(late.length, 4, 'past the deadline all remaining listings still become fallback events');
  }

  const neuchatelListings = extractNeuchatelVilleListings('<div class="tx-culturoscope"><div class="event event-detailed"><div class="title"><a href="/sortir-et-decouvrir/agenda/detail/la-fonzie-family-52076/38760">La Fonzie Family</a></div><div class="description">Concert gratuit au bord du lac</div><input class="period-timestamp" value="1782403200"><input class="period-uid" value="38760"><input class="event-uid" value="9000"></div></div>', SOURCES.neuchatelVille.url);
  assert.strictEqual(neuchatelListings.length, 1);
  assert.strictEqual(parseNeuchatelVilleDetail('<div class="event-detail"><h1>La Fonzie Family</h1><header><div class="dates">25 juin 2026 18:00 | Kiosk Art</div><div class="description">Concert gratuit.</div></header><div class="complementary-information"><div class="info"><span>le:&nbsp;</span><span>25.06.2026 à 18:00</span></div><div class="info">Kiosk Art</div><div class="info">Quai Ph.Godet 5 2000 Neuchâtel</div></div></div>', neuchatelListings[0]).startDate, '2026-06-25T18:00:00+02:00');
  const lePommierListings = extractLePommierListings('<div class="eventv2-grid"><a href="https://lepommier.ch/event/981-puisque-cest-comme-ca-je-vais-faire-un-opera-toute-seule" class="grid-item" data-date="1800144000"><div class="content" title="Puisque c’est comme ça je vais faire un opéra toute seule"><div class="date">Le 17 Jan.</div><div class="type">Théâtre</div></div></a></div>', SOURCES.lePommier.url);
  assert.strictEqual(lePommierListings.length, 1);
  const lePommierEvents = parseLePommierDetail('<main><h1>Puisque c’est comme ça je vais faire un opéra toute seule</h1><p>Informations Auteur / Autrice Claire Diterzi Genre Théâtre Type d\'événement Jeune public Age conseillé Dès 5 ans Durée 45 minutes Made in France Lieu Le Pommier Rue du Pommier 9 2000 Neuchâtel Billetterie Opéra Mode d’emploi (pour toute la famille) Les horaires et tarifs Dimanche 17 janvier 2027 à 10 h 30 Dimanche 17 janvier 2027 à 16 h 00 Jeune public Tarif unique : 15 CHF Abonnement de saison, découverte et jeune public : gratuit Distribution</p></main>', lePommierListings[0]);
  assert.strictEqual(lePommierEvents.length, 2);
  assert.strictEqual(lePommierEvents[0].source, 'lePommier');
  assert.strictEqual(lePommierEvents[0].startDate, '2027-01-17T10:30:00+01:00');
  assert.strictEqual(lePommierEvents[0].ageMin, 5);
  assert(lePommierEvents[0].priceText.includes('15 CHF'), 'Le Pommier fixture should keep tariff evidence');
  assert.strictEqual(avenchesDateToIso('2026/07/02'), '2026-07-02');
  const avenchesEvent = parseAvenchesEvent({ id: 4537530, title: "Marché d'été au Camping Plage Avenches", description: "Le Camping-Plage d'Avenches accueille tout l'été les étals des maraîchers et artisans de la région", url: '/fr/P119111/marche-d-ete-au-camping-plage-avenches', location: 'Avenches', categories: [{ label: 'Marché', value: 'c-159' }], types: [{ label: 'Manifestations', value: 'pc-18' }], dates: { start: '2026/07/02', end: '2026/08/15' } });
  assert.strictEqual(avenchesEvent.source, 'avenches');
  assert.strictEqual(avenchesEvent.startDate, '2026-07-02');
  assert.strictEqual(avenchesEvent.endDate, '2026-08-15');
  assert.strictEqual(avenchesEvent.city, 'Avenches');
  assert.strictEqual(avenchesEvent.url, 'https://www.avenches.ch/fr/P119111/marche-d-ete-au-camping-plage-avenches');
  assert(avenchesEvent.tags.includes('food'), 'Avenches marché fixture should infer a food/terroir tag');
  assert(avenchesEvent.officialSources.some(u => /avenches\.ch\/fr\/P119111/.test(u)), 'Avenches fixture should keep the official detail URL');
  const avenchesSingleDay = parseAvenchesEvent({ title: 'SUP Suisse Flatwater Championship 2026', description: 'Compétition', url: '/fr/P187973/sup', location: 'Morat', categories: [{ label: 'Sport', value: 'c-342' }], types: [], dates: { start: '2026/06/27', end: '2026/06/27' } });
  assert.strictEqual(avenchesSingleDay.endDate, null, 'Avenches single-day event should not duplicate start as endDate');
  assert.strictEqual(avenchesSingleDay.city, 'Morat');
  // Vallée de Joux Tourisme (same MyCity JSON shape, Lac de Joux / Jura vaudois).
  const vdjEvent = parseValleeDeJouxEvent({ id: 9552965, title: "Repas à thème à l'alpage des Amburnex", description: 'Vente directe et petite restauration', url: '/fr/P225083/repas-a-theme-a-l-alpage-des-amburnex', location: 'Le Brassus', categories: [{ label: 'Gastronomie & vin', value: 'c-15' }], dates: { start: '2026/08/13' } });
  assert.strictEqual(vdjEvent.source, 'valleeDeJoux');
  assert.strictEqual(vdjEvent.startDate, '2026-08-13');
  assert.strictEqual(vdjEvent.endDate, null, 'Vallée de Joux single-day event should not duplicate start as endDate');
  assert.strictEqual(vdjEvent.city, 'Le Brassus');
  assert.strictEqual(vdjEvent.url, 'https://www.myvalleedejoux.ch/fr/P225083/repas-a-theme-a-l-alpage-des-amburnex');
  assert.strictEqual(estimateDistanceKm(vdjEvent), 48, 'Le Brassus should resolve to its Vallée de Joux distance');
  const vdjRange = parseValleeDeJouxEvent({ title: 'Hockeyades Vallée de Joux', description: 'Tournoi', url: '/fr/P14673/hockeyades', location: 'Le Sentier', categories: [{ label: 'Sport', value: 'c-167' }], dates: { start: '2026/08/12', end: '2026/08/14' } });
  assert.strictEqual(vdjRange.endDate, '2026-08-14', 'Vallée de Joux multi-day event should keep endDate');
  assert.strictEqual(estimateDistanceKm(parseValleeDeJouxEvent({ title: 'x', url: '/fr/P1/x', location: 'Le Lieu', dates: { start: '2026/09/01' } })), 40, 'Le Lieu distance should be registered');
  // FribourgRégion / Terroir Fribourg (Broye + Lac de Morat WP REST source).
  assert.deepStrictEqual(parseFribourgHoraire('Du 10 au 26 juil. 2026'), { startDate: '2026-07-10', endDate: '2026-07-26' });
  assert.deepStrictEqual(parseFribourgHoraire('Du 8 juin au 16 août 2026'), { startDate: '2026-06-08', endDate: '2026-08-16' });
  assert.deepStrictEqual(parseFribourgHoraire('29 août 2026'), { startDate: '2026-08-29', endDate: null });
  assert.strictEqual(fribourgCity('Rendez-vous au 1585 Salavaux pour la course.', 'Région Lac de Morat'), 'Salavaux');
  assert.strictEqual(fribourgCity('Aucune adresse ici.', 'Région Lac de Morat (Morat / Vully)'), 'Région Lac de Morat (Morat / Vully)');
  const fribourgHtml = '<h1>VullyRun</h1>'
    + '<div id="description">La VullyRun, course emblématique du Vully entre villages et vignes, à 1585 Salavaux.</div>'
    + '<div id="horaires"><figure class="horaires"><div><h5>29 août 2026</h5><div><p>Samedi</p><p>15:45 - 22:00</p></div></div></figure></div>'
    + '<div id="tarifs">Prix Entrée 30.- CHF</div>'
    + '<div id="liens"><a href="https://www.vullyrun.ch/">Website</a></div>';
  const fribourgEvents = parseFribourgDetail(fribourgHtml, { link: 'https://fribourg.ch/fr/regionlacdemorat/evenements/vullyrun/', title: { rendered: 'VullyRun' }, region: [194] }, { regionLabel: 'Région Lac de Morat (Morat / Vully)' });
  assert.strictEqual(fribourgEvents.length, 1);
  assert.strictEqual(fribourgEvents[0].source, 'fribourgTerroir');
  assert.strictEqual(fribourgEvents[0].startDate, '2026-08-29T15:45:00+02:00');
  assert.strictEqual(fribourgEvents[0].city, 'Salavaux');
  assert(fribourgEvents[0].priceText.includes('30'), 'Fribourg fixture should keep tariff evidence');
  assert.strictEqual(fribourgEvents[0].url, 'https://fribourg.ch/fr/regionlacdemorat/evenements/vullyrun/');
  assert(fribourgEvents[0].officialSources.some(u => /vullyrun\.ch/.test(u)), 'Fribourg fixture should keep the external official website');
  assert(fribourgEvents[0].tags.includes('sport'), 'Fribourg fixture should infer a sport tag from "course"');
  // Payerne (Broye) communal manifestations — positional French date parsing.
  assert.deepStrictEqual(parsePayerneDateSentence('a lieu le samedi 30 mai 2026.'), { startDate: '2026-05-30', endDate: null });
  assert.deepStrictEqual(parsePayerneDateSentence('ont lieu du vendredi 5 au dimanche 7 juin 2026.'), { startDate: '2026-06-05', endDate: '2026-06-07' });
  assert.deepStrictEqual(parsePayerneDateSentence('a lieu le vendredi 31 juillet et samedi 1 er août 2026.'), { startDate: '2026-07-31', endDate: '2026-08-01' });
  assert.deepStrictEqual(parsePayerneDateSentence('a lieu du vendredi 30 octobre 2026 au dimanche 21 février 2027.'), { startDate: '2026-10-30', endDate: '2027-02-21' });
  const payerneHtml = '<div class="card"><div class="card-header" id="heading-1-3">'
    + '<div class="row align-items-center"><div class="col">5 au 7 juin - Caves ouvertes</div></div></div>'
    + '<div id="collapse1-3" class="collapse"><div class="card-body the-content">'
    + '<p>Les caves ouvertes ont lieu du vendredi 5 au dimanche 7 juin 2026.</p>'
    + '<ul><li>Emplacement : Cave L&rsquo;Abbatiale, Payerne</li><li>Horaires : Vendredi 17 h 00 – 21 h 00</li></ul>'
    + '<p>Informations :<a href="https://www.cave-abbatiale.ch/" target="_blank" rel="external">Cave L\'Abbatiale</a></p>'
    + '</div></div></div>';
  const payerneCards = extractPayerneCards(payerneHtml, SOURCES.payerne.url);
  assert.strictEqual(payerneCards.length, 1);
  assert.strictEqual(payerneCards[0].title, 'Caves ouvertes');
  assert.strictEqual(payerneCards[0].startDate, '2026-06-05');
  assert.strictEqual(payerneCards[0].endDate, '2026-06-07');
  assert.strictEqual(payerneCards[0].url, 'https://www.payerne.ch/manifestations/#heading-1-3');
  assert(payerneCards[0].officialSources.some(u => /cave-abbatiale\.ch/.test(u)), 'Payerne fixture should keep the external official info link');
  const payerneEvent = normalizeEvent({ source: 'payerne', title: payerneCards[0].title, startDate: isoDate(payerneCards[0].startDate, payerneCards[0].horaire), endDate: payerneCards[0].endDate, locationName: payerneCards[0].emplacement, city: cityFromLocation(payerneCards[0].emplacement, 'Payerne'), url: payerneCards[0].url, description: payerneCards[0].description });
  assert.strictEqual(payerneEvent.startDate, '2026-06-05T17:00:00+02:00');
  assert.strictEqual(payerneEvent.city, 'Payerne');
  // --- Vully-les-Lacs listing parsing ---
  assert.deepStrictEqual(parseVullyListingDate('4', 'juil.'), { startDay: '04', startMonth: '07', endDay: null, endMonth: '07' });
  assert.deepStrictEqual(parseVullyListingDate('14-16', 'août'), { startDay: '14', startMonth: '08', endDay: '16', endMonth: '08' });
  assert.strictEqual(parseVullyListingDate('21.9.', '2024'), null, 'Vully past-format cell (year) should be skipped');
  const vullyHtml = '<div class="card"><div class="card-body no-padding-bottom">'
    + '<div class="media"><p class="media-date align-self-start mr-3"><span>1-31</span>janv.-déc.</p><div class="media-body mb-2"><h6 class="media-title">Annoncez votre manifestation !</h6><div>En cliquant sur le lien suivant...</div></div></div>'
    + '<div class="media"><p class="media-date align-self-start mr-3"><span>4</span>juil.</p><div class="media-body mb-2"><h6 class="media-title">Cinéma Open Air</h6><div>Cinéma Open Air à la place de jeux de Vallamand, Route de Cudrefin. Petite restauration sur place. 19h00 - 00h00</div><div class="d-flex align-items-baseline"><i class="icon"></i> <a href="https://www.vully-les-lacs.ch/uploads/flyer.pdf">Flyer openair</a></div></div></div>'
    + '<div class="media"><p class="media-date align-self-start mr-3"><span>14-16</span>août</p><div class="media-body mb-2"><h6 class="media-title">Tir annuel</h6><div>à Chabrey, Les Blaireaux</div></div></div>'
    + '<div class="media"><p class="media-date align-self-start mr-3"><span>27.6.</span>2026</p><div class="media-body mb-2"><h6 class="media-title">Route Gourmande du Vully</h6><div>événement passé</div></div></div>'
    + '</div></div>';
  const vullyExtract = extractVullyListings(vullyHtml, SOURCES.vullyLesLacs.url);
  assert.strictEqual(vullyExtract.items.length, 2, 'Vully should skip the placeholder and stop at the past-format card');
  assert.strictEqual(vullyExtract.reachedPast, true, 'Vully should flag when the past section is reached');
  assert.strictEqual(vullyExtract.items[0].title, 'Cinéma Open Air');
  assert(vullyExtract.items[0].links.some(u => /flyer\.pdf/.test(u)), 'Vully should keep the card flyer/info link');
  const vullyDated = assignVullyYears(vullyExtract.items, new Date('2026-07-01T07:00:00Z'));
  assert.strictEqual(vullyDated[0].startDate, '2026-07-04');
  assert.strictEqual(vullyDated[1].startDate, '2026-08-14');
  assert.strictEqual(vullyDated[1].endDate, '2026-08-16');
  const vullyWrap = assignVullyYears([
    { startDay: '13', startMonth: '12', endDay: null, endMonth: '12' },
    { startDay: '10', startMonth: '01', endDay: null, endMonth: '01' }
  ], new Date('2026-07-01T07:00:00Z'));
  assert.strictEqual(vullyWrap[0].startDate, '2026-12-13');
  assert.strictEqual(vullyWrap[1].startDate, '2027-01-10', 'Vully should roll the year forward when the month wraps backwards');
  const vullyEvent = normalizeEvent({ source: 'vullyLesLacs', title: vullyExtract.items[0].title, startDate: isoDate(vullyDated[0].startDate, vullyExtract.items[0].description), endDate: null, locationName: 'Vallamand', locationText: 'Vallamand, Vully-les-Lacs', city: 'Vully-les-Lacs', url: `${SOURCES.vullyLesLacs.url}#${sha('x')}`, description: vullyExtract.items[0].description });
  assert.strictEqual(vullyEvent.startDate, '2026-07-04T19:00:00+02:00', 'Vully should extract the start time from the description');
  assert.strictEqual(vullyEvent.city, 'Vully-les-Lacs');
  const murtenEntities = JSON.stringify({ data: [
    { id: '5464640', name: '<a href="/_rte/anlass/5464640">Spielfest</a>', ort: 'Murten', lokalitaet: 'Alte Turnhalle', datumVon: '1794697200000', datumBis: '1794697200000', organisator: 'Kulturkommission &amp; Ludothek' },
    { id: '6515389', name: '<a href="/_rte/anlass/6515389">Open Air Kino</a>', ort: 'Murten', lokalitaet: 'Stadtgraben', datumVon: '1783290000000', datumBis: '1786402800000', organisator: 'https://openair-kino.ch' }
  ] }).replace(/"/g, '&quot;');
  const murtenRows = extractMurtenListings(`<table id="anlassList" data-entities="${murtenEntities}"></table>`);
  assert.strictEqual(murtenRows.length, 2, 'Murten should parse both anlassList rows');
  assert.strictEqual(murtenRows[0].title, 'Spielfest');
  assert.strictEqual(murtenRows[0].startDate, '2026-11-15');
  assert.strictEqual(murtenRows[0].endDate, null, 'Murten single-day event should collapse end date to null');
  assert(murtenRows[0].url.endsWith('/_rte/anlass/5464640'), 'Murten should use the stable detail URL');
  assert.strictEqual(murtenRows[1].endDate, '2026-08-11', 'Murten multi-day range should keep the end date');
  assert.strictEqual(murtenRows[1].organizerUrl, 'https://openair-kino.ch', 'Murten should capture a URL organisateur as officialSource');
  const murtenTime = parseMurtenDetailTime('15. Nov. 2026, 13.00 Uhr - 17.00 Uhr');
  assert.strictEqual(murtenTime.startTime, '13:00');
  assert.strictEqual(murtenTime.endTime, '17:00');
  const murtenEvent = parseMurtenDetail('<main><h1>Spielfest</h1><p>Alte Turnhalle Prehlstrasse 1 3280 Murten 15. Nov. 2026, 13.00 Uhr - 17.00 Uhr Am Sonntag organisiert die Kulturkommission einen Spielnachmittag für alle Familien aus der Region. Eintritt frei.</p></main>', murtenRows[0]);
  assert.strictEqual(murtenEvent.source, 'murtenMorat');
  assert.strictEqual(murtenEvent.startDate, '2026-11-15T13:00:00+01:00', 'Murten should apply the detail start time to the listing date');
  assert.strictEqual(murtenEvent.city, 'Murten');
  assert(murtenEvent.priceText.match(/frei/i), 'Murten fixture should capture free-entry evidence');
  assert(murtenEvent.officialSources.some(u => /_rte\/anlass\/5464640/.test(u)), 'Murten should keep the official detail URL');
  // --- Chavornay (agenda communal I-Web, Nord vaudois) ----------------------
  const chavornayEntities = JSON.stringify({ data: [
    { id: '7478179', name: '<a href="/_rte/anlass/7478179">Programme activités été 2026 EJED</a>', ort: 'Chavornay', lokalitaet: '', datumVon: '1782856800000', datumBis: '1787522400000', organisator: 'EJED' },
    { id: '7575190', name: '<a href="/_rte/anlass/7575190">Course annuelle pour les retraités 2026</a>', ort: 'Essert-Pittet', lokalitaet: 'Salle Essert-Pittet', datumVon: '1788472800000', datumBis: '1788472800000', organisator: 'Commune' },
    { id: '7577533', name: '<a href="/_rte/anlass/7577533">Votation fédérale et cantonale</a>', ort: 'Chavornay', lokalitaet: 'Bureau de vote', datumVon: '1790460000000', datumBis: '1790460000000', organisator: 'Commune' }
  ] }).replace(/"/g, '&quot;');
  const chavornayRows = extractChavornayListings(`<table id="anlassList" data-entities="${chavornayEntities}"></table>`);
  assert.strictEqual(chavornayRows.length, 3, 'Chavornay should parse all anlassList rows');
  assert.strictEqual(chavornayRows[0].title, 'Programme activités été 2026 EJED');
  assert(chavornayRows[0].endDate && chavornayRows[0].endDate !== chavornayRows[0].startDate, 'Chavornay multi-day range should keep the end date');
  assert(chavornayRows[0].url.endsWith('/anlaesseaktuelles/7478179'), 'Chavornay should use the canonical detail URL, not /_rte');
  assert.strictEqual(chavornayRows[1].city, 'Essert-Pittet', 'Chavornay should read the per-event ort as city');
  assert.strictEqual(chavornayRows[1].endDate, null, 'Chavornay single-day event should collapse end date to null');
  // Detail time extractor: a cued event time is captured, incidental hours ignored.
  assert.strictEqual(parseChavornayDetailTime('Le marché ouvre dès 9h00 sur la Grand-Rue'), '09:00', 'Chavornay should read a cued start time');
  assert.strictEqual(parseChavornayDetailTime('Le bureau est ouvert de 10 h 00 le dimanche'), '', 'Chavornay should not treat "de 10 h" as an event start time');
  const chavornayCivic = parseChavornayDetail('<main>Accueil Actualités Événements Votation fédérale et cantonale Chavornay 1 mars 2026 Contact Commune Il est ouvert de 10 h 00 à 11 h 00 le dimanche. Objets associés Documents</main>', chavornayRows[2]);
  assert.strictEqual(chavornayCivic.source, 'chavornay');
  assert.strictEqual(chavornayCivic.startDate, chavornayRows[2].startDate, 'Chavornay civic event keeps a date-level start (polling hours are not an event time)');
  assert.strictEqual(chavornayCivic.city, 'Chavornay');
  assert.strictEqual(estimateDistanceKm(chavornayCivic), 13, 'Chavornay should resolve to 13 km from Yverdon');
  const chavornayFete = parseChavornayDetail('<main>Accueil Événements Fête au village Chavornay 12 sept. 2026 Contact Commune La fête démarre dès 17h30 avec animations pour les enfants et les familles. Entrée libre. Objets associés</main>', { id: '999', title: 'Fête au village', url: 'https://www.chavornay.ch/anlaesseaktuelles/999', startDate: '2026-09-12', endDate: null, locationText: 'Chavornay', city: 'Chavornay', organizer: 'Commune' });
  assert.strictEqual(chavornayFete.startDate, '2026-09-12T17:30:00+02:00', 'Chavornay single-day fête should apply the cued DST-aware start time');
  assert(/libre/i.test(chavornayFete.priceText), 'Chavornay should capture free-entry evidence');
  assert(chavornayFete.ageText, 'Chavornay family-flavoured event should carry an age/public hint');
  // --- La Sauge (Centre-Nature BirdLife, Cudrefin) --------------------------
  assert.deepStrictEqual(
    (({ startDay, startMonth, endDay, endMonth, startTime, endTime }) => ({ startDay, startMonth, endDay, endMonth, startTime, endTime }))(parseLaSaugeDateLine('Samedi 4 juillet, 13h – 15h')),
    { startDay: '04', startMonth: '07', endDay: null, endMonth: '07', startTime: '13:00', endTime: '15:00' },
    'La Sauge single-day date line'
  );
  assert.deepStrictEqual(
    (({ startDay, startMonth, endDay, endMonth, startTime, endTime }) => ({ startDay, startMonth, endDay, endMonth, startTime, endTime }))(parseLaSaugeDateLine('Lundi 13 juillet au vendredi 17 juillet, 8h30 – 17h')),
    { startDay: '13', startMonth: '07', endDay: '17', endMonth: '07', startTime: '08:30', endTime: '17:00' },
    'La Sauge multi-day range with half-hour start'
  );
  assert.strictEqual(parseLaSaugeDateLine('Samedi 1er août, 20h – 22h30').startDay, '01', 'La Sauge should normalise "1er" to day 01');
  const laSaugeListings = extractLaSaugeListings(
    '<div class="node__content"><p>Ci-dessous le programme annuel 2026 en téléchargement.</p>'
    + '<div class="collapse" id="juillet"><hr>'
    + '<h4>Samedi 4 juillet, 13h &ndash; 15h</h4>'
    + '<p><strong>&Ccedil;a grouille dans la mare !</strong></p>'
    + '<p>Observation de la petite faune aquatique &agrave; l&rsquo;aide de loupes.</p>'
    + '<p><i><a href="https://www.birdlife.ch/fr/content/la-sauge-rendez-vous-nature">Pour en savoir plus</a>. Sans inscription, arriv&eacute;e libre. <a href="https://www.birdlife.ch/fr/content/la-sauge-horaires-et-tarifs">Prix : Entr&eacute;e au centre</a></i></p>'
    + '<hr><h4>Lundi 13 juillet au vendredi 17 juillet, 8h30 &ndash; 17h</h4>'
    + '<p><strong>Camp non r&eacute;sidentiel pour enfants</strong></p>'
    + '<p>Une semaine d&rsquo;activit&eacute;s immersives.</p>'
    + '<p><i><a href="https://www.birdlife.ch/fr/content/la-sauge-camps">Pour en savoir plus</a>. Sur inscription</i></p>'
    + '</div></div>'
  );
  assert.strictEqual(laSaugeListings.length, 2, 'La Sauge should extract both events');
  assert.strictEqual(laSaugeListings[0].title, 'Ça grouille dans la mare !');
  assert.strictEqual(laSaugeListings[0].baseYear, 2026, 'La Sauge should read the annual base year from the page');
  const laSaugeDated = assignLaSaugeYears(laSaugeListings);
  assert.strictEqual(laSaugeDated[0].startDate, '2026-07-04');
  assert.strictEqual(laSaugeDated[1].startDate, '2026-07-13');
  assert.strictEqual(laSaugeDated[1].endDate, '2026-07-17', 'La Sauge camp should keep the multi-day end date');
  const laSaugeEvent = normalizeEvent({
    source: 'laSauge', title: laSaugeListings[0].title, startDate: isoDateZurich(laSaugeDated[0].startDate, laSaugeListings[0].startTime), endDate: null,
    locationName: 'Centre-Nature BirdLife de La Sauge', locationText: 'Centre-Nature BirdLife de La Sauge, La Sauge, Cudrefin', city: 'Cudrefin',
    url: `${SOURCES.laSauge.url}#${sha('x')}`, description: laSaugeListings[0].description, ageText: 'tout public / famille',
    priceText: 'Entrée au centre (voir horaires et tarifs)',
    officialSources: [SOURCES.laSauge.url, 'https://www.birdlife.ch/fr/content/la-sauge-rendez-vous-nature']
  });
  assert.strictEqual(laSaugeEvent.startDate, '2026-07-04T13:00:00+02:00', 'La Sauge should apply the DST-aware start time');
  assert.strictEqual(laSaugeEvent.city, 'Cudrefin');
  assert(laSaugeEvent.tags.includes('nature'), 'La Sauge event should be tagged nature');
  // --- Parc naturel régional Jura vaudois -----------------------------------
  assert.deepStrictEqual(parseParcJuraVaudoisDate('10.07'), { startDay: '10', startMonth: '07', endDay: null, endMonth: null }, 'Parc Jura single date');
  assert.deepStrictEqual(parseParcJuraVaudoisDate('18-19.07'), { startDay: '18', startMonth: '07', endDay: '19', endMonth: '07' }, 'Parc Jura same-month range');
  assert.deepStrictEqual(parseParcJuraVaudoisTime('09:15 ><br> 15:00'), { startTime: '09:15', endTime: '15:00' }, 'Parc Jura time range');
  const pjvListings = extractParcJuraVaudoisListings(
    '<div id="posts-list" class="row mozaic">'
    + '<div class="col-md-6 col-lg-4"><a href="https://parcjuravaudois.ch/fr/loisir/52168" title="Immersion nature" class="mozaic-link">'
    + '<div class="image-mozaic"></div><div class="text"><div class="mozaic-info">'
    + '<span class="date">18.07</span><span class="time">09:15 ><br>15:00</span><span class="location">Saint Cergue</span>'
    + '</div><h3>Immersion nature</h3></div></a></div>'
    + '<div class="col-md-6 col-lg-4"><a href="https://parcjuravaudois.ch/fr/loisir/52215" title="Traces et indices" class="mozaic-link">'
    + '<div class="image-mozaic"></div><div class="text"><div class="mozaic-info">'
    + '<span class="date">23.01</span><span class="time">09:00 ><br>12:00</span><span class="location">Saint Cergue</span>'
    + '</div><h3>NOUVEAU - Traces et indices</h3></div></a></div>'
    + '</div>'
  );
  assert.strictEqual(pjvListings.length, 2, 'Parc Jura should extract both cards');
  assert.strictEqual(pjvListings[0].id, '52168');
  assert.strictEqual(pjvListings[0].title, 'Immersion nature');
  assert.strictEqual(pjvListings[1].title, 'Traces et indices', 'Parc Jura should strip the NOUVEAU prefix');
  const pjvDated = assignParcJuraVaudoisYears(pjvListings, new Date('2026-07-04T07:00:00Z'));
  assert.strictEqual(pjvDated[0].startDate, '2026-07-18');
  assert.strictEqual(pjvDated[1].startDate, '2027-01-23', 'Parc Jura should roll the year forward on the Dec→Jan wrap');
  const pjvDetail = parseParcJuraVaudoisDetail(
    '<div class="activite_description activite_block">Vivez une aventure hors du temps: bivouac en nature et cueillette de plantes sauvages comestibles.</div>'
    + '<div class="activite_details activite_block"><h2>Lieu de rendez-vous</h2><p>Col de la Givrine<br>1264 Saint Cergue</p></div>'
    + '<div class="activite_prix activite_block"><h2>Prix</h2><p>Adulte : 120 CHF<br />Enfant : 60 CHF</p></div>',
    pjvListings[0]
  );
  assert.strictEqual(pjvDetail.city, 'Saint Cergue', 'Parc Jura should read the town from the NPA line');
  assert.strictEqual(pjvDetail.childPrice, 60, 'Parc Jura should read the child tariff');
  assert(pjvDetail.familyLike, 'Parc Jura event with a child tariff should be flagged family-like');
  const pjvEvent = normalizeEvent({
    source: 'parcJuraVaudois', title: pjvListings[0].title,
    startDate: isoDateZurich(pjvDated[0].startDate, pjvListings[0].startTime), endDate: null,
    locationName: 'Col de la Givrine', locationText: 'Col de la Givrine, 1264 Saint Cergue · Saint Cergue', city: pjvDetail.city,
    url: pjvListings[0].url, description: pjvDetail.description,
    ageText: `famille (tarif enfant ${pjvDetail.childPrice} CHF)`, priceText: pjvDetail.priceText,
    tags: inferTags(`${pjvListings[0].title} ${pjvDetail.description} nature plein air Jura`),
    officialSources: [pjvListings[0].url]
  });
  assert.strictEqual(pjvEvent.startDate, '2026-07-18T09:15:00+02:00', 'Parc Jura should apply the DST-aware start time');
  assert(pjvEvent.officialSources.some(u => /\/loisir\/52168/.test(u)), 'Parc Jura should keep the stable detail URL');
  assert.strictEqual(estimateDistanceKm(pjvEvent), 60, 'Parc Jura Saint-Cergue should resolve a distance from Yverdon');
  // --- Swiss Wine Vaud (ex-OVV) agenda — Odoo website_event ---
  const ovvCard = (href, month, day, badges, title, domain, locHtml) => `<div class="col-md-6"><a class="text-decoration-none text-reset " href="${href}" data-publish="on">`
    + '<article itemscope="itemscope" itemtype="http://schema.org/Event" class="h-100 card"><header><div class="o_wevent_event_date">'
    + `<span class="o_wevent_event_month">${month}</span><span class="o_wevent_event_day oe_hide_on_date_edit">${day}</span></div></header>`
    + '<main class="card-body"><div id="event_details"><div class="d-flex small">'
    + badges.map(b => `<span class="badge rounded-pill">\n ${b} \n</span>`).join('')
    + `</div><h5 class="card-title my-2 "><span itemprop="name">${title}</span> </h5><small class="opacity-75" itemprop="description">${domain}</small></div>`
    + `<small class="o_not_editable fw-bold" itemprop="location">${locHtml}</small></main></article></a></div>`;
  const ovvListingHtml = '<nav><a class="page-link" href="/event/page/2?date=upcoming">2</a></nav><a href="/event?date=upcoming">Prochains</a>'
    + ovvCard('/event/degustation-a-la-cvb-405/register', 'oct.', '10', ['🍷 Dégustations &amp; caves ouvertes', 'Bonvillars'], 'Dégustation à la CVB', 'Cave des Viticulteurs de Bonvillars',
      '<address itemscope="itemscope" itemtype="http://schema.org/Organization"><div itemprop="address"><span itemprop="addressLocality">Bonvillars</span>,\n<span itemprop="addressCountry">Suisse</span></div></address>')
    + ovvCard('/event/apero-du-mercredi-265/register', 'déc.', '02', ['🍷 Dégustations &amp; caves ouvertes', '🎉 Apéros &amp; soirées', 'Vaud'], 'Apéro du mercredi', '',
      '-- Chemin des Pierrettes 9, 1844 Villeneuve --')
    + ovvCard('/event/marche-gourmand-et-artisanal-375/register', 'déc.', '05', ['🎪 Marchés &amp; salons', 'La Côte'], 'Marché gourmand et artisanal', 'Domaine de Féchy',
      '<span itemprop="addressLocality">Féchy</span>')
    // duplicate card (same occurrence rendered twice) must collapse
    + ovvCard('/event/degustation-a-la-cvb-405/register', 'oct.', '10', ['Bonvillars'], 'Dégustation à la CVB', 'Cave des Viticulteurs de Bonvillars', '<span itemprop="addressLocality">Bonvillars</span>');
  const ovvListings = extractOvvListings(ovvListingHtml, 'https://www.swisswinevaud.ch');
  assert.strictEqual(ovvListings.length, 3, 'Swiss Wine Vaud should extract the 3 distinct Odoo event cards (dup collapsed, nav links ignored)');
  assert.strictEqual(ovvListings[0].url, 'https://www.swisswinevaud.ch/event/degustation-a-la-cvb-405/register', 'Swiss Wine Vaud should keep the stable Odoo slug-id URL');
  assert.strictEqual(ovvListings[0].id, '405', 'Swiss Wine Vaud should read the Odoo record id');
  assert.strictEqual(ovvListings[0].region, 'Bonvillars', 'Swiss Wine Vaud should separate the AOC region badge');
  assert.deepStrictEqual(ovvListings[0].types, ['Dégustations & caves ouvertes'], 'Swiss Wine Vaud should strip the emoji from the type badge');
  assert.strictEqual(ovvListings[0].city, 'Bonvillars', 'Swiss Wine Vaud should read addressLocality');
  assert.strictEqual(ovvListings[1].city, 'Villeneuve', 'Swiss Wine Vaud should fall back to the NPA line of a free-text location');
  assert.strictEqual(ovvListings[1].chipMonth, '12', 'Swiss Wine Vaud should map the accented « déc. » month chip');
  assert.strictEqual(ovvInferYear('10', '10', new Date('2026-10-04T23:00:00Z')), 2026, 'Swiss Wine Vaud chip year: upcoming same-year date');
  assert.strictEqual(ovvInferYear('01', '15', new Date('2026-10-04T23:00:00Z')), 2027, 'Swiss Wine Vaud chip year: January rolls over to next year');
  assert.strictEqual(ovvCityFromAddress('Chemin de la Cave 1<br/>1427 Bonvillars<br/>Suisse'), 'Bonvillars', 'Swiss Wine Vaud should read the town before « Suisse »');
  assert.strictEqual(ovvCityFromAddress('Rue Antoine Saladin 8 1299 Crans VD Suisse'), 'Crans VD', 'Swiss Wine Vaud should keep a « VD » suffix');
  assert.strictEqual(ovvUtcToZurichIso('2026-10-10 07:00:00Z'), '2026-10-10T09:00:00+02:00', 'Swiss Wine Vaud should convert summer-time UTC to Zurich');
  assert.strictEqual(ovvUtcToZurichIso('2026-12-05 09:00:00Z'), '2026-12-05T10:00:00+01:00', 'Swiss Wine Vaud should convert winter-time UTC to Zurich');
  const ovvDetailHtml = '<div><meta itemprop="startDate" content="2026-12-05 09:00:00Z"/><meta itemprop="endDate" content="2026-12-05 15:30:00Z"/>'
    + '<h1 class="o_wevent_event_name" itemprop="name">Marché gourmand et artisanal</h1>'
    + '<div class="mt-4" itemprop="description"><p>Venez découvrir les produits de nos partenaires : fromages, produits du terroir.</p><p>Animations pour les enfants.</p><p>Entrée libre</p><p><strong>Horaires :</strong> 10h00 – 16h30</p></div>'
    + '<div class="mt-4 mb-2"><a class="btn btn-primary" target="_blank" href="https://www.domainedefechy.ch/"><i class="fa fa-external-link me-2"></i>Visiter le site Web</a></div>'
    + '<div itemprop="location" class="mb-2 small"><address><div itemprop="address"><span class="d-block" itemprop="streetAddress">Chemin de St-Pierre 3<br/>1173 Féchy<br/>Suisse</span></div></address></div>'
    + '<form id="registration_form" itemprop="offers"><h5 itemprop="name">Inscription</h5><span>Gratuit</span></form></div>';
  const ovvDetail = parseOvvDetail(ovvDetailHtml);
  assert.strictEqual(ovvDetail.startDate, '2026-12-05T10:00:00+01:00', 'Swiss Wine Vaud detail should read the UTC startDate meta');
  assert.strictEqual(ovvDetail.address, 'Chemin de St-Pierre 3, 1173 Féchy', 'Swiss Wine Vaud detail should flatten the streetAddress');
  assert.strictEqual(ovvDetail.city, 'Féchy', 'Swiss Wine Vaud detail should read the town from the streetAddress');
  assert.strictEqual(ovvDetail.website, 'https://www.domainedefechy.ch/', 'Swiss Wine Vaud detail should read the « Visiter le site Web » link');
  assert(/Animations pour les enfants\. Entrée libre/.test(ovvDetail.description), 'Swiss Wine Vaud detail should keep paragraph breaks as spaces');
  assert.strictEqual(ovvPrice('CHF 25.– par personne, hors boissons. Sur réservation uniquement.', null), 'CHF 25.– par personne', 'Swiss Wine Vaud should read a CHF price from the description');
  assert.strictEqual(ovvPrice('Dégustation des vins, chaque samedi matin.', null), '', 'Swiss Wine Vaud must not trust Odoo\'s default « Gratuit » ticket');
  assert.strictEqual(ovvPrice('Soirée accords.', 45), 'CHF 45 (billet)', 'Swiss Wine Vaud should fall back to a paid ticket price');
  const ovvEvent = ovvEventFromListing(ovvListings[2], ovvDetail);
  assert.strictEqual(ovvEvent.startDate, '2026-12-05T10:00:00+01:00', 'Swiss Wine Vaud event should use the detail start time');
  assert.strictEqual(ovvEvent.endDate, null, 'Swiss Wine Vaud same-day occurrence should not carry an endDate');
  assert.strictEqual(ovvEvent.city, 'Féchy', 'Swiss Wine Vaud event city');
  assert.strictEqual(ovvEvent.priceText, 'Entrée libre', 'Swiss Wine Vaud event price from description');
  assert(/famille/.test(ovvEvent.ageText), 'Swiss Wine Vaud marché should be flagged famille (terroir)');
  assert.strictEqual(estimateDistanceKm(ovvEvent), 42, 'Swiss Wine Vaud Féchy should resolve via the gazetteer');
  assert(ovvEvent.officialSources.some(u => /domainedefechy/.test(u)), 'Swiss Wine Vaud should keep the organizer website');
  assert.strictEqual(rejectionReason(ovvEvent, { start: '2026-12-04', endExclusive: '2026-12-07' }), null, 'Swiss Wine Vaud marché du terroir must pass the alcohol filter');
  const ovvFallback = ovvEventFromListing(ovvListings[0], null, new Date('2026-10-04T23:00:00Z'));
  assert.strictEqual(ovvFallback.startDate, '2026-10-10', 'Swiss Wine Vaud should fall back to the listing chip (date-level) when the detail fails');
  assert.strictEqual(estimateDistanceKm(ovvFallback), 8, 'Swiss Wine Vaud Bonvillars should resolve a short distance from Yverdon');
  assert.strictEqual(ovvFallback.ageText, '', 'Swiss Wine Vaud plain tasting should not be flagged famille');
  const ovvApero = ovvEventFromListing(ovvListings[1], { startDate: '2026-12-02T17:00:00+01:00', endDate: '2026-12-02T20:00:00+01:00', description: 'Apéro et dégustation au caveau.', address: '', city: '', website: '', ticketPrice: null });
  assert.strictEqual(isAdultAlcoholFocused(ovvApero), true, 'Swiss Wine Vaud adult apéro should still be filtered out');
  assert.strictEqual(rejectionReason(ovvApero, { start: '2026-12-01', endExclusive: '2026-12-04' }), 'too_far_62km', 'Swiss Wine Vaud Chablais (Villeneuve) is beyond the 60 km cap');
  assert.strictEqual(estimateDistanceKm({ city: 'Crans VD', locationText: 'Château de Crans · Rue Antoine Saladin 8, 1299 Crans VD' }), 66, 'Swiss Wine Vaud Crans VD (La Côte) should resolve as too far');
  // --- Centre Pro Natura de Champ-Pittet agenda ---
  assert.strictEqual(champPittetIsoDate('12.08.2026'), '2026-08-12', 'Champ-Pittet should convert a DD.MM.YYYY card date');
  assert.strictEqual(champPittetIsoDate('01.11.2026'), '2026-11-01', 'Champ-Pittet should zero-pad the card date');
  const cpListings = extractChampPittetListings(
    '<div class="cards__wrapper">'
    + '<div class="cards__content"><a href="/fr/atelier-bricolage-pour-enfants?startDate=12.08.2026&amp;endDate=12.08.2026" class="card card--small card--image">'
    + '<div class="card__date"><div class="start-date"><div class="day">12</div><div class="month">Aoû</div><div class="year">2026</div></div></div>'
    + '<div class="card__body"><h2 class="card__title">Atelier bricolage pour enfants</h2></div>'
    + '<div class="card__footer"><div class="card__tags"><i><svg></svg></i> Atelier</div></div></a></div>'
    + '<div class="cards__content"><a href="/fr/exposition-interactive-et-ludique?startDate=28.03.2026&amp;endDate=01.11.2026" class="card card--small card--image">'
    + '<div class="card__date"><div class="start-date"><div class="day">28</div><div class="month">Mar</div><div class="year">2026</div></div><div class="separator">-</div><div class="end-date"><div class="day">01</div><div class="month">Nov</div><div class="year">2026</div></div></div>'
    + '<div class="card__body"><h2 class="card__title">Expo­si­tion inter­active et ludique — Qui vit là ?</h2></div>'
    + '<div class="card__footer"><div class="card__tags"><i><svg></svg></i> Exposition</div></div></a></div>'
    + '</div>',
    SOURCES.champPittet.baseUrl);
  assert.strictEqual(cpListings.length, 2, 'Champ-Pittet should extract both cards');
  assert.strictEqual(cpListings[0].startDate, '2026-08-12');
  assert.strictEqual(cpListings[0].endDate, null, 'Champ-Pittet single-day card should collapse the end date');
  assert.strictEqual(cpListings[0].category, 'Atelier');
  assert.strictEqual(cpListings[1].startDate, '2026-03-28');
  assert.strictEqual(cpListings[1].endDate, '2026-11-01', 'Champ-Pittet multi-day expo should keep the end date');
  assert.strictEqual(cpListings[1].title, 'Exposition interactive et ludique — Qui vit là ?', 'Champ-Pittet should strip soft hyphens and nbsp from the title');
  assert(cpListings[1].url.endsWith('/fr/exposition-interactive-et-ludique'), 'Champ-Pittet should keep the stable slug URL');
  const cpDetail = parseChampPittetDetail(
    '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Event","name":"Atelier bricolage pour enfants","description":"Participe à notre atelier bricolage et construis un palace pour les abeilles sauvages !","startDate":"2026-08-12T12:00:00","endDate":"2026-08-12T14:00:00"}]}</script>'
    + '<div class="hero__cta__time"><div class="cta-label">Heure</div><div class="cta-value">14:00 - 16:00</div></div>'
    + '<div class="field field--name-field-price"><div class="field__label">Coûts</div><div class="field__item">A partir de CHF 10.00</div></div>'
    + '<div class="field field--name-field-location-name"><div class="field__label">Lieu</div><div class="field__item">Centre Pro Natura de Champ-Pittet</div></div>',
    cpListings[0]);
  assert.strictEqual(cpDetail.name, 'Atelier bricolage pour enfants', 'Champ-Pittet should read the JSON-LD Event name');
  assert.strictEqual(cpDetail.startTime, '14:00', 'Champ-Pittet should read the local start time (not the UTC JSON-LD)');
  assert.strictEqual(cpDetail.endTime, '16:00', 'Champ-Pittet should read the local end time');
  assert.strictEqual(cpDetail.priceText, 'A partir de CHF 10.00', 'Champ-Pittet should read the Coûts price');
  assert.strictEqual(cpDetail.locationName, 'Centre Pro Natura de Champ-Pittet', 'Champ-Pittet should read the location name');
  const cpEvent = normalizeEvent({
    source: 'champPittet', title: cpDetail.name || cpListings[0].title,
    startDate: isoDateZurich(cpListings[0].startDate, cpDetail.startTime),
    endDate: cpDetail.endTime ? isoDateZurich(cpListings[0].startDate, cpDetail.endTime) : null,
    locationName: cpDetail.locationName, locationText: `${cpDetail.locationName}, Cheseaux-Noréaz`, city: 'Cheseaux-Noréaz',
    url: cpListings[0].url, description: cpDetail.description,
    ageText: 'tout public / famille', priceText: cpDetail.priceText,
    tags: inferTags(`${cpDetail.name} ${cpDetail.description} nature Grande Cariçaie plein air famille`),
    officialSources: [cpListings[0].url]
  });
  assert.strictEqual(cpEvent.startDate, '2026-08-12T14:00:00+02:00', 'Champ-Pittet should apply the DST-aware local start time');
  assert.strictEqual(cpEvent.endDate, '2026-08-12T16:00:00+02:00', 'Champ-Pittet should apply the DST-aware local end time');
  assert.strictEqual(cpEvent.city, 'Cheseaux-Noréaz');
  assert.strictEqual(estimateDistanceKm(cpEvent), 5, 'Champ-Pittet (Cheseaux-Noréaz) should resolve a short distance from Yverdon');
  // Buskers Festival Neuchâtel: parse the dated current edition from the horaires text.
  const buskersEditions = parseBuskersEditions('Du mardi 11 au samedi 15 août 2026 les artistes se produisent à Neuchâtel dans la rue, dans la zone piétonne dès 17h00. du 11 au 13 août: de 17h00 à 23h00. Les 14 et 15 août: de 17h00 à 01h00 Puis retrouvez les Nuits du Buskers dès 23h00 : Dimanche 16 août à la Ramée à Marin de 11h00 à 18h00. Adresse: Chem. de la Ramée 4, 2074 Marin-Epagnier');
  assert.strictEqual(buskersEditions.length, 2, 'Buskers should parse the street festival + La Ramée day');
  const buskersStreet = buskersEditions.find(e => e.kind === 'street');
  assert.strictEqual(buskersStreet.startDate, '2026-08-11', 'Buskers street festival should start 11 août 2026 (year-anchored, not the daily-schedule line)');
  assert.strictEqual(buskersStreet.endDate, '2026-08-15', 'Buskers street festival should end 15 août 2026');
  assert.strictEqual(buskersStreet.startTime, '17h00', 'Buskers street festival should read the "dès 17h00" start');
  const buskersRamee = buskersEditions.find(e => e.kind === 'ramee');
  assert.strictEqual(buskersRamee.startDate, '2026-08-16', 'Buskers La Ramée day should be 16 août, inheriting the edition year');
  assert.strictEqual(buskersRamee.startTime, '11h00');
  assert.strictEqual(buskersRamee.endTime, '18h00');
  const buskersRameeEvent = normalizeEvent({
    source: 'buskers', title: 'Buskers Festival – La Ramée (journée famille au bord du lac)',
    startDate: isoDateZurich(buskersRamee.startDate, buskersRamee.startTime), endDate: null,
    locationName: 'La Ramée', locationText: 'La Ramée, Chem. de la Ramée 4, 2074 Marin-Epagnier', city: 'Marin-Epagnier',
    url: `${SOURCES.buskers.url}#${sha(`ramee|${buskersRamee.startDate}`)}`,
    ageText: 'tout public / famille', priceText: 'Gratuit / chapeau (soutien)',
    tags: inferTags('festival arts de la rue plein air lac famille gratuit'), officialSources: [SOURCES.buskers.url]
  });
  assert.strictEqual(buskersRameeEvent.startDate, '2026-08-16T11:00:00+02:00', 'Buskers La Ramée should apply the DST-aware local start time');
  assert.strictEqual(estimateDistanceKm(buskersRameeEvent), 44, 'La Ramée (Marin-Epagnier) should resolve a distance from Yverdon');
  // Neuchâtel Street Food Festival (Squarespace hero + "Lieu … Horaires" block):
  // parse the DATED same-month range, the venue/city, and the free-entry FAQ answer;
  // a cross-month range with only the second month spelled out must still resolve.
  const nsfHtml = '<h2><strong>NEUCHÂTEL STREET FOOD FESTIVAL</strong><br>DU 27 AU 30 AOÛT 2026</h2>'
    + '<div>30 août 2026</div><div>Lieu</div><div>Place du Port</div><div>2000 Neuchâtel</div>'
    + '<div>Horaires d’ouverture</div><div>Jeudi : 17h - 22h</div>'
    + '<h4>L’entrée est-elle gratuite ?</h4><p>Oui.</p>';
  const nsf = parseNeuchatelStreetFoodInfo(nsfHtml);
  assert.strictEqual(nsf.startDate, '2026-08-27', 'NSF should start 27 août 2026 (month inherited from the range end)');
  assert.strictEqual(nsf.endDate, '2026-08-30', 'NSF should end 30 août 2026');
  assert.strictEqual(nsf.year, '2026', 'NSF should read the explicit 4-digit edition year');
  assert.strictEqual(nsf.locationText, 'Place du Port, 2000 Neuchâtel', 'NSF should parse venue + NPA + city from the Lieu block');
  assert.strictEqual(nsf.city, 'Neuchâtel', 'NSF city should be Neuchâtel');
  assert.strictEqual(nsf.free, true, 'NSF should detect free entry from the "gratuite ? Oui" FAQ');
  const nsfCross = parseNeuchatelStreetFoodInfo('<h2>Édition 2027 : du 30 août au 2 septembre 2027 au bord du lac. Entrée libre.</h2>');
  assert.strictEqual(nsfCross.startDate, '2027-08-30', 'NSF cross-month range should keep the August start');
  assert.strictEqual(nsfCross.endDate, '2027-09-02', 'NSF cross-month range should roll the end into September');
  assert.strictEqual(nsfCross.free, true, 'NSF should detect "entrée libre" phrasing too');
  assert.strictEqual(parseNeuchatelStreetFoodInfo('<h2>Bientôt de retour au bord du lac !</h2>'), null, 'NSF should return null when no dated edition is published (off-season → 0 event)');
  const nsfEvent = normalizeEvent({
    source: 'neuchatelStreetFood', title: `Neuchâtel Street Food Festival ${nsf.year}`,
    startDate: nsf.startDate, endDate: nsf.endDate,
    locationName: 'Place du Port', locationText: nsf.locationText, city: nsf.city,
    url: `${SOURCES.neuchatelStreetFood.url}#${sha(`nsf|${nsf.startDate}`)}`,
    ageText: 'tout public / famille', priceText: 'Entrée libre',
    tags: inferTags('festival street food food trucks plein air lac famille gratuit Neuchâtel'),
    officialSources: [SOURCES.neuchatelStreetFood.url]
  });
  assert(nsfEvent.tags.includes('food') && nsfEvent.tags.includes('outdoor'), `NSF should carry food + outdoor taste tags; got ${nsfEvent.tags}`);
  assert(/entrée libre/i.test(nsfEvent.priceText), 'NSF should keep free-entry price evidence');
  // Le Castrum (SvelteKit devalue __data.json): UTC session instants must shift to
  // DST-aware Europe/Zurich, never be taken verbatim.
  assert.strictEqual(castrumUtcToZurichIso('2026-08-08T12:00:00.000Z'), '2026-08-08T14:00:00+02:00', 'Castrum should shift a summer UTC session to +02:00 local');
  assert.strictEqual(castrumUtcToZurichIso('2026-12-05T13:00:00.000Z'), '2026-12-05T14:00:00+01:00', 'Castrum should shift a winter UTC session to +01:00 local');
  const castrumPool = [
    { events: 1 },                                                    // 0
    [2],                                                              // 1
    { title: 3, slug: 4, shortDescription: 5, info: 6 },             // 2
    'OMÂ',                                                            // 3
    'oma',                                                           // 4
    'Un spectacle jeune public.',                                    // 5
    { category: 7, booking: 10, bookingLink: -1, sessions: 11 },     // 6
    { id: 8, name: 9 },                                              // 7
    42,                                                              // 8
    'Spectacle',                                                     // 9
    true,                                                            // 10
    [12],                                                            // 11
    { id: 13, location: 14, startDate: 17, endDate: 18 },            // 12
    'sess-1',                                                        // 13
    { id: 15, name: 16 },                                            // 14
    19,                                                              // 15
    "L'Échandole",                                                   // 16
    '2026-08-08T12:00:00.000Z',                                      // 17
    '2026-08-08T13:00:00.000Z'                                       // 18
  ];
  const castrumJson = { type: 'data', nodes: [{ type: 'data', data: castrumPool }] };
  const castrumRows = extractCastrumListings(castrumJson, new Date('2026-08-08T06:00:00Z'));
  assert.strictEqual(castrumRows.length, 1, 'Castrum should extract one future session from the devalue pool');
  assert.strictEqual(castrumRows[0].startDate, '2026-08-08T14:00:00+02:00', 'Castrum session start should be the DST-aware local time');
  assert.strictEqual(castrumRows[0].endDate, null, 'Castrum same-day end time should collapse to null');
  assert.strictEqual(castrumRows[0].category, 'Spectacle', 'Castrum should resolve the category name via the devalue pool');
  assert.strictEqual(castrumRows[0].locationName, "L'Échandole", 'Castrum should resolve the session location name');
  const castrumEvent = castrumEventFromRow(castrumRows[0]);
  assert.strictEqual(castrumEvent.startDate, '2026-08-08T14:00:00+02:00', 'Castrum event should keep the DST-aware start');
  assert.ok(/r[ée]servation/i.test(castrumEvent.priceText), 'Castrum booking session should note reservation');
  assert.ok(castrumEvent.url.includes('/programme/oma#2026-08-08'), 'Castrum should build a stable per-session detail URL');
  assert.strictEqual(castrumEvent.city, 'Yverdon-les-Bains');
  assert.strictEqual(estimateDistanceKm(castrumEvent), 0, 'Le Castrum (Yverdon centre) should resolve to 0 km');
  // J3L — geo-scoped GeoJSON agenda: in-radius near event kept, far event dropped.
  assert.strictEqual(Math.round(haversineKm(46.7785, 6.6410, 46.7785, 6.6410)), 0, 'haversine of a point with itself is 0');
  const j3lHtml = '<html><body><script id="list-data" type="application/json">'
    + JSON.stringify({ type: 'FeatureCollection', features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [6.845, 46.847] }, properties: { type: 'poi', id: 8765, title: 'Fête de la tomate', subtitle: 'Fête, festival', objectCategory: 'Fête, festival', text: 'Marché gourmand en plein air, entrée libre.', href: '/fr/P8765', city: 'Cheyres', region: ['9'], subregion: 'Broye', dateFrom: '2026-09-05', dateTo: '2026-09-06' } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [7.344, 47.222] }, properties: { type: 'poi', id: 4321, title: 'Marché de Noël de Delémont', subtitle: 'Marché', objectCategory: 'Coutume, marché', text: 'Loin d’Yverdon.', href: '/fr/P4321', city: 'Delémont', region: ['6'], subregion: 'Jura', dateFrom: '2026-12-05', dateTo: '2026-12-05' } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [6.641, 46.778] }, properties: { type: 'poi', id: 1111, title: 'Vieux concert', subtitle: 'Concert', objectCategory: 'Concert', text: 'Passé.', href: '/fr/P1111', city: 'Yverdon-les-Bains', region: ['10'], subregion: 'Nord vaudois', dateFrom: '2020-01-01', dateTo: '2020-01-01' } }
      ] })
    + '</script></body></html>';
  const j3lFeatures = extractJ3lFeatures(j3lHtml);
  assert.strictEqual(j3lFeatures.length, 3, 'J3L should extract all embedded #list-data features');
  const j3lRows = j3lScopedRows(j3lFeatures, 30, '2026-08-09');
  assert.strictEqual(j3lRows.length, 1, 'J3L should keep only the in-radius upcoming feature (Cheyres in, Delémont out, past out)');
  assert.strictEqual(j3lRows[0].p.city, 'Cheyres');
  assert.strictEqual(j3lRows[0].startDate, '2026-09-05');
  assert.strictEqual(j3lRows[0].endDate, '2026-09-06', 'J3L multi-day range keeps the end date');
  assert.ok(j3lRows[0].straightKm > 0 && j3lRows[0].straightKm < 30, 'J3L should carry a plausible straight-line distance');
  const j3lEvent = j3lEventFromRow(j3lRows[0]);
  assert.strictEqual(j3lEvent.source, 'j3l');
  assert.strictEqual(j3lEvent.title, 'Fête de la tomate', 'J3L should decode entities in the title');
  assert.strictEqual(j3lEvent.city, 'Cheyres');
  assert.ok(j3lEvent.url.endsWith('/fr/P8765'), 'J3L should build a stable /fr/P<id> detail URL');
  assert.ok(/libre|gratuit/i.test(j3lEvent.priceText), 'J3L should flag entrée libre evidence');
  assert.strictEqual(estimateDistanceKm(j3lEvent), 15, 'J3L Cheyres should resolve a short distance from Yverdon');
  assert.strictEqual(j3lIsoDate('2026-09-05'), '2026-09-05');
  assert.strictEqual(j3lIsoDate('bogus'), null);
  // J3L lakeshore ring (TASK-233): a Neuchâtel-ville lake event (~33 km, in allowlist)
  // is kept while a La Chaux-de-Fonds mountain event (~40 km, NOT in allowlist) at the
  // same band is dropped — proves Street-Food-Festival-type events would surface.
  const j3lLakeHtml = '<html><body><script id="list-data" type="application/json">'
    + JSON.stringify({ type: 'FeatureCollection', features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [6.931, 46.990] }, properties: { type: 'poi', id: 2701, title: 'Neuchâtel Street Food Festival', subtitle: 'Fête, festival', objectCategory: 'Fête, festival', text: 'Food trucks au bord du lac, entrée libre, familial.', href: '/fr/P2701', city: 'Neuchâtel', subregion: 'Littoral neuchâtelois', dateFrom: '2026-08-27', dateTo: '2026-08-30' } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [6.828, 47.100] }, properties: { type: 'poi', id: 2702, title: 'Marché de La Chaux-de-Fonds', subtitle: 'Marché', objectCategory: 'Marché', text: 'Montagnes neuchâteloises.', href: '/fr/P2702', city: 'La Chaux-de-Fonds', subregion: 'Montagnes neuchâteloises', dateFrom: '2026-09-05', dateTo: '2026-09-05' } }
      ] })
    + '</script></body></html>';
  const j3lLakeFeatures = extractJ3lFeatures(j3lLakeHtml);
  const nearOnly = j3lScopedRows(j3lLakeFeatures, 30, '2026-08-01', 30); // no lakeshore ring -> both out of 30 km
  assert.strictEqual(nearOnly.length, 0, 'J3L 30 km ring alone drops both Neuchâtel (~33 km) and La Chaux-de-Fonds (~40 km)');
  const withLake = j3lScopedRows(j3lLakeFeatures, 30, '2026-08-01', 40, SOURCES.j3l.lakeshoreCities);
  assert.strictEqual(withLake.length, 1, 'J3L lakeshore ring keeps only the allowlisted Neuchâtel lake event, not the mountain city');
  assert.strictEqual(withLake[0].p.city, 'Neuchâtel');
  assert.ok(withLake[0].straightKm > 30 && withLake[0].straightKm <= 40, 'J3L Neuchâtel lake event sits in the 30-40 km band');
  const j3lLakeEvent = j3lEventFromRow(withLake[0]);
  assert.strictEqual(j3lLakeEvent.source, 'j3l');
  assert.ok(/street food/i.test(j3lLakeEvent.title), 'J3L lakeshore surfaces the Neuchâtel Street Food Festival title');
  // --- Château de Grandson ---------------------------------------------------
  assert.deepStrictEqual(parseGrandsonChateauDates('Samedi 8 et dimanche 9 août 2026'), [{ startDate: '2026-08-08', endDate: '2026-08-09' }], 'Grandson château contiguous weekend -> multi-day range');
  assert.deepStrictEqual(parseGrandsonChateauDates('12, 16, 19 et 23 août 2026'), [
    { startDate: '2026-08-12', endDate: null }, { startDate: '2026-08-16', endDate: null },
    { startDate: '2026-08-19', endDate: null }, { startDate: '2026-08-23', endDate: null }
  ], 'Grandson château discrete list -> one event per date');
  assert.deepStrictEqual(parseGrandsonChateauDates('Dimanche 1er novembre 2026'), [{ startDate: '2026-11-01', endDate: null }], 'Grandson château single "1er" date');
  assert.deepStrictEqual(parseGrandsonChateauDates('Du 30 août au 2 septembre 2026'), [{ startDate: '2026-08-30', endDate: '2026-09-02' }], 'Grandson château cross-month range');
  assert.deepStrictEqual(parseGrandsonChateauTime('13h30 - 17h00'), { startTime: '13:30', endTime: '17:00' }, 'Grandson château time range');
  assert.deepStrictEqual(parseGrandsonChateauTime('14h00'), { startTime: '14:00', endTime: '' }, 'Grandson château single time');
  const gcListings = extractGrandsonChateauListings(
    '<div class="pb-4 border-b border-neutral-200 md:grid grid-cols-[1fr_2fr_1fr] gap-x-5">'
    + '<a href="https://chateau-grandson.ch/agenda/mon-armoirie-a-moi/" class="block overflow-hidden row-span-2 w-full aspect-3/2"><img></a>'
    + '<a href="https://chateau-grandson.ch/agenda/mon-armoirie-a-moi/" class="text-xl font-medium no-underline">Mon armoirie à moi</a>'
    + '<div class="row-span-2 text-base"><div class="flex flex-col gap-y-4"><div><div class="flex gap-x-2 items-center">'
    + '<div class="font-medium">12, 16, 19 et 23 août 2026</div>'
    + '<div class="relative group/tooltip"><div class="text-xs font-medium"><div>12, 16, 19 et 23 août 2026</div></div></div></div></div>'
    + '<div>13h30 - 17h00</div></div>'
    + '<div class="space-y-2 text-sm"><div class="flex flex-wrap gap-2">'
    + '<div class="px-2 py-1 bg-neutral-100">Initiation</div><div class="px-2 py-1 bg-neutral-100">Tout public</div></div></div></div></div>'
    + '<div class="pb-4 border-b border-neutral-200 md:grid grid-cols-[1fr_2fr_1fr] gap-x-5">'
    + '<a href="https://chateau-grandson.ch/agenda/visite-guidee-du-mois-4/" class="text-xl font-medium no-underline">Visite guidée du mois</a>'
    + '<div class="row-span-2 text-base"><div><div class="font-medium">Dimanche 6 septembre 2026</div></div><div>14h00</div>'
    + '<div class="space-y-2 text-sm"><div class="flex flex-wrap gap-2">'
    + '<div class="px-2 py-1 bg-neutral-100">Gratuit</div><div class="px-2 py-1 bg-neutral-100">Visite</div>'
    + '<div class="px-2 py-1 bg-neutral-100">Dès 10 ans</div></div></div></div></div>'
  );
  assert.strictEqual(gcListings.length, 2, 'Grandson château should extract both cards');
  assert.strictEqual(gcListings[0].title, 'Mon armoirie à moi');
  assert.strictEqual(gcListings[0].dateText, '12, 16, 19 et 23 août 2026', 'Grandson château should read the main date (not the tooltip)');
  assert.strictEqual(gcListings[0].timeText, '13h30 - 17h00');
  assert.deepStrictEqual(gcListings[0].tags, ['Initiation', 'Tout public']);
  assert.ok(gcListings[1].url.endsWith('/agenda/visite-guidee-du-mois-4/'), 'Grandson château should keep the stable detail URL');
  const gcDetail = parseGrandsonChateauDetail(
    '<html><head><script type="application/ld+json" class="yoast-schema-graph">{"@context":"https://schema.org","@graph":[{"@type":"WebPage","description":"Un atelier héraldique pour créer son propre blason au château.","breadcrumb":{}}]}</script></head>'
    + '<main><div><h2>Informations pratiques</h2><div><div><div>Date</div><div>Dimanche 6 septembre 2026</div></div>'
    + '<div><div>Tarifs</div><div>Gratuit</div></div></div></div>'
    + '<a href="https://www.aacg.ch/atelier">Billetterie</a><a href="https://www.instagram.com/chateau_de_grandson/">insta</a></main></html>'
  );
  assert.strictEqual(gcDetail.description, 'Un atelier héraldique pour créer son propre blason au château.', 'Grandson château should read the Yoast description');
  assert.strictEqual(gcDetail.tarifs, 'Gratuit', 'Grandson château should read the Tarifs value');
  assert.strictEqual(gcDetail.externalLink, 'https://www.aacg.ch/atelier', 'Grandson château should keep the first non-social external link');
  const gcEvents = grandsonChateauEventsFromListing(gcListings[0], gcDetail);
  assert.strictEqual(gcEvents.length, 4, 'Grandson château multi-date workshop should expand to 4 occurrences');
  assert.strictEqual(gcEvents[0].source, 'grandsonChateau');
  assert.strictEqual(gcEvents[0].startDate, '2026-08-12T13:30:00+02:00', 'Grandson château should apply the DST-aware local start time');
  assert.strictEqual(gcEvents[0].endDate, '2026-08-12T17:00:00+02:00', 'Grandson château should apply the end time to the same day');
  assert.strictEqual(gcEvents[0].city, 'Grandson');
  assert.strictEqual(gcEvents[0].priceText, 'Gratuit', 'Grandson château should mark the free workshop');
  assert(gcEvents[0].officialSources.some(u => /aacg\.ch/.test(u)), 'Grandson château should keep the external billetterie link');
  assert.strictEqual(estimateDistanceKm(gcEvents[0]), 5, 'Grandson château should resolve the Grandson distance from Yverdon');
  const gcWeekend = grandsonChateauEventsFromListing({ url: 'https://chateau-grandson.ch/agenda/fete-medievale/', title: 'Fête Médiévale', dateText: 'Samedi 8 et dimanche 9 août 2026', timeText: '', tags: ['Initiation', 'Spectacle', 'Tout public'] }, {});
  assert.strictEqual(gcWeekend.length, 1, 'Grandson château weekend festival should stay a single multi-day event');
  assert.strictEqual(gcWeekend[0].startDate, '2026-08-08');
  assert.strictEqual(gcWeekend[0].endDate, '2026-08-09', 'Grandson château weekend keeps the multi-day end date');
  // Maison d'Ailleurs (WordPress REST `activites`): the date lives in the slug — single
  // day `<title>-JJ-MM-AAAA` and same-month range `<title>-J1-J2-MM-AAAA` — while the
  // body enriches horaire/public/prix. The range shape must win over the single shape
  // and a title-trailing number must not be misread as a date token.
  assert.deepStrictEqual(parseMaisonAilleursSlugDate('monstres-en-bd-21-10-2026'), { startDate: '2026-10-21', endDate: null }, 'Maison d’Ailleurs single-day slug');
  assert.deepStrictEqual(parseMaisonAilleursSlugDate('50-ans-musee-2-3-05-2026'), { startDate: '2026-05-02', endDate: '2026-05-03' }, 'Maison d’Ailleurs same-month range slug (range wins over single)');
  assert.strictEqual(parseMaisonAilleursSlugDate('crea-lab-ete-2026'), null, 'Maison d’Ailleurs evergreen slug has no parseable date');
  assert.strictEqual(parseMaisonAilleursSlugDate('atelier-13h-99-13-2026'), null, 'Maison d’Ailleurs slug with an out-of-range month is rejected');
  const mdaLead = maisonAilleursLead('<p>ATELIER KIDS Initie-toi aux bases de la BD. Mercredi 21 octobre 2026, 14h-16h Enfants dès 8 ans CHF 20.- par enfant</p><p>Sur inscription inscription « * » indique les champs nécessaires Nom * Prénom Afghanistan Albanie</p>');
  assert.ok(!/Afghanistan|champs nécessaires/.test(mdaLead), 'Maison d’Ailleurs lead should drop the booking-form boilerplate');
  assert.strictEqual(maisonAilleursTime(mdaLead), '14:00', 'Maison d’Ailleurs should read the first HHhMM start time');
  assert.strictEqual(maisonAilleursAgeText(mdaLead), 'Enfants dès 8 ans', 'Maison d’Ailleurs should capture the "Enfants dès 8 ans" public');
  assert.ok(/CHF\s*20/.test(maisonAilleursPrice(mdaLead)), 'Maison d’Ailleurs should capture the CHF price');
  const mdaEvent = maisonAilleursEventFromRecord({
    slug: 'monstres-en-bd-21-10-2026',
    link: 'https://ailleurs.ch/activites/monstres-en-bd-21-10-2026/',
    title: { rendered: 'Monstres en BD' },
    content: { rendered: '<p>ATELIER KIDS crée une BD d’Halloween. Mercredi 21 octobre 2026, 14h-16h Enfants dès 8 ans CHF 20.- par enfant</p><p>Sur inscription « * » indique les champs nécessaires</p>' }
  });
  assert.strictEqual(mdaEvent.source, 'maisonAilleurs');
  assert.strictEqual(mdaEvent.startDate, '2026-10-21T14:00:00+02:00', 'Maison d’Ailleurs should apply the DST-aware slug date + body time');
  assert.strictEqual(mdaEvent.ageMin, 8, 'Maison d’Ailleurs should parse the minimum age from the body');
  assert.strictEqual(mdaEvent.city, 'Yverdon-les-Bains');
  assert.strictEqual(estimateDistanceKm(mdaEvent), 0, 'Maison d’Ailleurs (Yverdon centre) should resolve to 0 km');
  assert.ok(mdaEvent.tags.includes('science') || mdaEvent.tags.includes('culture'), 'Maison d’Ailleurs should carry a science/culture tag');
  const mdaEvergreen = maisonAilleursEventFromRecord({ slug: 'crea-lab-ete-2026', link: 'https://ailleurs.ch/activites/crea-lab-ete-2026/', title: { rendered: 'Le Crea-lab' }, content: { rendered: '<p>ATELIER KIDS Tous les dimanches des vacances d’été Enfants dès 6 ans</p>' } });
  assert.strictEqual(mdaEvergreen, null, 'Maison d’Ailleurs evergreen/recurring activity without a concrete date is skipped');
  // Laténium (WP REST `event`): the top-level start_date is authoritative; the content
  // lead holds the FR date+horaire sentence right after the « Home » Laténium <title> »
  // breadcrumb. Time is bound to the lead's first ~80 chars so multi-activity week-ends
  // (whose first "de HHh" belongs to a sub-activity) stay date-level. Price cues resolve
  // « visite/activité gratuite mais entrée musée payante » vs a plain free/CHF listing.
  const latDimanche = { rendered: 'Home &raquo; Laténium Dimanche malin Dimanche 13 décembre de 14h à 16h30 L’équipe de médiation vous invite. L’entrée au musée est payante (gratuite pour les enfants jusqu’à 16 ans). Les activités sont gratuites.' };
  assert.strictEqual(lateniumLead(latDimanche.rendered, 'Dimanche malin').slice(0, 22), 'Dimanche 13 décembre d', 'Laténium lead strips breadcrumb + title, keeps the date sentence');
  assert.strictEqual(lateniumTime(lateniumLead(latDimanche.rendered, 'Dimanche malin')), '14:00', 'Laténium reads the event start time from the lead');
  assert.strictEqual(lateniumPrice(lateniumLead(latDimanche.rendered, 'Dimanche malin')), 'Activité gratuite (entrée du musée payante)', 'Laténium free activity but paid museum entry');
  const latEvent = lateniumEventFromRecord({ id: 1, slug: 'dimanche-malin-13-decembre-2026', link: 'https://latenium.ch/event/dimanche-malin-13-decembre-2026/', title: { rendered: 'Dimanche malin &#8211; 13 décembre 2026' }, start_date: '2026-12-13', content: latDimanche, excerpt: { rendered: '' } });
  assert.strictEqual(latEvent.source, 'latenium', 'Laténium event source tag');
  assert.strictEqual(latEvent.startDate, '2026-12-13T14:00:00+01:00', 'Laténium winter start is DST-aware (+01:00) with the lead time');
  assert.strictEqual(latEvent.endDate, null, 'Laténium single record has no end date');
  assert.strictEqual(latEvent.city, 'Hauterive', 'Laténium city is Hauterive');
  assert.strictEqual(estimateDistanceKm(latEvent), 37, 'Laténium resolves to Hauterive 37 km');
  assert.strictEqual(latEvent.url, 'https://latenium.ch/event/dimanche-malin-13-decembre-2026/', 'Laténium keeps the stable /event/<slug>/ URL');
  // Week-end range day: the first "de HHh" is a sub-activity deep in the programme, so the
  // event stays date-level (no spurious time) and the free-visit price is captured.
  const latWeekend = { rendered: 'Home &raquo; Laténium Futurs désirables Samedi 12 et dimanche 13 septembre Au programme du week-end : ateliers. Sous le toit du passé De 11h à 11h30 Visites flash. La visite est gratuite mais l’entrée au musée est payante.' };
  assert.strictEqual(lateniumTime(lateniumLead(latWeekend.rendered, 'Futurs désirables')), '', 'Laténium leaves range-day week-ends date-level (no sub-activity time leak)');
  const latWeekendEv = lateniumEventFromRecord({ id: 2, slug: 'futurs-desirables-12-septembre-2026', link: 'https://latenium.ch/event/futurs-desirables-12-septembre-2026/', title: { rendered: 'Futurs désirables' }, start_date: '2026-09-12', content: latWeekend, excerpt: { rendered: '' } });
  assert.strictEqual(latWeekendEv.startDate, '2026-09-12', 'Laténium range-day week-end is a date-level start (summer, no time)');
  assert.strictEqual(lateniumEventFromRecord({ id: 3, slug: 'x', link: 'https://latenium.ch/event/x/', title: { rendered: 'X' }, start_date: '', content: { rendered: '' } }), null, 'Laténium record without a start_date is skipped');
  // Musée d'Yverdon et région (WordPress `.event-card` agenda): the card-date label
  // carries the FR date (no year on single days) + wall-clock times; the detail page
  // enriches Lieu/Prix. A fixed "now" pins the forward-year inference deterministically.
  const myNow = new Date('2026-08-12T07:00:00Z');
  const myDate = parseMuseeYverdonDate('Dimanche 4 octobre, 10h00-18h00', myNow);
  assert.deepStrictEqual(myDate.occurrences, [{ startDate: '2026-10-04', endDate: null }], 'Musée d’Yverdon single-day card date');
  assert.strictEqual(myDate.startTime, '10:00', 'Musée d’Yverdon should read the start time');
  assert.strictEqual(myDate.endTime, '18:00', 'Musée d’Yverdon should read the end time');
  assert.deepStrictEqual(parseMuseeYverdonDate('Samedi 3 janvier', myNow).occurrences, [{ startDate: '2027-01-03', endDate: null }], 'Musée d’Yverdon should roll a past-month single day to the next year');
  assert.deepStrictEqual(parseMuseeYverdonDate('Du 4 au 12 octobre 2026', myNow).occurrences, [{ startDate: '2026-10-04', endDate: '2026-10-12' }], 'Musée d’Yverdon same-month range');
  assert.deepStrictEqual(parseMuseeYverdonDate('Du 30 août au 2 septembre 2026', myNow).occurrences, [{ startDate: '2026-08-30', endDate: '2026-09-02' }], 'Musée d’Yverdon cross-month range');
  const myListings = extractMuseeYverdonListings(
    '<div class="events-block-container"><div class="c-grid-item event-card">'
    + '<a href="https://musee-yverdon-region.ch/event/11%e1%b5%89-journee-des-chateaux-suisses/" class="card-link">'
    + '<h3 class="card-title">11ᵉ Journée des châteaux suisses</h3>'
    + '<p class="card-date">Dimanche 4 octobre, 10h00-18h00</p>'
    + '<div class="card-excerpt"><p>Plongez dans l’univers fascinant des savoir-faire d’antan au château.</p></div>'
    + '<span class="card-more"> </span></a></div></div>'
  );
  assert.strictEqual(myListings.length, 1, 'Musée d’Yverdon should extract the agenda card');
  assert.strictEqual(myListings[0].title, '11ᵉ Journée des châteaux suisses');
  assert.strictEqual(myListings[0].dateText, 'Dimanche 4 octobre, 10h00-18h00');
  assert.ok(myListings[0].url.endsWith('/event/11%e1%b5%89-journee-des-chateaux-suisses/'), 'Musée d’Yverdon should keep the stable /event/ URL');
  const myDetail = parseMuseeYverdonDetail(
    '<div class="event-infos"><div class="event-meta">Dimanche 4 octobre, 10h00-18h00</div>'
    + '<div class="event-meta">Lieu: Château d\'Yverdon-les-Bains</div>'
    + '<div class="event-meta">Prix: Entrée libre</div></div>'
    + '<div class="entry-content-main"><p>Voyage, voyage ! Laissez-vous guider par le thème du voyage avec des visites et ateliers pour toute la famille.</p><div>Partage: Facebook</div></div>'
  );
  assert.strictEqual(myDetail.lieu, 'Château d\'Yverdon-les-Bains', 'Musée d’Yverdon should read the Lieu meta');
  assert.strictEqual(myDetail.prix, 'Entrée libre', 'Musée d’Yverdon should read the Prix meta');
  assert.ok(/Voyage, voyage/.test(myDetail.description) && !/Partage/.test(myDetail.description), 'Musée d’Yverdon should read the body and drop the share widget text');
  const myEvents = museeYverdonEventsFromListing(myListings[0], myDetail, myNow);
  assert.strictEqual(myEvents.length, 1, 'Musée d’Yverdon single card -> single event');
  assert.strictEqual(myEvents[0].source, 'museeYverdon');
  assert.strictEqual(myEvents[0].startDate, '2026-10-04T10:00:00+02:00', 'Musée d’Yverdon should apply the DST-aware start time');
  assert.strictEqual(myEvents[0].endDate, '2026-10-04T18:00:00+02:00', 'Musée d’Yverdon should apply the end time to the same day');
  assert.strictEqual(myEvents[0].city, 'Yverdon-les-Bains');
  assert.strictEqual(myEvents[0].priceText, 'Entrée libre', 'Musée d’Yverdon should keep the free-entry evidence');
  assert.strictEqual(estimateDistanceKm(myEvents[0]), 0, 'Musée d’Yverdon (Château, centre-ville) should resolve to 0 km');
  // Bibliothèque publique et scolaire d'Yverdon (TYPO3 `news`): the card `a[title]`
  // carries the FR date; the detail `[itemprop=articleBody]` enriches time/price/place.
  assert.deepStrictEqual(
    parseBibliothequeYverdonTitleDate('15.08.2026 | Travelling : performance, lecture & musique'),
    { startDate: '2026-08-15', endDate: null, title: 'Travelling : performance, lecture & musique' },
    'Bibliothèque single-day title date');
  assert.deepStrictEqual(
    parseBibliothequeYverdonTitleDate('Du 13.06 au 20.08.2026 | Exposition Égypte : traces et trouvailles'),
    { startDate: '2026-06-13', endDate: '2026-08-20', title: 'Exposition Égypte : traces et trouvailles' },
    'Bibliothèque range with start year inferred from the end year');
  assert.deepStrictEqual(
    parseBibliothequeYverdonTitleDate('Du 15.12 au 10.01.2027 | Contes d’hiver'),
    { startDate: '2026-12-15', endDate: '2027-01-10', title: 'Contes d’hiver' },
    'Bibliothèque cross-new-year range rolls the start year back');
  assert.strictEqual(parseBibliothequeYverdonTitleDate('Le Coffre à histoires'), null, 'Bibliothèque evergreen title has no parseable date');
  const bplListings = extractBibliothequeYverdonListings(
    '<div class="row news list-article"><div class="col-sm-12"><a title="Le Coffre à histoires" href="/activites/detail/le-coffre-a-histoires">Le Coffre à histoires</a><span class="news-list-category"><span>Activités jeunes</span></span><div itemprop="description"><p>Une lecture d\'albums pour les enfants</p></div></div></div>'
    + '<div class="row news list-article"><div class="col-sm-12"><a title="15.08.2026 | Travelling : performance, lecture &amp; musique" href="/activites/detail/15082026-travelling">15.08.2026 | Travelling</a><span class="news-list-category"><span>Activités adultes</span></span><div itemprop="description"><p>Rendez-vous à La Dérivée</p></div></div></div>'
  );
  assert.strictEqual(bplListings.length, 1, 'Bibliothèque should extract only the dated card (evergreen coffre skipped)');
  assert.strictEqual(bplListings[0].startDate, '2026-08-15');
  assert.strictEqual(bplListings[0].category, 'Activités adultes');
  assert.ok(bplListings[0].url.endsWith('/activites/detail/15082026-travelling'), 'Bibliothèque should keep the stable detail URL');
  const bplDetail = parseBibliothequeYverdonDetail(
    '<div class="news-text-wrap"><div itemprop="articleBody"><p>Ed Wige s’associe à Valérie Niederoest pour une performance à la croisée de la musique et de la littérature.</p><p>Dimanche 15 août / 19h00 / Gratuit</p><p>Aura lieu à La Dérivée (Quai de Nogent), sinon à la bibliothèque en cas de mauvais temps.</p></div></div>'
  );
  assert.strictEqual(bplDetail.timeText, '19h00', 'Bibliothèque should read the first HHhMM time from the body');
  assert.strictEqual(bplDetail.priceText, 'Gratuit', 'Bibliothèque should flag the free entry');
  assert.ok(/La Dérivée/.test(bplDetail.placeText), 'Bibliothèque should capture the "Aura lieu à" place');
  const bplEvent = bibliothequeYverdonEventFromListing(bplListings[0], bplDetail);
  assert.strictEqual(bplEvent.source, 'bibliothequeYverdon');
  assert.strictEqual(bplEvent.startDate, '2026-08-15T19:00:00+02:00', 'Bibliothèque should apply the DST-aware body time to the card date');
  assert.strictEqual(bplEvent.endDate, null, 'Bibliothèque single-day event has no end date');
  assert.strictEqual(bplEvent.city, 'Yverdon-les-Bains');
  assert.strictEqual(bplEvent.priceText, 'Gratuit');
  assert.strictEqual(estimateDistanceKm(bplEvent), 0, 'Bibliothèque d’Yverdon should resolve to 0 km');
  const bplChampPittet = bibliothequeYverdonEventFromListing(
    { url: 'https://bibliotheque.yverdon.ch/activites/detail/champ-pittet', title: 'Bibliothèque et activités au Centre Pro Natura de Champ-Pittet', startDate: '2026-08-27', endDate: '2026-08-30', category: 'Activités jeunes', teaser: 'Activités hors les murs' },
    { description: 'Retrouvez la bibliothèque au Centre Pro Natura de Champ-Pittet.', timeText: '', priceText: '', placeText: '' });
  assert.strictEqual(bplChampPittet.city, 'Cheseaux-Noréaz', 'Bibliothèque hors-les-murs at Champ-Pittet resolves to Cheseaux-Noréaz');
  assert.strictEqual(bplChampPittet.startDate, '2026-08-27', 'Bibliothèque multi-day range stays date-level');
  assert.strictEqual(bplChampPittet.endDate, '2026-08-30');
  assert.strictEqual(estimateDistanceKm(bplChampPittet), 5, 'Bibliothèque Champ-Pittet event resolves to 5 km');

  // --- CACY — Centre d'art contemporain d'Yverdon (TYPO3 tx_news) ---
  const cacyFixedToday = new Date('2026-08-26T07:00:00Z');
  assert.deepStrictEqual(
    parseCacyDateLine('Jeudi 17 septembre à 18h | DÉPART DU CACY', cacyFixedToday),
    { startDate: '2026-09-17T18:00:00+02:00', endDate: null },
    'CACY single dated line applies DST-aware time, year inferred as current');
  assert.deepStrictEqual(
    parseCacyDateLine('Vernissage le 5 février dès 18h30', cacyFixedToday),
    { startDate: '2027-02-05T18:30:00+01:00', endDate: null },
    'CACY past-in-current-year date rolls to next year with winter offset');
  assert.deepStrictEqual(
    parseCacyDateLine('Du 12 au 20 septembre 2026', cacyFixedToday),
    { startDate: '2026-09-12', endDate: '2026-09-20' },
    'CACY explicit range stays date-level');
  const cacyListings = extractCacyListings(
    '<div class="row news list-article articletype-0 col-sm-12" itemscope itemtype="http://schema.org/Article"><div class="col-sm-12 txt-news"><div>'
    + '<a title="VISITE EN PLEIN AIR ET AU SERVICE DE LA CULTURE" target="_top" href="/agenda/detail?tx_news_pi1%5Baction%5D=detail&amp;tx_news_pi1%5Bcontroller%5D=News&amp;tx_news_pi1%5Bnews%5D=4400&amp;cHash=a2c58b08a6ad5c21b05e566dd4a37d0f">'
    + '<div class="teaser-text"><div itemprop="description"><p>Jeudi 17 septembre à 18h | DÉPART DU CACY</p></div></div></a></div></div></div>'
  );
  assert.strictEqual(cacyListings.length, 1, 'CACY extracts the dated news card');
  assert.strictEqual(cacyListings[0].newsId, '4400');
  assert.strictEqual(cacyListings[0].title, 'VISITE EN PLEIN AIR ET AU SERVICE DE LA CULTURE');
  assert.strictEqual(cacyListings[0].url, 'https://www.centre-art-yverdon.ch/agenda/detail?tx_news_pi1%5Bnews%5D=4400', 'CACY keeps a stable cHash-free detail URL');
  const cacyDetail = parseCacyDetail(
    '<div class="news news-single"><div class="article"><div class="page-header"><h1 itemprop="headline">VISITE EN PLEIN AIR ET AU SERVICE DE LA CULTURE</h1>'
    + '<div class="teaser-text" itemprop="description"><p>Jeudi 17 septembre à 18h | DÉPART DU CACY</p></div></div>'
    + '<div class="news-text-wrap" itemprop="articleBody"><p>Partez à la découverte d’un choix d’œuvres du FAV présentes dans l’espace public, en compagnie de l\'équipe scientifique du CACY.<br>Entrée libre, sans inscription</p></div></div></div>'
  );
  assert.strictEqual(cacyDetail.priceText, 'Entrée libre', 'CACY flags the free entry from the body');
  assert.ok(/FAV/.test(cacyDetail.description), 'CACY reads the article body description');
  const cacyEvent = cacyEventFromListing(cacyListings[0], cacyDetail, cacyFixedToday);
  assert.strictEqual(cacyEvent.source, 'cacy');
  assert.strictEqual(cacyEvent.startDate, '2026-09-17T18:00:00+02:00', 'CACY event applies the DST-aware detail time');
  assert.strictEqual(cacyEvent.endDate, null);
  assert.strictEqual(cacyEvent.city, 'Yverdon-les-Bains');
  assert.strictEqual(cacyEvent.priceText, 'Entrée libre');
  assert.strictEqual(estimateDistanceKm(cacyEvent), 0, 'CACY resolves to 0 km (Yverdon-les-Bains)');
  const cacyHorsMurs = cacyEventFromListing(
    { url: 'https://www.centre-art-yverdon.ch/agenda/detail?tx_news_pi1%5Bnews%5D=5000', newsId: '5000', title: 'Finissage', dateLine: 'Samedi 3 octobre 2026 dès 17h' },
    { description: 'Hors les murs : Théâtre Benno Besson. Entrée libre.', dateLine: 'Samedi 3 octobre 2026 dès 17h', priceText: 'Entrée libre', venueText: 'Théâtre Benno Besson' },
    cacyFixedToday);
  assert.ok(/hors les murs : Théâtre Benno Besson/.test(cacyHorsMurs.locationText), 'CACY carries the hors-les-murs venue hint');
  assert.strictEqual(cacyHorsMurs.startDate, '2026-10-03T17:00:00+02:00', 'CACY hors-les-murs single day gets its time');

  // --- La Marive — salle de spectacles d'Yverdon (TYPO3 tx_news) ---
  const laMariveListings = extractLaMariveListings(
    '<div class="gym-list-item"><div class="gym-list-content">'
    + '<div class="gym-list-cat">Danse</div>'
    + '<div class="gym-list-date"><!--24-nov-2026<br />--><!-- original24 novembre 2026-->24-11-2026</div>'
    + '<h2><a href="/manifestations/manifestations-details?tx_news_pi1%5Baction%5D=eventDetail&amp;tx_news_pi1%5Bcontroller%5D=Event&amp;tx_news_pi1%5Bnews%5D=9650&amp;cHash=deadbeef"> Le Lac des Cygnes </a></h2>'
    + '</div></div>'
  );
  assert.strictEqual(laMariveListings.length, 1, 'La Marive extracts the manifestation card');
  assert.strictEqual(laMariveListings[0].newsId, '9650');
  assert.strictEqual(laMariveListings[0].title, 'Le Lac des Cygnes');
  assert.strictEqual(laMariveListings[0].category, 'Danse');
  assert.strictEqual(laMariveListings[0].dateText, '24-11-2026', 'La Marive strips the HTML-comment date decorations');
  assert.strictEqual(laMariveListings[0].url, 'https://lamarive.ch/manifestations/manifestations-details?tx_news_pi1%5Bnews%5D=9650', 'La Marive keeps a stable cHash-free detail URL');
  const laMariveDetail = parseLaMariveDetail(
    '<div class="gym-single-date">10.10.2026 au 10.10.2026 Durée du spectacle 1h20 sans entracte. Age conseillé, dès 6 ans. GRATUIT pour les enfants de moins de 7 ans assis sur les genoux d\'un adulte.</div>'
    + '<div class="gym-single-additional-info">Informations utiles Date : 10.10.2026 au 10.10.2026 Horaire : 17:00 Contact / Billetterie</div>'
  );
  assert.strictEqual(laMariveDetail.startDate, '2026-10-10', 'La Marive reads the authoritative start date from the info block');
  assert.strictEqual(laMariveDetail.endDate, null, 'La Marive collapses a same-day range to a single day');
  assert.strictEqual(laMariveDetail.timeText, '17:00', 'La Marive reads the Horaire');
  assert.ok(/dès 6 ans/.test(laMariveDetail.description), 'La Marive keeps the description after stripping the date prefix');
  assert.ok(/gratuit/i.test(laMariveDetail.priceText), 'La Marive flags the free-under-7 evidence');
  const laMariveEvent = laMariveEventFromListing(
    { url: 'https://lamarive.ch/manifestations/manifestations-details?tx_news_pi1%5Bnews%5D=10001', newsId: '10001', title: 'Arsène Lupin, gentleman illusionniste', dateText: '10-10-2026', category: 'Spectacle / Concert / Théâtre' },
    laMariveDetail);
  assert.strictEqual(laMariveEvent.source, 'laMarive');
  assert.strictEqual(laMariveEvent.startDate, '2026-10-10T17:00:00+02:00', 'La Marive applies the DST-aware detail time');
  assert.strictEqual(laMariveEvent.city, 'Yverdon-les-Bains');
  assert.strictEqual(laMariveEvent.ageMin, 6, 'La Marive extracts "dès 6 ans" as the min age');
  assert.strictEqual(estimateDistanceKm(laMariveEvent), 0, 'La Marive resolves to 0 km (Yverdon-les-Bains)');
  const laMariveNoDetail = laMariveEventFromListing(
    { url: 'https://lamarive.ch/manifestations/manifestations-details?tx_news_pi1%5Bnews%5D=9626', newsId: '9626', title: 'Petits Déjeuners Contacts', dateText: '29-09-2026', category: 'Conférence' },
    {});
  assert.strictEqual(laMariveNoDetail.startDate, '2026-09-29', 'La Marive falls back to the listing date (date-level) without a detail page');

  // --- Vaud.ch (agrégateur cantonal géo-restreint) ---------------------------
  const vaudMapIndex = vaudTourismeMapIndex({ data: { items: [
    { id: '01near-0', title: 'Fête near', lat: 46.78, lng: 6.64 },   // ~0 km Yverdon
    { id: '01far-0', title: 'Show Lausanne', lat: 46.5197, lng: 6.6323 }, // ~29 km
    { id: '01zero-0', title: 'Bad coords', lat: 0, lng: 0 }
  ] } });
  assert.ok(vaudMapIndex.has('01near') && vaudMapIndex.has('01far'), 'Vaud map index keys on the bare ulid (no occurrence suffix)');
  assert.ok(!vaudMapIndex.has('01zero'), 'Vaud map index drops 0/0 placeholder coordinates');
  const vaudCards = parseVaudEventCards(
    '<div class="col-md-6"><a href="https://www.vaud.ch/tourisme/tous-les-evenements/fete-terroir" data-id="01near" class="event-card v2">'
    + '<div class="img-wrap"><div class="event-cat"><span>Gastronomie &amp; vin</span></div></div>'
    + '<div class="event-content"><h3>Fête du terroir</h3><div class="post-meta"><span class="location"><img src="x.svg">Yverdon-les-Bains Région</span></div></div></a></div>');
  assert.strictEqual(vaudCards.length, 1, 'Vaud parses one event card');
  assert.strictEqual(vaudCards[0].id, '01near');
  assert.strictEqual(vaudCards[0].title, 'Fête du terroir');
  assert.strictEqual(vaudCards[0].category, 'Gastronomie & vin');
  assert.strictEqual(vaudCards[0].location, 'Yverdon-les-Bains Région', 'Vaud reads the DMO/region label');
  assert.strictEqual(vaudCards[0].url, 'https://www.vaud.ch/tourisme/tous-les-evenements/fete-terroir');
  // Contiguous days collapse into a range; a gap splits into separate occurrences.
  assert.deepStrictEqual(collapseDateRuns(['2026-09-12', '2026-09-13', '2026-09-14']), [{ startDate: '2026-09-12', endDate: '2026-09-14' }], 'collapseDateRuns merges contiguous days into a range');
  assert.deepStrictEqual(collapseDateRuns(['2026-09-12', '2026-09-19']), [{ startDate: '2026-09-12', endDate: null }, { startDate: '2026-09-19', endDate: null }], 'collapseDateRuns splits non-contiguous days into single occurrences');
  assert.deepStrictEqual(collapseDateRuns(['2026-09-30', '2026-10-01']), [{ startDate: '2026-09-30', endDate: '2026-10-01' }], 'collapseDateRuns bridges a month boundary');
  const vaudNear = vaudTourismeEventsFromGroup({ title: 'Fête du terroir', url: 'https://www.vaud.ch/tourisme/tous-les-evenements/fete-terroir', category: 'Marché', location: 'Yverdon-les-Bains Région', dates: ['2026-09-12', '2026-09-13'] }, vaudMapIndex.get('01near'));
  assert.strictEqual(vaudNear.length, 1, 'Vaud emits one ranged event for two contiguous days');
  assert.strictEqual(vaudNear[0].source, 'vaudTourisme');
  assert.strictEqual(vaudNear[0].startDate, '2026-09-12');
  assert.strictEqual(vaudNear[0].endDate, '2026-09-13');
  assert.ok(/km d'Yverdon/.test(vaudNear[0].sourceProvenance), 'Vaud annotates the straight-line distance');
  const vaudFar = vaudTourismeEventsFromGroup({ title: 'Show Lausanne', url: 'u', category: 'Théâtre', location: 'Lausanne', dates: ['2026-09-12'] }, vaudMapIndex.get('01far'));
  assert.strictEqual(vaudFar.length, 0, 'Vaud geo-filter drops Lausanne (~29 km > 25 km radius)');
  const vaudNoCoords = vaudTourismeEventsFromGroup({ title: 'Orphan', url: 'u', category: '', location: '', dates: ['2026-09-12'] }, undefined);
  assert.strictEqual(vaudNoCoords.length, 0, 'Vaud drops events without map coordinates (cannot geo-scope)');
  assert.strictEqual(vaudTourismeCity('Moudon Tourisme'), 'Moudon', 'Vaud strips the "Tourisme" suffix off a DMO label');
  assert.strictEqual(vaudTourismeCity('Yverdon-les-Bains Région'), 'Yverdon-les-Bains', 'Vaud recognises a known city inside the region label');
  assert.strictEqual(vaudTourismeCity('Vallée de Joux'), 'Vallée de Joux', 'Vaud keeps a multi-word destination brand intact');

  // --- Terre&Nature (agenda nature/terroir romand, WP REST + fiche HTML) ---
  const tnToday = new Date('2026-09-20T12:00:00Z');
  assert.deepStrictEqual(parseTerreNatureDateRange('Du mardi 22 au dimanche 27 septembre 2026', tnToday),
    { startDate: '2026-09-22', endDate: '2026-09-27' }, 'Terre&Nature range takes month+year from the end when the start omits them');
  assert.deepStrictEqual(parseTerreNatureDateRange('Du dimanche 28 juin 2026 au dimanche 10 janvier 2027', tnToday),
    { startDate: '2026-06-28', endDate: '2027-01-10' }, 'Terre&Nature range keeps both printed years across New Year');
  assert.deepStrictEqual(parseTerreNatureDateRange('Du 17 septembre 2026 au 25 avril', tnToday),
    { startDate: '2026-09-17', endDate: '2027-04-25' }, 'Terre&Nature rolls the end year when only the start year is printed');
  assert.deepStrictEqual(parseTerreNatureDateRange('Samedi 26 septembre 2026', tnToday),
    { startDate: '2026-09-26', endDate: null }, 'Terre&Nature parses a single dated day');
  assert.deepStrictEqual(parseTerreNatureDateRange('Les 19 et 20 septembre', tnToday),
    { startDate: '2026-09-19', endDate: '2026-09-20' }, 'Terre&Nature infers the year on a "Les N et N" two-day range');
  assert.deepStrictEqual(parseTerreNatureDateRange(''), { startDate: null, endDate: null }, 'Terre&Nature returns no date on an empty line');
  assert.deepStrictEqual(terreNatureLocation('Saint-Leonard (VS) (VS)'), { city: 'Saint-Leonard', canton: 'VS', nationwide: false }, 'Terre&Nature collapses the CMS-duplicated canton suffix');
  assert.deepStrictEqual(terreNatureLocation('sainte-croix (VD)'), { city: 'Sainte-Croix', canton: 'VD', nationwide: false }, 'Terre&Nature title-cases an all-lowercase commune');
  assert.deepStrictEqual(terreNatureLocation('Dans toute la Suisse (VD)'), { city: '', canton: 'VD', nationwide: true }, 'Terre&Nature flags the nationwide pseudo-location');
  assert.strictEqual(terreNatureWithinScope('Orbe', 'VD').keep, true, 'Terre&Nature keeps a gazetteer commune inside the radius');
  assert.strictEqual(terreNatureWithinScope('Saignelégier', 'JU').keep, false, 'Terre&Nature drops a gazetteer commune beyond the radius');
  assert.strictEqual(terreNatureWithinScope('Commune-Inconnue', 'VD').keep, true, 'Terre&Nature keeps an unmapped commune in a neighbouring canton');
  assert.strictEqual(terreNatureWithinScope('Commune-Inconnue', 'VS').keep, false, 'Terre&Nature drops an unmapped commune in a distant canton');
  // An amount printed next to "entrée libre (enfants)" is a paid event, not a free one.
  assert.strictEqual(terreNaturePractical('À voir jusqu’au 1er janvier 2027 au Laténium. Entrée : 12 fr. (adultes), entrée libre (enfants).').priceText,
    '12 fr. (adultes), entrée libre (enfants).', 'Terre&Nature reads the amount instead of claiming free entry');
  assert.strictEqual(terreNaturePractical('Jusqu’au 1er novembre, Centre Pro Natura de Champ-Pittet. Entrée libre.').priceText,
    'Gratuit / entrée libre (à confirmer)', 'Terre&Nature flags a genuinely free entry');
  assert.strictEqual(terreNaturePractical('Le 21 septembre, de 10h à 15h. Entrée libre.').timeText, '10:00', 'Terre&Nature normalises an hour-only time to HH:MM');
  assert.strictEqual(terreNaturePractical('De 9h30 à 11h45, sur réservation.\nPrix: 40-60 frs.').timeText, '9:30', 'Terre&Nature keeps the minutes when printed');
  const tnHtml = '<article>'
    + '<div><a href="" class="font-medium lg:text-22 flex-1 text-tn-dark-green"> Du vendredi 18  au dimanche 20 septembre 2026 </a></div>'
    + '<h1>Estavayer 1470 - Grande fête médiévale</h1>'
    + '<div class="mt-3 xl:text-22">Immersion médiévale au château de Chenaux.</div>'
    + '<span class="text-14 lg:text-18 font-semibold text-tn-dark-green"> Estavayer-le-Lac (FR) </span>'
    + '<div class="wysiwyg is-highlighted"><p>Au programme: un marché, des artisans et des visites du donjon.</p>'
    + '<p>Du 18 au 20 septembre, prix d’entrée à la Fête: 15 fr. (adultes). Spectacle gratuit.</p>'
    + '<p>Plus de renseignements: <a href="https://estavayer1470.ch">estavayer1470.ch</a> et <a href="https://www.terrenature.ch/abo">notre abo</a></p></div></article>';
  const tnFields = extractTerreNatureDetailFields(tnHtml);
  assert.strictEqual(tnFields.dateText, 'Du vendredi 18 au dimanche 20 septembre 2026', 'Terre&Nature reads the date line before the h1');
  assert.strictEqual(tnFields.locationText, 'Estavayer-le-Lac (FR)', 'Terre&Nature reads the commune line after the h1');
  assert.deepStrictEqual(tnFields.links, ['https://estavayer1470.ch'], 'Terre&Nature keeps only external organiser links');
  const tnNear = terreNatureEventFromDetail(tnHtml, { link: 'https://www.terrenature.ch/agenda/estavayer-1470-grande-fete-medievale/', title: { rendered: 'Estavayer 1470 &#8211; Grande fête médiévale' } }, { today: tnToday });
  assert.ok(tnNear && tnNear.event, 'Terre&Nature emits an event for an in-scope commune');
  assert.strictEqual(tnNear.event.source, 'terreNature');
  assert.strictEqual(tnNear.event.startDate, '2026-09-18', 'Terre&Nature leaves a multi-day range at date level (per-day hours are not the range start)');
  assert.strictEqual(tnNear.event.endDate, '2026-09-20');
  assert.strictEqual(tnNear.event.city, 'Estavayer-le-Lac');
  assert.strictEqual(tnNear.event.priceText, '15 fr. (adultes). Spectacle gratuit.', 'Terre&Nature lifts the price from the practical-info paragraph');
  assert.ok(tnNear.event.officialSources.includes('https://estavayer1470.ch'), 'Terre&Nature carries the organiser link as an official source');
  assert.ok(/22 km d'Yverdon/.test(tnNear.event.sourceProvenance), 'Terre&Nature annotates the gazetteer distance');
  const tnFar = terreNatureEventFromDetail(tnHtml.replace('Estavayer-le-Lac (FR)', 'Saint-Maurice (VS)'), { link: 'u' }, { today: tnToday });
  assert.deepStrictEqual([tnFar.outOfScope, !!tnFar.event], [true, false], 'Terre&Nature drops an out-of-radius commune');
  const tnSingle = terreNatureEventFromDetail(
    tnHtml.replace('Du vendredi 18  au dimanche 20 septembre 2026', 'Lundi 21 septembre 2026')
      .replace('Du 18 au 20 septembre, prix d’entrée à la Fête: 15 fr. (adultes). Spectacle gratuit.', 'Le 21 septembre, de 10h à 15h. Entrée libre.'),
    { link: 'u' }, { today: tnToday });
  assert.strictEqual(tnSingle.event.startDate, '2026-09-21T10:00:00+02:00', 'Terre&Nature pins a DST-aware start time on a single-day entry');
  assert.strictEqual(tnSingle.event.priceText, 'Gratuit / entrée libre (à confirmer)');
  assert.strictEqual(terreNatureEventFromDetail(tnHtml.replace('Du vendredi 18  au dimanche 20 septembre 2026', 'Prochainement'), { link: 'u' }, { today: tnToday }), null, 'Terre&Nature skips a fiche with no parsable date');

  const nvtToday = new Date('2026-09-27T12:00:00Z');
  assert.deepStrictEqual(parseNeuchatelVinsTerroirDate('01 janvier 2026 – 31 décembre 2026', nvtToday), { startDate: '2026-01-01', endDate: '2026-12-31' }, 'NVT parses a fully dated dash range');
  assert.deepStrictEqual(parseNeuchatelVinsTerroirDate('24 – 25 octobre 2026', nvtToday), { startDate: '2026-10-24', endDate: '2026-10-25' }, 'NVT carries month+year from the range end');
  assert.deepStrictEqual(parseNeuchatelVinsTerroirDate('30 décembre – 02 janvier 2027', nvtToday), { startDate: '2026-12-30', endDate: '2027-01-02' }, 'NVT rolls a range across New Year');
  assert.deepStrictEqual(parseNeuchatelVinsTerroirDate('03 octobre 2026', nvtToday), { startDate: '2026-10-03', endDate: null }, 'NVT parses a single day');
  assert.deepStrictEqual(parseNeuchatelVinsTerroirDate('Date à confirmer', nvtToday), { startDate: null, endDate: null });
  assert.strictEqual(neuchatelVinsTerroirPlace('Adresse Rue Vallier 1 2088 Cressier (NE)').city, 'Cressier', 'NVT reads the commune after the NPA and drops the canton');
  assert.strictEqual(neuchatelVinsTerroirPlace('Restaurant La Maison du Prussien à Neuchâtel').city, 'Neuchâtel', 'NVT reads the commune after « à »');
  assert.deepStrictEqual([neuchatelVinsTerroirPlace('Mycorama', 'Cernier').city, neuchatelVinsTerroirPlace('Mycorama', 'Cernier').keep], ['Cernier', true], 'NVT uses the second place line and keeps Val-de-Ruz');
  assert.deepStrictEqual([neuchatelVinsTerroirPlace('Espace Gruyère / Bulle').city, neuchatelVinsTerroirPlace('Espace Gruyère / Bulle').keep], ['Bulle', false], 'NVT drops a far salon');
  assert.strictEqual(neuchatelVinsTerroirPlace('Route de la Noyère 10 1185 Mont-sur-Rolle').keep, false, 'NVT drops La Côte (Rolle, 50 km)');
  assert.strictEqual(neuchatelVinsTerroirPlace('', 'Dans tout le canton de Neuchâtel').cantonWide, true, 'NVT keeps canton-wide Caves Ouvertes');
  assert.strictEqual(neuchatelVinsTerroirPlace('Dans toute la Suisse').nationwide, true);
  assert.strictEqual(neuchatelVinsTerroirPractical(['Tout est compris dans le tarif.']).priceText, '', 'NVT does not invent a price');
  assert.strictEqual(neuchatelVinsTerroirPractical(['Entrée : 12 fr. adultes, gratuit pour les enfants']).priceText, 'Entrée : 12 fr. adultes, gratuit pour les enfants', 'NVT never calls a line with an amount free');
  const nvtCard = (date, title, body, place, second = '', slug = 'x') => '<div class="grid-item lg:w-1/3 p-4"><div class="border"><div class="p-3 bg-gray-100">'
    + `<p class="mt-3 uppercase text-primary text-xl font-bold">${date}</p><h4 class="text-3xl">${title}</h4><p class="text-light mb-2"></p><p>${body}</p>`
    + `<div class="mt-3 text-primary text-sm flex items-center"><i class="fad fa-map-marker"></i><p class="ml-3 text-primary text-sm mb-0 "><span class="uppercase">${place}</span><br>${second}</p></div>`
    + `<!-- <a class="absolute" href="https://neuchatel-vins-terroir.ch/evenement/${slug}/"></a> --></div></div></div>`;
  const nvtHtml = '<div class="grid--masonry"><!--fwp-loop-->'
    + nvtCard('05 juin 2026 – 31 octobre 2026', 'Caveau de dégustation des vins de Boudry', '<p class="wp-block-paragraph">Terrasse panoramique.</p><h2 class="wp-block-heading">Horaires d&rsquo;ouverture</h2><ul><li>Vendredi : 17h00 à 20h30</li></ul>', 'Ruelle du Château · 2017 Boudry', '', 'caveau-boudry')
    + nvtCard('24 – 25 octobre 2026', 'Marché du terroir', '<p class="wp-block-paragraph">Au programme : plusieurs activités pour petits et grands.</p><p class="wp-block-paragraph">Dégustation des vins : CHF 10.–<br>Balade à poney : CHF 5.– – dimanche de 11h à 15h</p><p class="wp-block-paragraph"><strong>Entrée libre – Venez partager un week-end gourmand !</strong></p><div class="wp-block-button"><a href="https://mycorama.ch/">Plus d&rsquo;informations</a></div>', 'Mycorama ', 'Cernier ', 'marche-du-terroir')
    + nvtCard('03 octobre 2026', 'Journée découverte au Pays des Fées', '<p>Déroulement de la journée</p><p>09h50 départ de Neuchâtel à bord du train Nostalgie<br />10h52 arrivée à la Presta</p>', 'Neuchâtel', 'Place de la gare 1', 'journee-decouverte-au-pays-des-fees-4')
    + nvtCard('02 – 06 décembre 2026', 'Salon Goûts et Terroirs', '<p>Salon à Bulle.</p>', 'Espace Gruyère / Bulle', '', 'salon')
    + nvtCard('23 – 24 avril 2027', 'Caves Ouvertes neuchâteloises 2027', '<p class="wp-block-paragraph">De Vaumarcus au Landeron, une quarantaine de domaines.</p>', '', 'Dans tout le canton de Neuchâtel ', 'caves-ouvertes-neuchateloises-2027')
    + nvtCard('Prochainement', 'Sans date', '<p>?</p>', 'Neuchâtel')
    + '</div>';
  const nvtCards = extractNeuchatelVinsTerroirCards(nvtHtml);
  assert.strictEqual(nvtCards.length, 6, 'NVT reads every agenda card');
  assert.strictEqual(nvtCards[1].url, 'https://neuchatel-vins-terroir.ch/evenement/marche-du-terroir/', 'NVT recovers the fiche URL from the commented-out card link');
  assert.deepStrictEqual(nvtCards[1].links, ['https://mycorama.ch/'], 'NVT keeps only external organiser links');
  assert.deepStrictEqual([nvtCards[1].placePrimary, nvtCards[1].placeSecondary], ['Mycorama', 'Cernier']);
  const nvtResults = nvtCards.map(c => neuchatelVinsTerroirEventFromCard(c, { today: nvtToday }));
  assert.deepStrictEqual(nvtResults[0], { skipped: 'venue' }, 'NVT skips permanent caveau opening hours');
  const nvtMarket = nvtResults[1].event;
  assert.strictEqual(nvtMarket.source, 'neuchatelVinsTerroir');
  assert.deepStrictEqual([nvtMarket.startDate, nvtMarket.endDate, nvtMarket.city], ['2026-10-24', '2026-10-25', 'Cernier'], 'NVT leaves a multi-day market at date level');
  assert.strictEqual(nvtMarket.priceText, 'Entrée libre ; payant sur place : Dégustation des vins : CHF 10.– · Balade à poney : CHF 5.– – dimanche de 11h à 15h', 'NVT reports free entry and the paid on-site activities split on <br>');
  assert.strictEqual(nvtMarket.ageText, 'tout public / famille (petits et grands)', 'NVT lifts the « petits et grands » family cue');
  assert.ok(/~47 km d'Yverdon/.test(nvtMarket.sourceProvenance), 'NVT annotates the gazetteer distance');
  assert.strictEqual(nvtResults[2].event.startDate, '2026-10-03T09:50:00+02:00', 'NVT pins a single-day start from a programme line');
  assert.strictEqual(nvtResults[2].event.locationText, 'Neuchâtel, Place de la gare 1');
  assert.strictEqual(nvtResults[3].skipped, 'scope', 'NVT drops an out-of-radius salon');
  assert.deepStrictEqual([nvtResults[4].event.startDate, nvtResults[4].event.locationText], ['2027-04-23', 'Vignoble neuchâtelois (tout le canton)'], 'NVT keeps canton-wide Caves Ouvertes');
  assert.strictEqual(nvtResults[5], null, 'NVT skips an undated card');
  const alc = (title, description = '') => isAdultAlcoholFocused({ title, description });
  assert.strictEqual(alc('Accords mets et vins avec le Domaine de La Grillette', 'Une soirée placée sous le signe de la découverte.'), true, 'a food-and-wine pairing stays adult-focused');
  assert.strictEqual(alc('Accords diVins – Vins & Fromages', 'Le domaine fête ses 20 ans.'), true, 'a « fête » in a tasting description does not exempt it (title-only happening cue)');
  assert.strictEqual(alc('Dégustation de l’Œil de Perdrix'), true);
  assert.strictEqual(alc('Caves Ouvertes neuchâteloises 2027', 'Une quarantaine de domaines.'), false, 'caves ouvertes are a Johan taste signal, not a rejection');

  // --- La Lanterne Magique / La Petite Lanterne (TASK-204, Johan 2026-10-28) ---
  assert.deepStrictEqual(parseLanterneDate('Samedi\n 07\n novembre\n 2026 11:00'), { date: '2026-11-07', time: '11:00' }, 'Lanterne parses a multi-line Petite Lanterne <date>');
  assert.deepStrictEqual(parseLanterneDate('10 mars 2027 '), { date: '2027-03-10', time: '' }, 'Lanterne parses a bare club date (nbsp tolerated)');
  assert.strictEqual(parseLanterneDate('mercredi 13:30'), null, 'Lanterne refuses a date without day+month+year');
  const lanterneClubHtml = `<html><head><meta name="description" content="Le club de cinéma des 6-12 ans"></head><body>
    <main><div id="club_detail"><div class="rangee_titre"><h2>Yverdon-les-Bains</h2>
      <div class="sur_titre_section_date">mercredi : 13:30/15:30 <br>Cinéma Bel-Air<br>Place Bel-Air 6</div></div>
      <ol><li class="liste_dates">04 novembre 2026</li><li class="liste_dates">02 décembre 2026</li></ol>
      <ol><li class="liste_dates">10 mars 2027&nbsp;<img class="audio-description blanc" alt="audio description" src="x.png"></li></ol>
      <div id="collapse_infos"><p>Cinéma Bel-Air, 30 minutes avant les séances</p><p>Prix: CHF 40.– pour les 8 séances de la saison (CHF 30.– pour le 2e enfant)</p></div>
    </div>
    <div class="why-side-nav"><p class="petits_paragraphes">Adaptation réussie d’un livre de Roald Dahl.</p></div>
    <h3>Prochaine séance</h3><h2> Matilda </h2><h3>Mercredi 04 novembre 2026</h3></main></body></html>`;
  const lanterneClub = parseLanterneMagiqueClub(lanterneClubHtml);
  assert.deepStrictEqual(lanterneClub.dates.map(d => d.date), ['2026-11-04', '2026-12-02', '2027-03-10'], 'Lanterne club lists every season date');
  assert.deepStrictEqual(lanterneClub.dates.map(d => d.audioDescription), [false, false, true], 'Lanterne flags the audio-description séance');
  assert.deepStrictEqual([lanterneClub.startTime, lanterneClub.secondTime, lanterneClub.weekday, lanterneClub.ageText], ['13:30', '15:30', 'mercredi', '6-12 ans'], 'Lanterne club schedule + age');
  assert.deepStrictEqual(lanterneClub.nextFilm, { title: 'Matilda', date: '2026-11-04' }, 'Lanterne reads the next film under « Prochaine séance »');
  assert.ok(/^CHF 40\.– pour les 8 séances/.test(lanterneClub.priceText), 'Lanterne reads the season tariff');
  const lanterneToday = new Date('2026-11-02T00:00:00Z');
  // --- Romainmôtier-Envy (WordPress accordion commune agenda) ---
  const rmItem = (id, filters, date, title, city, body) => `<li class="item blue" id="post-${id}" data-filters='${filters}'><div class="container grid-flex align-center"><div class="grid-3"><p class="postmetadata"><span class="date">
    ${date}   </span></p></div><div class="grid-9"><h4 class="h3 selector">
    ${title}<br><span class="city">${city}</span><span class="icon"></span></h4></div></div><div class="container dropdown blue"><div class="grid-9"><p class="wp-block-paragraph">${body}</p></div></div></li>`;
  const rmHtml = `<html><body><ul class="accordion">${[
    rmItem(1, 'romainmotier-envy', '12.12.2026', 'Distribution des Sapins de Noël', 'Romainmôtier-Envy', 'La distribution aura lieu le <strong>samedi 12 décembre 2026 dès 10h30</strong> sur la place du Bourg. Café, vin chaud. Sapins offerts par la Commune.'),
    rmItem(2, '', '23.12.2026 – 08.01.2027', 'Fermeture hivernale du bureau communal', '', 'Le bureau communal sera fermé.'),
    rmItem(3, 'romainmotier-envy', '27.01.2027', 'Après-midi des aînés', 'Romainmôtier-Envy', 'Invitation_apres_midi Télécharger'),
    rmItem(4, 'romainmotier-envy', '08.10.2027 – 10.10.2027', 'Les Sonnailles 2027', 'Romainmôtier-Envy', 'Foire populaire avec animations à Champbaillard. Entrées payantes, du vendredi midi au dimanche soir 17h.'),
    rmItem(5, 'romainmotier-envy', '24.01.2027', 'RepairMôtier – Repair Café', 'Romainmôtier-Envy', 'Réparez jouets et vélos gratuitement. 24 janvier 2027 de 14h à 17h.'),
    rmItem(6, 'romainmotier-envy', '01.11.2026', 'Passé', 'Romainmôtier-Envy', 'Déjà fini.')
  ].join('')}</ul></body></html>`;
  const rmListings = extractRomainmotierListings(rmHtml);
  assert.strictEqual(rmListings.length, 6, 'Romainmôtier: one listing per accordion item');
  assert.strictEqual(rmListings[0].title, 'Distribution des Sapins de Noël', 'Romainmôtier: title excludes city/icon spans');
  assert.strictEqual(rmListings[0].url, 'https://romainmotier.ch/actualite-manifestations/agenda/#post-1', 'Romainmôtier: stable per-item URL');
  assert.deepStrictEqual([rmListings[1].startDate, rmListings[1].endDate], ['2026-12-23', '2027-01-08'], 'Romainmôtier: date range parsed');
  assert.strictEqual(romainmotierDate('x 05.03.2027'), '2027-03-05');
  const rmToday = new Date('2026-12-08T09:30:00Z');
  const rmEvents = rmListings.map(l => romainmotierEventFromListing(l, rmToday)).filter(Boolean);
  assert.deepStrictEqual(rmEvents.map(e => e.title), ['Distribution des Sapins de Noël', 'Les Sonnailles 2027', 'RepairMôtier – Repair Café'], 'Romainmôtier: skips bureau/aînés/past items');
  assert.strictEqual(rmEvents[0].startDate, '2026-12-12T10:30:00+01:00', 'Romainmôtier: winter DST time from free text');
  assert.strictEqual(rmEvents[0].locationName, 'Place du Bourg');
  assert.ok(/Gratuit/.test(rmEvents[0].priceText), 'Romainmôtier: free sapins');
  assert.strictEqual(rmEvents[1].startDate, '2027-10-08', 'Romainmôtier: multi-day stays date-level');
  assert.strictEqual(rmEvents[1].endDate, '2027-10-10');
  assert.strictEqual(rmEvents[1].locationName, 'Champbaillard');
  assert.ok(/payante/.test(rmEvents[1].priceText), 'Romainmôtier: paid entry noted');
  assert.strictEqual(rmEvents[2].startDate, '2027-01-24T14:00:00+01:00');
  assert.strictEqual(estimateDistanceKm(rmEvents[0]), 20, 'Romainmôtier resolves to ~20 km');
  assert.notStrictEqual(rmEvents[0].id, rmEvents[2].id, 'Romainmôtier: distinct stable ids');
  assert.strictEqual(extractRomainmotierListings('<html><body>rien</body></html>').length, 0, 'Romainmôtier: markup change → 0 listings');
  // --- Oron (Quicksite + Elasticsearch XHR fragment) ---
  const oronCard = (id, day, month, title, org, place) => `<div class="col-12 col-md-6 col-lg-4 d-flex"><div class="card w-100" data-qsedit data-qsedit-editnode="${id}"><div class="card-header"><div class="row"><div class="col-auto text-uppercase"><div class="display-1 fw-lighter">${day}</div><div class="h6 mt-n2"><small>
    ${month}
  </small></div></div></div></div><div class="card-body px-4"><h4><a href="https://www.oron.ch/n${id}" class="link-dark stretched-link" title="${title}">${title}</a></h4><p>${org}</p></div><div class="card-footer p-4"><span class="fw-bold mt-4"><i class="fas fa-map-marker me-1 text-primary"></i>
    ${place}
  </span></div></div></div>`;
  const oronHtml = `<div class="tplEvents"><div class="row g-5">${[
    oronCard(5654, 20, 'décembre', 'Concert de Noël', 'Chœurs mixtes Crescendo et Dompierre', 'Palézieux - Temple'),
    oronCard(5490, 31, 'décembre', 'Jeux du mois', 'Société de développement de Palézieux', 'Palézieux - Foyer de paroisse'),
    oronCard(6313, 29, 'janvier', 'Repas partage', 'Palme d\'Or', 'Ecoteaux - Restaurant La Piazza'),
    oronCard(6320, 21, 'avril', 'Fête villageoise des enfants', 'Société de jeunesse', 'Morges'),
    oronCard(6340, 17, 'novembre', 'Animation à définir', '', 'Ecoteaux - Grande salle'),
    oronCard(6311, 11, 'mars', 'Assemblée générale statutaire', 'Club', 'Oron-la-Ville - Cafétéria du centre sportif'),
    oronCard(6301, 5, 'février', 'Soirée jeux gratuite pour enfants', 'Ludothèque', 'Lieu à préciser'),
    oronCard(6002, 3, 'décembre', 'Déjà passé', 'X', 'Oron-la-Ville - Salle')
  ].join('')}</div></div>`;
  const oronListings = extractOronListings(oronHtml);
  assert.strictEqual(oronListings.length, 8, 'Oron: one listing per card');
  assert.deepStrictEqual([oronListings[0].id, oronListings[0].day, oronListings[0].month, oronListings[0].place, oronListings[0].url, oronListings[0].organizer],
    ['5654', 20, '12', 'Palézieux - Temple', 'https://www.oron.ch/n5654', 'Chœurs mixtes Crescendo et Dompierre'], 'Oron: card fields (month in letters, no year)');
  assert.strictEqual(extractOronListings('<html><body>Veuillez saisir un critère</body></html>').length, 0, 'Oron: API param change → 0 listings');
  assert.deepStrictEqual(parseOronIcal('BEGIN:VTIMEZONE\nDTSTART:20260118T092936\nEND:VTIMEZONE\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:20261220\nEND:VEVENT'), { startDate: '2026-12-20', endDate: null }, 'Oron: year only from iCal VALUE=DATE (VTIMEZONE ignored)');
  assert.deepStrictEqual(parseOronIcal('DTSTART;VALUE=DATE:20270107\nDTEND;VALUE=DATE:20270109\n'), { startDate: '2027-01-07', endDate: '2027-01-09' });
  assert.deepStrictEqual(parseOronIcal(''), { startDate: null, endDate: null });
  assert.deepStrictEqual(parseOronTime('17h00 - 19h00'), { start: '17:00', end: '19:00' });
  assert.deepStrictEqual(parseOronTime('dès 14h00'), { start: '14:00', end: null });
  assert.deepStrictEqual(parseOronTime('13h45-16h30'), { start: '13:45', end: '16:30' });
  assert.deepStrictEqual(parseOronTime('20h'), { start: '20:00', end: null });
  assert.deepStrictEqual(parseOronTime(''), { start: null, end: null });
  const oronDetail = parseOronDetail(`<article><h1>Concert de Noël</h1><p><i class="fas fa-clock p
    me-2"></i>17h00 - 19h00</p><p><i class="fas fa-envelope me-2"></i><a href="mailto:info@choeur-crescendo.ch">info@choeur-crescendo.ch</a></p><p class="p-3 mt-5 border-start border-3 border-primary">Chœurs mixtes Crescendo et Dompierre</p><a href="https://choeur-crescendo.ch/" class="btn btn-primary btn-lg">Site Internet</a></article>`);
  assert.deepStrictEqual([oronDetail.start, oronDetail.end, oronDetail.website, oronDetail.email], ['17:00', '19:00', 'https://choeur-crescendo.ch/', 'info@choeur-crescendo.ch'], 'Oron: detail time/site/mail');
  const oronToday = new Date('2026-12-14T00:00:00Z');
  const oronIcal = { 5654: '2026-12-20', 5490: '2026-12-31', 6313: '2027-01-29', 6320: '2027-04-21', 6340: '2027-11-17', 6311: '2027-03-11', 6301: '2027-02-05', 6002: '2026-12-03' };
  const oronEvents = oronListings.map(l => oronEventFromListing(l, l.id === '5654' ? { ...oronDetail, ical: { startDate: oronIcal[l.id] } } : { ical: { startDate: oronIcal[l.id] } }, oronToday)).filter(Boolean);
  assert.deepStrictEqual(oronEvents.map(e => e.title), ['Concert de Noël — Chœurs mixtes Crescendo et Dompierre', 'Jeux du mois — Société de développement de Palézieux', 'Fête villageoise des enfants', 'Soirée jeux gratuite pour enfants'], 'Oron: skips senior clubs, placeholders (à définir), AG, past events; generic short titles get the organizer');
  assert.strictEqual(oronEvents[0].startDate, '2026-12-20T17:00:00+01:00', 'Oron: winter DST time from detail');
  assert.strictEqual(oronEvents[0].endDate, '2026-12-20T19:00:00+01:00', 'Oron: end time from range');
  assert.strictEqual(oronEvents[0].locationName, 'Temple');
  assert.strictEqual(oronEvents[0].city, 'Palézieux');
  assert.strictEqual(oronEvents[1].startDate, '2026-12-31', 'Oron: no detail → date-level');
  assert.strictEqual(oronEvents[2].startDate, '2027-04-21', 'Oron: other-town outing stays date-level');
  assert.strictEqual(oronEvents[3].city, 'Oron', 'Oron: « Lieu à préciser » → commune');
  assert.ok(/gratuit|libre/i.test(oronEvents[3].priceText), 'Oron: free price evidence');
  assert.ok(oronEvents[0].officialSources.includes('https://choeur-crescendo.ch/'), 'Oron: organizer website kept as official source');
  assert.strictEqual(estimateDistanceKm(oronEvents[0]), 38, 'Oron: Palézieux ~38 km');
  assert.strictEqual(estimateDistanceKm(oronEvents[3]), 40, 'Oron: commune ~40 km');
  assert.strictEqual(new Set(oronEvents.map(e => e.id)).size, oronEvents.length, 'Oron: distinct stable ids');
  assert.strictEqual(oronEventFromListing(oronListings[0], {}, oronToday), null, 'Oron: no iCal year → dropped rather than guessed');
  // --- Lucens (Quicksite CMS commune agenda) ---
  assert.strictEqual(parseQuicksiteDateHolder('13 Nov 2026'), '2026-11-13');
  assert.strictEqual(parseQuicksiteDateHolder('5 Déc 2026'), '2026-12-05', 'accented abbreviated month');
  assert.strictEqual(parseQuicksiteDateHolder('7 Fév 2027'), '2027-02-07');
  assert.strictEqual(parseQuicksiteDateHolder('n’importe quoi'), null);
  assert.strictEqual(quicksiteWindowQuery(new Date('2026-11-16T00:00:00Z')), 'dtmFrom=16.11.2026&dtmTo=16.11.2027');
  const qsListHtml = `<div class="row lazy-container" data-pagecount="2"><script>lngCurrentNodeFK = 18</script>
    <div class="col"><div class="card card-style2"><div class="card_img"><a class="bg-img" href="/N7952/sdl-expo.html"></a></div>
      <div class="date-holder"><span>13</span> Nov 2026</div><div class="date-holder dtmEndDate"><span>15</span> Nov 2026</div>
      <div class="card-block"><a href="/N7952/sdl-expo.html"><h3 class="card-title">SDL - Expo art et peinture</h3></a><span>Exposition au Centre paroissial. Samedi 14 de 10h00-18h00</span></div></div></div>
    <div class="col"><div class="card card-style2"><div class="card_img"><a class="bg-img" href="/N7951/ateliers-bachata.html"></a></div>
      <div class="date-holder"><span>21</span> Nov 2026</div>
      <div class="card-block"><a href="/N7951/ateliers-bachata.html"><h3 class="card-title">Ateliers Bachata et Salsa</h3></a><span>Dès 19h00 au Casino-Stand. Gratuit pour les enfants.</span></div></div></div>
    <div class="col"><div class="card card-style2"><div class="date-holder"><span>23</span> Nov 2026</div><div class="card-block"><a href="/N7924/poste-mobile.html"><h3 class="card-title">Poste mobile - 23.11.2026</h3></a></div></div></div></div>`;
  const qsListings = extractQuicksiteListings(qsListHtml, 'https://www.lucens.ch');
  assert.strictEqual(qsListings.length, 3);
  assert.strictEqual(qsListings[0].id, '7952');
  assert.strictEqual(qsListings[0].startDate, '2026-11-13');
  assert.strictEqual(qsListings[0].endDate, '2026-11-15');
  assert.strictEqual(qsListings[1].endDate, null);
  assert.strictEqual(qsListings[1].url, 'https://www.lucens.ch/N7951/ateliers-bachata.html');
  assert.deepStrictEqual(parseQuicksiteMeta(qsListHtml), { pageCount: 2, node: '18' });
  const qsDetail = parseQuicksiteDetail(`<h3 class="strSubTitle">Grande salle de Lucens</h3><p class="memDescription">Blind test #2</p>
    <table><tr class="date"><td><abbr class="date-from dtstart" title="2026-11-21">21 Novembre 2026</abbr><abbr class="date-to dtend" title=""> </abbr></td></tr>
    <tr class="strPlace"><td><span class="location">Grande salle de Lucens</span></td></tr></table><div class="memXmlArticle"><img src="/x.png"/></div>`);
  assert.strictEqual(qsDetail.startDate, '2026-11-21');
  assert.strictEqual(qsDetail.endDate, null);
  assert.strictEqual(qsDetail.place, 'Grande salle de Lucens');
  const qsToday = new Date('2026-11-16T00:00:00Z');
  const qsSingle = lucensEventFromListing(qsListings[1], { startDate: '2026-11-21', endDate: null, place: 'Casino-Stand à Lucens', description: '' }, qsToday);
  assert.strictEqual(qsSingle.source, 'lucens');
  assert.strictEqual(qsSingle.startDate, '2026-11-21T19:00:00+01:00', 'Lucens single-day time uses winter offset');
  assert.strictEqual(qsSingle.city, 'Lucens');
  assert.strictEqual(qsSingle.priceText, 'Entrée libre');
  assert.strictEqual(estimateDistanceKm(qsSingle), 20, 'Lucens resolves to ~20 km');
  const qsMulti = lucensEventFromListing(qsListings[0], { startDate: '2026-11-13', endDate: '2026-11-15', place: 'Centre paroissial', description: '' }, qsToday);
  assert.strictEqual(qsMulti.startDate, '2026-11-13', 'Lucens multi-day stays date-level (per-day hours differ)');
  assert.strictEqual(qsMulti.endDate, '2026-11-15');
  assert.strictEqual(lucensEventFromListing(qsListings[2], {}, qsToday), null, 'Lucens skips poste mobile');
  const qsMoudon = lucensEventFromListing({ id: '1', title: 'Match aux cartes', url: 'https://www.lucens.ch/N1/x.html', startDate: '2026-11-20', summary: '' }, { startDate: '2026-11-20', place: 'Ancienne caserne, Moudon' }, qsToday);
  assert.strictEqual(qsMoudon.city, 'Moudon', 'Lucens card hosted in Moudon keeps the real city');
  // --- EXPLORiT Yverdon (Ticketack listing + Kids Club camps) ---
  assert.deepStrictEqual(parseExploritDateLine('Le 13 décembre 2026 10:00'), { startDate: '2026-12-13T10:00:00+01:00', endDate: null }, 'EXPLORiT single date gets the DST-aware winter offset');
  assert.deepStrictEqual(parseExploritDateLine('Du 3 décembre 2026 20:30'), { startDate: '2026-12-03T20:30:00+01:00', endDate: null }, 'EXPLORiT « Du … » series keeps the first session');
  assert.deepStrictEqual(parseExploritDateLine('Du 3 au 5 juillet 2027 14:00'), { startDate: '2027-07-03T14:00:00+02:00', endDate: '2027-07-05' }, 'EXPLORiT range + summer offset');
  assert.deepStrictEqual(parseExploritDateLine('Du 30 décembre 2026 au 2 janvier 2027'), { startDate: '2026-12-30', endDate: '2027-01-02' }, 'EXPLORiT cross-year range');
  assert.strictEqual(parseExploritDateLine('Prochainement'), null);
  const exploritCard = (url, title, date, teaser) => `<div class="tkt_program_event col-12 mt-3" data-type="service"><div class="event-inner"><div class="date text-center"><span><b>${date}</b></span></div><h6 class="title text-center"><b>${title}</b></h6><div class="free-text-1"><span class='text'><p>${teaser}</p></span></div><a class="link col-10" href="${url}"><span>En savoir plus</span></a></div></div>`;
  const exploritListHtml = `<html><body>${exploritCard('https://explorit.ch/events/marche-de-noel-a-explorit/', 'Marché de Noël à EXPLORiT', 'Le 13 décembre 2026 10:00', 'Programme familial')}${exploritCard('https://explorit.ch/events/marche-de-noel-a-explorit/', 'Marché de Noël à EXPLORiT', 'Le 13 décembre 2026 10:00', 'Programme familial')}${exploritCard('https://explorit.ch/events/nouvel-an-a-explorit-2026/', 'Nouvel An à Explorit 2026', 'Le 31 décembre 2026 19:00', 'Venez fêter Nouvel An')}</body></html>`;
  const exploritListings = extractExploritListings(exploritListHtml);
  assert.strictEqual(exploritListings.length, 2, 'EXPLORiT dedupes the carousel-duplicated cards by URL');
  assert.strictEqual(exploritListings[0].title, 'Marché de Noël à EXPLORiT');
  const exploritDetail = parseExploritDetail('<div class="synopsis"><span class="text"><p><strong>Le Marché de Noël s’installe !</strong> Le <strong>13 décembre de 10h à 18h</strong>, en famille.</p><p>Au programme :<br>- Gospel à 16h<br>- Atelier bougie</p></span></div>');
  assert.strictEqual(exploritDetail.endTime, '18:00');
  assert.ok(/Gospel à 16h - Atelier bougie/.test(exploritDetail.description), 'EXPLORiT keeps spaces between block elements');
  const exploritMarche = exploritEventFromListing(exploritListings[0], exploritDetail);
  assert.strictEqual(exploritMarche.startDate, '2026-12-13T10:00:00+01:00');
  assert.strictEqual(exploritMarche.endDate, '2026-12-13T18:00:00+01:00', 'EXPLORiT adds the closing time announced as « de 10h à 18h »');
  assert.strictEqual(exploritMarche.city, 'Yverdon-les-Bains');
  assert.strictEqual(estimateDistanceKm(exploritMarche), 0, 'EXPLORiT resolves to 0 km');
  const exploritNewYear = parseExploritDetail('<div class="synopsis"><span class="text"><p>Menu Buffet.</p><p>Tarifs : 139 chf/adulte, 64 chf/enfant (6-12 ans compris), gratuit en dessous de 6 ans</p><p>Conditions : paiement à l’avance.</p></span></div>');
  assert.strictEqual(exploritNewYear.priceText, '139 chf/adulte, 64 chf/enfant (6-12 ans compris), gratuit en dessous de 6 ans', 'EXPLORiT extracts the « Tarifs : » line');
  const campsText = 'Camps de Vacances Un programme FUN ! Durant toute l’année, nous proposons pour les enfants de 4 à 12 ans des journées bien remplies. Dates des camps : Relâches : du lundi 8 au 12 février 2027 Pâques : du lundi 29 mars au vendredi 9 avril 2027 Eté : du lundi 5 juillet au vendredi 20 août 2027 Automne : du lundi 11 au vendredi 22 octobre 2027 Dates du prochain camp : du 8 au 12 février 2027 Prix : 95.- par jour 390.- pour la semaine complète (5 jours) 30% de réduction pour la fraterie Heures : Accueil entre 8h et 8h30 Départ entre 16h30 à 17h00 Dans cette journée';
  const campInfo = parseExploritCampPeriods(campsText);
  assert.deepStrictEqual(campInfo.periods.map(p => [p.label, p.startDate, p.endDate]), [
    ['Relâches scolaires', '2027-02-08', '2027-02-12'],
    ['Pâques', '2027-03-29', '2027-04-09'],
    ['Été', '2027-07-05', '2027-08-20'],
    ['Automne', '2027-10-11', '2027-10-22']
  ], 'EXPLORiT camp periods (same-month, cross-month, optional weekday words)');
  assert.strictEqual(campInfo.price, 'CHF 95.–/jour · CHF 390.– la semaine (5 jours) · −30 % fratrie');
  assert.deepStrictEqual([campInfo.ageMin, campInfo.ageMax], [4, 12]);
  assert.strictEqual(campInfo.hours, 'accueil 8h–8h30, départ 16h30–17h00');
  assert.strictEqual(parseExploritCampPeriods('Aucun camp').periods.length, 0, 'EXPLORiT: no camp section → no periods (scraper reports a markup change)');
  const campCross = parseExploritCampPeriods('Dates des camps : Noël : du lundi 28 décembre au vendredi 1 janvier 2027 Prix : 95.- par jour');
  assert.deepStrictEqual([campCross.periods[0].startDate, campCross.periods[0].endDate], ['2026-12-28', '2027-01-01'], 'EXPLORiT cross-year camp');
  const campEvents = exploritCampEvents(campInfo, 'https://explorit.ch/kidsclub/camps-vacances-yverdon/', new Date('2027-03-30T00:00:00Z'));
  assert.strictEqual(campEvents.length, 3, 'EXPLORiT drops camps already finished (Relâches), keeps the running Pâques camp');
  assert.strictEqual(campEvents[0].url, 'https://explorit.ch/kidsclub/camps-vacances-yverdon/#camp-2027-03-29', 'EXPLORiT camp keeps a stable per-period URL');
  assert.deepStrictEqual([campEvents[0].ageMin, campEvents[0].ageMax, campEvents[0].city], [4, 12, 'Yverdon-les-Bains']);
  assert.ok(/CHF 95/.test(campEvents[0].priceText) && /Kids Club/.test(campEvents[0].title));
  assert.notStrictEqual(campEvents[0].id, campEvents[1].id, 'EXPLORiT camp periods get distinct stable ids');
  const lanterneEvents = lanterneMagiqueEvents(lanterneClub, lanterneToday);
  assert.strictEqual(lanterneEvents.length, 3);
  assert.strictEqual(lanterneEvents[0].startDate, '2026-11-04T13:30:00+01:00', 'Lanterne séance gets the DST-aware club start');
  assert.strictEqual(lanterneEvents[2].startDate, '2027-03-10T13:30:00+01:00');
  assert.ok(/« Matilda »/.test(lanterneEvents[0].title) && /séance 2\/3/.test(lanterneEvents[1].title), 'Lanterne titles: film when announced, numbered otherwise');
  assert.deepStrictEqual([lanterneEvents[0].ageMin, lanterneEvents[0].ageMax, lanterneEvents[0].city], [6, 12, 'Yverdon-les-Bains']);
  assert.ok(/audiodescription/.test(lanterneEvents[2].description), 'Lanterne mentions the audio-description séance');
  assert.strictEqual(lanterneEvents[0].url, 'https://www.lanterne-magique.org/clubs/yverdon-les-bains/#2026-11-04', 'Lanterne keeps a stable per-date URL');
  assert.strictEqual(estimateDistanceKm(lanterneEvents[0]), 0, 'Lanterne resolves to 0 km (Yverdon-les-Bains)');
  assert.deepStrictEqual(lanterneEvents[0].tags, ['culture', 'indoor', 'discovery'], 'Lanterne tags are fixed (no « lac » match inside « Place »)');
  assert.strictEqual(lanterneMagiqueEvents(lanterneClub, new Date('2026-12-03T00:00:00Z')).length, 1, 'Lanterne drops séances already past');
  const petiteHtml = `<html><body><p>Prix <b>Tarif plein:</b> CHF 10.– <b>Tarif réduit:</b> CHF 5.– sur présentation de la CarteCulture</p>
    <p><b>Portes:</b> 10h30 <b>Séance:</b> 11h00</p>
    <article class="seance-3528"><a href="https://www.petitelanterne.org/seances/emotions/"><img alt="Émotions"></a>
      <date>Samedi
        07
        novembre
        2026 11:00
      </date><a href="https://www.petitelanterne.org/seances/emotions/"><h3>Séance
        Émotions</h3></a><p class="small-gray-text">Des émotions sur grand écran</p>
      <a id="btn-form-ins-8431" class="btn" href="https://tickets.petitelanterne.org/checkout?club=40&session=127729">Billets</a></article>
    <article class="seance-3534"><date>Samedi 30 janvier 2027 11:00</date><a href="https://www.petitelanterne.org/seances/difference/"><h3>Séance Différence</h3></a></article></body></html>`;
  const petite = parsePetiteLanterne(petiteHtml);
  assert.strictEqual(petite.sessions.length, 2, 'Petite Lanterne lists every projection');
  assert.deepStrictEqual([petite.sessions[0].date, petite.sessions[0].time, petite.sessions[0].theme, petite.sessions[0].subtitle], ['2026-11-07', '11:00', 'Émotions', 'Des émotions sur grand écran'], 'Petite Lanterne séance fields');
  assert.ok(/session=127729/.test(petite.sessions[0].ticketUrl), 'Petite Lanterne keeps the ticket link');
  assert.strictEqual(petite.doors, '10h30');
  assert.strictEqual(petite.priceText, 'Tarif plein CHF 10.–, tarif réduit CHF 5.– sur présentation de la CarteCulture', 'Petite Lanterne tariff');
  const petiteEvents = petiteLanterneEvents(petite, lanterneToday);
  assert.strictEqual(petiteEvents.length, 2);
  assert.strictEqual(petiteEvents[0].startDate, '2026-11-07T11:00:00+01:00');
  assert.deepStrictEqual([petiteEvents[0].ageMin, petiteEvents[0].ageMax], [4, 6], 'Petite Lanterne targets 4-6 ans');
  assert.strictEqual(petiteEvents[0].url, 'https://www.petitelanterne.org/seances/emotions/#2026-11-07');
  assert.ok(/portes 10h30/i.test(petiteEvents[0].description), 'Petite Lanterne carries the doors time');
  assert.notStrictEqual(petiteEvents[0].id, petiteEvents[1].id, 'Petite Lanterne ids are per occurrence');
  assert.strictEqual(alc('Marché de Noël à Estavayer-le-Lac', 'Vin et produits artisanaux.'), false, 'Unicode boundary: « Marché » is recognised despite the trailing é');
  assert.strictEqual(alc('Marché du terroir', 'Dégustation de vins, activités pour petits et grands.'), false, 'an explicit family cue exempts a terroir market');
  assert.strictEqual(alc('Descente aux flambeaux', 'vin chaud et soupe offerts'), false, 'vin chaud at a buvette is not adult-focused');
  assert.strictEqual(alc('Vincent Delerm', 'Concert.'), false, 'the old bare `vin` substring no longer rejects « Vincent »');
  assert.strictEqual(alc('Salon', 'Une vingtaine d’exposants.'), false, 'nor « vingtaine »');
  assert.strictEqual(alc('Portes ouvertes de Noël', 'Dégustation de nos vins. Catégorie Swiss Wine Vaud : Dégustations & caves ouvertes.'), false, 'domaine « portes ouvertes » = caves ouvertes (taste signal)');
  assert.strictEqual(alc('Féerie de Noël', 'Catégorie Swiss Wine Vaud : Dégustations & caves ouvertes.'), false, 'a Christmas fair at a château is not an adult tasting');
  assert.strictEqual(alc('Apéro chez Coeytaux', 'Apéro chez Coeytaux — Domaine Coeytaux. Catégorie Swiss Wine Vaud : Apéros & soirées, Dégustations & caves ouvertes.'), true, 'a weekly domaine apéro stays adult-focused (category cue only in the description)');

  const sunsetJazzHtml = '<div class="c-1"><header><h1>Programmation</h1></header><div class="row">'
    + '<div class="col-md-4"><div class="c-2"><header><h3>Vendredi 10 juillet 2026</h3></header><div class="row"><div class="col-md-12"><div id="accordion2" class="accordion">'
    + '<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button">Rue de l\'Hôtel de Ville</button></h2><div class="accordion-collapse"><div class="accordion-body"><p><strong>20:00 - 22:30: Julien Lemoine\'s - Lost in Swing</strong></p></div></div></div>'
    + '<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button">Dans les rues d\'Estavayer-le-Lac</button></h2><div class="accordion-collapse"><div class="accordion-body"><p><strong>18:30 - 21:10: Mobile Dixieland Band</strong></p></div></div></div>'
    + '</div></div></div></div></div>'
    + '<div class="col-md-4"><div class="c-3"><header><h3>Dimanche 12 juillet 2026</h3></header><div class="row"><div class="col-md-12"><div id="accordion3" class="accordion">'
    + '<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button">Grand-Rue</button></h2><div class="accordion-collapse"><div class="accordion-body"><p><strong>10:30 - 12:30: Larry Franco &amp; Dee Dee Joy</strong></p></div></div></div>'
    + '</div></div></div></div></div>'
    + '<div class="col-md-4"><div class="c-4"><header><h3>Le Comité de cafetiers-restaurateurs</h3></header></div></div>'
    + '</div></div>';
  const sunsetJazzDays = extractSunsetJazzDays(sunsetJazzHtml);
  assert.strictEqual(sunsetJazzDays.length, 2, 'Sunset Jazz should keep only dated day columns (non-date header skipped)');
  assert.strictEqual(sunsetJazzDays[0].startDate, '2026-07-10');
  assert.strictEqual(sunsetJazzDays[0].acts.length, 2, 'Sunset Jazz day should collect every venue accordion in its column');
  const sunsetJazzEvent = sunsetJazzEventFromDay(sunsetJazzDays[0]);
  assert.strictEqual(sunsetJazzEvent.source, 'sunsetJazz');
  assert.strictEqual(sunsetJazzEvent.startDate, '2026-07-10T18:30:00+02:00', 'Sunset Jazz should apply the earliest DST-aware start time of the day');
  assert.strictEqual(sunsetJazzEvent.endDate, null);
  assert.strictEqual(sunsetJazzEvent.city, 'Estavayer-le-Lac');
  assert(/Accès libre/i.test(sunsetJazzEvent.priceText), 'Sunset Jazz should keep the free-access evidence');
  assert(/Mobile Dixieland Band/.test(sunsetJazzEvent.description), 'Sunset Jazz description should list the day programme');
  assert.strictEqual(estimateDistanceKm(sunsetJazzEvent), 22, 'Sunset Jazz Estavayer-le-Lac should resolve to 22 km from Yverdon');
  const sunsetJazzMatinee = sunsetJazzEventFromDay(sunsetJazzDays[1]);
  assert.strictEqual(sunsetJazzMatinee.startDate, '2026-07-12T10:30:00+02:00', 'Sunset Jazz Sunday matinée keeps its morning start time');

  // Château de La Sarraz — The Events Calendar (Tribe) REST JSON events.
  const laSarrazTimed = parseLaSarrazEvent({
    all_day: false,
    title: 'SCHUMANNIADE AU CH&#194;TEAU &#8211; 16 Ao&#251;t',
    start_date: '2026-08-16 17:00:00',
    start_date_details: { year: '2026', month: '08', day: '16', hour: '17', minutes: '00', seconds: '00' },
    end_date_details: { year: '2026', month: '08', day: '16', hour: '22', minutes: '00', seconds: '00' },
    url: 'https://chateau-lasarraz.ch/event/schumanniade-au-chateau-16-aout/',
    venue: { venue: 'Château de La Sarraz', city: 'La Sarraz' },
    cost: 'CHF30',
    cost_details: { currency_symbol: 'CHF', currency_code: 'CHF', values: ['30'] },
    categories: [{ name: 'Concert' }],
    description: '<div class="tribe-events-content"><p>Concert au château.</p></div>'
  });
  assert.strictEqual(laSarrazTimed.source, 'chateauLaSarraz');
  assert.strictEqual(laSarrazTimed.title, 'SCHUMANNIADE AU CHÂTEAU – 16 Août', 'La Sarraz title should be HTML-entity decoded');
  assert.strictEqual(laSarrazTimed.startDate, '2026-08-16T17:00:00+02:00', 'La Sarraz timed event should apply the DST-aware start time');
  assert.strictEqual(laSarrazTimed.endDate, null, 'La Sarraz single-day timed event keeps no end date');
  assert.strictEqual(laSarrazTimed.city, 'La Sarraz');
  assert.strictEqual(laSarrazTimed.priceText, 'CHF 30', 'La Sarraz price should come from cost_details');
  assert.strictEqual(estimateDistanceKm(laSarrazTimed), 15, 'La Sarraz should resolve to 15 km from Yverdon');
  // All-day multi-day salon: Tribe stores the end just past midnight of the day
  // after the last real day → the parser must roll it back one day (4 au 6 sept).
  const laSarrazAllDay = parseLaSarrazEvent({
    all_day: true,
    title: '2&#232;me Salon du terroir &#8211; 4 au 6 septembre',
    start_date: '2026-09-04 02:00:00',
    start_date_details: { year: '2026', month: '09', day: '04', hour: '02', minutes: '00', seconds: '00' },
    end_date_details: { year: '2026', month: '09', day: '07', hour: '01', minutes: '59', seconds: '59' },
    url: 'https://chateau-lasarraz.ch/event/2eme-salon-du-terroir/',
    venue: { venue: 'Château de La Sarraz', city: 'La Sarraz' },
    cost: '',
    cost_details: { values: [] },
    categories: [{ name: 'Balthazar Festival' }],
    description: '<p>Salon du terroir au château.</p>'
  });
  assert.strictEqual(laSarrazAllDay.startDate, '2026-09-04', 'La Sarraz all-day event keeps a date-level start');
  assert.strictEqual(laSarrazAllDay.endDate, '2026-09-06', 'La Sarraz all-day multi-day end should roll back to the last real day');
  assert.strictEqual(laSarrazAllDay.priceText, '', 'La Sarraz salon with no cost_details keeps price empty');

  // Commune de Pomy — same Tribe REST shape, scoped to « autres-evenements ».
  // All-day village events bounded at 23:59:59 same day → single-day, no endDate.
  const pomyAllDay = parsePomyEvent({
    all_day: true,
    title: 'Fanfare &#8211; f&#234;te de la pomme',
    start_date: '2026-10-30 00:00:00',
    start_date_details: { year: '2026', month: '10', day: '30', hour: '00', minutes: '00', seconds: '00' },
    end_date_details: { year: '2026', month: '10', day: '30', hour: '23', minutes: '59', seconds: '59' },
    url: 'https://pomy.ch/event/fanfare-fete-de-la-pomme/',
    venue: [],
    cost: '',
    cost_details: { values: [] },
    categories: [{ name: 'Autres événements' }],
    description: ''
  });
  assert.strictEqual(pomyAllDay.source, 'pomy');
  assert.strictEqual(pomyAllDay.title, 'Fanfare – fête de la pomme', 'Pomy title should be HTML-entity decoded');
  assert.strictEqual(pomyAllDay.startDate, '2026-10-30', 'Pomy all-day event keeps a date-level start');
  assert.strictEqual(pomyAllDay.endDate, null, 'Pomy same-day all-day event keeps no end date');
  assert.strictEqual(pomyAllDay.city, 'Pomy', 'Pomy defaults city to Pomy when venue is empty');
  assert.strictEqual(estimateDistanceKm(pomyAllDay), 4, 'Pomy should resolve to 4 km from Yverdon');
  assert.strictEqual(pomyAllDay.url, 'https://pomy.ch/event/fanfare-fete-de-la-pomme/', 'Pomy keeps the stable /event/ URL');
  // Intergenerational meal → family cue picked up from the title.
  const pomyFamily = parsePomyEvent({
    all_day: true,
    title: 'Repas intergénérationnel',
    start_date: '2026-09-30 00:00:00',
    start_date_details: { year: '2026', month: '09', day: '30', hour: '00', minutes: '00', seconds: '00' },
    end_date_details: { year: '2026', month: '09', day: '30', hour: '23', minutes: '59', seconds: '59' },
    url: 'https://pomy.ch/event/repas-intergenerationnel-2/',
    venue: [],
    cost_details: { values: [] },
    categories: [{ name: 'Autres événements' }],
    description: ''
  });
  assert(/famille|tout public/i.test(pomyFamily.ageText), 'Pomy intergénérationnel should flag a family / tout public cue');

  // Commune de Chamblon — same Tribe REST shape, no category taxonomy, empty
  // venue → default city Chamblon. Timed event keeps DST-aware start + endDate null.
  const chamblonTimed = parseChamblonEvent({
    all_day: false,
    title: 'Sortie des a&#238;n&#233;s et du personnel communal',
    start_date: '2026-09-16 08:30:00',
    start_date_details: { year: '2026', month: '09', day: '16', hour: '08', minutes: '30', seconds: '00' },
    end_date_details: { year: '2026', month: '09', day: '16', hour: '17', minutes: '00', seconds: '00' },
    url: 'https://chamblon.ch/event/sortie-des-aines/',
    venue: [],
    cost: '',
    cost_details: { values: [] },
    categories: [],
    description: ''
  });
  assert.strictEqual(chamblonTimed.source, 'chamblon');
  assert.strictEqual(chamblonTimed.title, 'Sortie des aînés et du personnel communal', 'Chamblon title should be HTML-entity decoded');
  assert.strictEqual(chamblonTimed.startDate, '2026-09-16T08:30:00+02:00', 'Chamblon timed event keeps a DST-aware Zurich start');
  assert.strictEqual(chamblonTimed.endDate, null, 'Chamblon same-day timed event keeps no end date');
  assert.strictEqual(chamblonTimed.city, 'Chamblon', 'Chamblon defaults city to Chamblon when venue is empty');
  assert.strictEqual(estimateDistanceKm(chamblonTimed), 4, 'Chamblon should resolve to 4 km from Yverdon');
  assert.strictEqual(chamblonTimed.url, 'https://chamblon.ch/event/sortie-des-aines/', 'Chamblon keeps the stable /event/ URL');
  // All-day multi-day village fête: Tribe bounds the end just after midnight of the
  // day after → roll back to the last real day; family cue picked up from the title.
  const chamblonFete = parseChamblonEvent({
    all_day: true,
    title: 'F&#234;te du village en famille',
    start_date: '2026-06-13 00:00:00',
    start_date_details: { year: '2026', month: '06', day: '13', hour: '00', minutes: '00', seconds: '00' },
    end_date_details: { year: '2026', month: '06', day: '15', hour: '01', minutes: '59', seconds: '59' },
    url: 'https://chamblon.ch/event/fete-du-village/',
    venue: [],
    cost_details: { values: [] },
    categories: [],
    description: '<p>Marché du terroir, entrée libre, tout public.</p>'
  });
  assert.strictEqual(chamblonFete.startDate, '2026-06-13', 'Chamblon all-day fête keeps a date-level start');
  assert.strictEqual(chamblonFete.endDate, '2026-06-14', 'Chamblon all-day multi-day end should roll back to the last real day');
  assert(/famille|tout public/i.test(chamblonFete.ageText), 'Chamblon fête should flag a family / tout public cue');
  assert(/gratuit|libre/i.test(chamblonFete.priceText), 'Chamblon « entrée libre » should surface a free price hint');

  // Commune de Mathod — same Tribe REST shape (in www.). Timed village event with a
  // venue object that has a name but no city → defaults to Mathod; named entity
  // (&rsquo;) is decoded; August start keeps a DST-aware +02:00 offset; 8 km resolved.
  const mathodTimed = parseMathodEvent({
    all_day: false,
    title: 'F&#234;te de l&rsquo;Eglise de Mathod',
    start_date: '2026-08-22 11:00:00',
    start_date_details: { year: '2026', month: '08', day: '22', hour: '11', minutes: '00', seconds: '00' },
    end_date_details: { year: '2026', month: '08', day: '22', hour: '11', minutes: '00', seconds: '00' },
    url: 'https://www.mathod.ch/event/fete-de-leglise-de-mathod/',
    venue: { venue: 'Eglise de Mathod', slug: 'eglise-de-mathod' },
    cost: '',
    cost_details: { values: [] },
    categories: [{ name: 'Officiel', slug: 'officiel' }],
    description: ''
  });
  assert.strictEqual(mathodTimed.source, 'mathod');
  assert.strictEqual(mathodTimed.title, 'Fête de l’Eglise de Mathod', 'Mathod title should decode numeric + named HTML entities');
  assert.strictEqual(mathodTimed.startDate, '2026-08-22T11:00:00+02:00', 'Mathod timed event keeps a DST-aware Zurich start');
  assert.strictEqual(mathodTimed.endDate, null, 'Mathod same-day timed event keeps no end date');
  assert.strictEqual(mathodTimed.city, 'Mathod', 'Mathod defaults city to Mathod when the venue object has no city');
  assert.strictEqual(mathodTimed.locationName, 'Eglise de Mathod', 'Mathod keeps the venue name from the Tribe venue object');
  assert.strictEqual(estimateDistanceKm(mathodTimed), 8, 'Mathod should resolve to 8 km from Yverdon');
  assert.strictEqual(mathodTimed.url, 'https://www.mathod.ch/event/fete-de-leglise-de-mathod/', 'Mathod keeps the stable /event/ URL');
  // All-day multi-day fête with a venue object carrying a city + family/free cues:
  // end rolls back to the last real day, city comes from the venue, cues surface.
  const mathodFete = parseMathodEvent({
    all_day: true,
    title: 'Marché villageois en famille',
    start_date: '2026-09-19 00:00:00',
    start_date_details: { year: '2026', month: '09', day: '19', hour: '00', minutes: '00', seconds: '00' },
    end_date_details: { year: '2026', month: '09', day: '21', hour: '01', minutes: '59', seconds: '59' },
    url: 'https://www.mathod.ch/event/marche-villageois/',
    venue: { venue: 'Place du Village', city: 'Mathod' },
    cost_details: { values: [] },
    categories: [],
    description: '<p>Produits du terroir, entrée libre, tout public.</p>'
  });
  assert.strictEqual(mathodFete.startDate, '2026-09-19', 'Mathod all-day fête keeps a date-level start');
  assert.strictEqual(mathodFete.endDate, '2026-09-20', 'Mathod all-day multi-day end should roll back to the last real day');
  assert.strictEqual(mathodFete.city, 'Mathod', 'Mathod reads the city from the Tribe venue object when present');
  assert(/famille|tout public/i.test(mathodFete.ageText), 'Mathod fête should flag a family / tout public cue');
  assert(/gratuit|libre/i.test(mathodFete.priceText), 'Mathod « entrée libre » should surface a free price hint');

  // Val-de-Travers (vallon.info / EventON): parse a timed family event + an all-day
  // village fête from the agenda box (data-time unix + schema.org JSON-LD), resolve
  // the deep-vallon city from the NPA address, and drop cinema / league-sport noise.
  const vdtHtml = `<div id='evcal_list'>
    <div class="eventon_list_event evo_eventtop" data-event_id="51889" data-time="1788015600-1788026400" itemscope itemtype='http://schema.org/Event'>
      <a itemprop='url' href='https://vallon.info/events/boom-pour-les-enfants-et-soiree-all-style/'></a>
      <span class='event_location_attrs' data-location_address="Salle de spectacles, 2114 Fleurier" data-location_name="Salle de spectacles" data-location_url="https://vallon.info/event-location/salle-de-spectacles/"></span>
      <em class="evcal_location" data-add_str="Salle de spectacles, 2114 Fleurier" data-n="Salle de spectacles"></em>
      <span class="evcal_event_title">Boom pour les enfants et soirée all style</span>
      <script type="application/ld+json">{"@context":"http://schema.org","@type":"Event","@id":"event_51889_0","name":"Boom pour les enfants et soirée all style","url":"https://vallon.info/events/boom-pour-les-enfants-et-soiree-all-style/","startDate":"2026-8-29T15:00+2:00","endDate":"2026-8-30T04:00+2:00","description":"<p>Boom enfants (GRATUIT) de 15h00 à 18h00, une boom pour les enfants.</p>"}</script>
    </div>
    <div class="eventon_list_event evo_eventtop" data-event_id="52001" itemscope itemtype='http://schema.org/Event'>
      <a itemprop='url' href='https://vallon.info/events/fete-de-village-noiraigue/'></a>
      <span class='event_location_attrs' data-location_address="Place du village, 2103 Noiraigue" data-location_name="Place du village"></span>
      <script type="application/ld+json">{"@context":"http://schema.org","@type":"Event","@id":"event_52001_0","name":"F&#234;te de village","url":"https://vallon.info/events/fete-de-village-noiraigue/","startDate":"2026-9-15","description":"<p>Marché du terroir, tout public, entrée libre.</p>"}</script>
    </div>
    <div class="eventon_list_event evo_eventtop" data-event_id="30999" itemscope itemtype='http://schema.org/Event'>
      <a itemprop='url' href='https://vallon.info/events/cinema-colisee/var/ri-837.l-L1'></a>
      <span class='event_location_attrs' data-location_name="Cinéma Colisée"></span>
      <script type="application/ld+json">{"@context":"http://schema.org","@type":"Event","@id":"event_30999_0","name":"Cinéma Colisée","url":"https://vallon.info/events/cinema-colisee/","startDate":"2026-8-20"}</script>
    </div>
  </div>`;
  const vdtRows = extractValDeTraversListings(vdtHtml, SOURCES.valDeTravers.url);
  assert.strictEqual(vdtRows.length, 3, 'Val-de-Travers should read all three agenda boxes');
  assert(vdtRows.find(r => r.id === '30999').isCinema, 'Cinéma Colisée box should be flagged as cinema');
  // JSON-LD wall-clock date is authoritative (data-time unix is ignored: inconsistent).
  assert.strictEqual(parseEventonJsonLdDate('2026-8-29T15:00+2:00').iso, '2026-08-29T15:00:00+02:00', 'EventON JSON-LD date keeps the local wall-clock time with a canonical Zurich offset');
  assert.strictEqual(parseEventonJsonLdDate('2026-1-5').iso, '2026-01-05', 'EventON bare-date JSON-LD is treated as all-day (date-level)');
  const vdtBoom = valDeTraversEventFromRow(vdtRows.find(r => r.id === '51889'));
  assert.strictEqual(vdtBoom.source, 'valDeTravers');
  assert.strictEqual(vdtBoom.startDate, '2026-08-29T15:00:00+02:00', 'Val-de-Travers timed event uses the JSON-LD wall-clock start in Europe/Zurich');
  assert.strictEqual(vdtBoom.endDate, '2026-08-30', 'Val-de-Travers after-midnight end keeps a date-level end on the next day');
  assert.strictEqual(vdtBoom.city, 'Fleurier', 'Val-de-Travers city resolves from the NPA address village');
  assert.strictEqual(estimateDistanceKm(vdtBoom), 19, 'Fleurier should resolve to 19 km from Yverdon');
  assert(/famille|tout public/i.test(vdtBoom.ageText), 'Boom pour les enfants should flag a family cue');
  assert(/gratuit|libre/i.test(vdtBoom.priceText), 'Boom (GRATUIT) should keep a free-entry evidence');
  const vdtFete = valDeTraversEventFromRow(vdtRows.find(r => r.id === '52001'));
  assert.strictEqual(vdtFete.title, 'Fête de village', 'Val-de-Travers all-day title is HTML-entity decoded');
  assert.strictEqual(vdtFete.startDate, '2026-09-15', 'Val-de-Travers all-day event keeps a date-level start');
  assert.strictEqual(vdtFete.endDate, null, 'Val-de-Travers single all-day event keeps no end date');
  assert.strictEqual(vdtFete.city, 'Noiraigue', 'Val-de-Travers all-day city resolves to Noiraigue');
  assert.strictEqual(estimateDistanceKm(vdtFete), 26, 'Noiraigue should resolve to 26 km from Yverdon');

  // Vaudfamille (qsPortal family agenda): parse the server-rendered `.list-item`
  // cards — age label, `abbr.date-from|date-to` (YYYY-MM-DD date-level), title,
  // venue, "Ville - détail" location — and geo-scope to the regional radius. The
  // fixture mixes a near single-day (Orbe), a near multi-day range (Vuiteboeuf),
  // and a far card (Lausanne) that must be dropped by the scraper's geo filter.
  const vfHtml = `<div class="row">
    <div class="col-sm-6 col-md-4 ">
      <a href="/N2345515/urba-byrinthe.html" class="list-item">
        <div><span class="label dphage">4 - 12 ans</span><div class="list-item-image"><img></div></div>
        <div class="list-item-content">
          <div class="date"><abbr class="date-from" title="2026-08-22">22 Août 2026</abbr><abbr class="date-to" title=""> </abbr></div>
          <div class="h4 summary" style="display:flex;"><i></i><div>Urba Byrinthe &#8211; parcours enfants</div></div>
          <p><small>Urba Parc de loisirs</small></p>
        </div>
        <div class="list-item-footer"><span class="glyphicon glyphicon-map-marker"></span><span class="location">Orbe - Urba Parc</span></div>
      </a>
    </div>
    <div class="col-sm-6 col-md-4 ">
      <a href="/N999/karting-parents-enfants.html" class="list-item">
        <div><span class="label dphage">dès 3 ans</span></div>
        <div class="list-item-content">
          <div class="date"><abbr class="date-from" title="2026-08-22">22 Août 2026</abbr><abbr class="date-to" title="2026-08-24">24 Août 2026</abbr></div>
          <div class="h4 summary"><div>Karting parents/enfants en famille</div></div>
          <p><small>Piste de karting</small></p>
        </div>
        <div class="list-item-footer"><span class="location">Vuiteboeuf</span></div>
      </a>
    </div>
    <div class="col-sm-6 col-md-4 ">
      <a href="/N111/musee-loin.html" class="list-item">
        <div><span class="label dphage">7 ans - Adulte</span></div>
        <div class="list-item-content">
          <div class="date"><abbr class="date-from" title="2026-08-22">22 Août 2026</abbr></div>
          <div class="h4 summary"><div>Expo lointaine</div></div>
          <p><small>Musée Olympique</small></p>
        </div>
        <div class="list-item-footer"><span class="location">Lausanne - Musée Olympique</span></div>
      </a>
    </div>
  </div>`;
  const vfRows = extractVaudfamilleListings(vfHtml, SOURCES.vaudfamille.baseUrl);
  assert.strictEqual(vfRows.length, 3, 'Vaudfamille should read all three list-item cards');
  const vfOrbe = vaudfamilleEventFromListing(vfRows.find(r => r.city === 'Orbe'));
  assert.strictEqual(vfOrbe.source, 'vaudfamille');
  assert.strictEqual(vfOrbe.title, 'Urba Byrinthe – parcours enfants', 'Vaudfamille title decodes HTML entities');
  assert.strictEqual(vfOrbe.startDate, '2026-08-22', 'Vaudfamille single-day card keeps a date-level start');
  assert.strictEqual(vfOrbe.endDate, null, 'Vaudfamille empty date-to yields no end date');
  assert.strictEqual(vfOrbe.ageMin, 4, 'Vaudfamille "4 - 12 ans" label yields ageMin 4');
  assert.strictEqual(vfOrbe.ageMax, 12, 'Vaudfamille "4 - 12 ans" label yields ageMax 12');
  assert.strictEqual(vfOrbe.city, 'Orbe', 'Vaudfamille city is the segment before " - "');
  assert.strictEqual(estimateDistanceKm(vfOrbe), 12, 'Orbe should resolve to 12 km from Yverdon');
  assert.strictEqual(vfOrbe.url, 'https://www.vaudfamille.ch/N2345515/urba-byrinthe.html', 'Vaudfamille builds an absolute detail URL');
  const vfKart = vaudfamilleEventFromListing(vfRows.find(r => r.city === 'Vuiteboeuf'));
  assert.strictEqual(vfKart.startDate, '2026-08-22', 'Vaudfamille range card keeps a date-level start');
  assert.strictEqual(vfKart.endDate, '2026-08-24', 'Vaudfamille range card keeps the date-to end');
  assert.strictEqual(vfKart.ageMin, 3, 'Vaudfamille "dès 3 ans" label yields ageMin 3');
  assert.strictEqual(estimateDistanceKm(vfKart), 12, 'Vuiteboeuf should resolve to 12 km from Yverdon');
  // Far card: kept by the parser but must be geo-dropped by the scraper radius.
  const vfFar = vaudfamilleEventFromListing(vfRows.find(r => r.city === 'Lausanne'));
  assert(estimateDistanceKm(vfFar) > VAUDFAMILLE_MAX_KM, 'Lausanne exceeds the Vaudfamille regional radius and is dropped');

  // Cossonay (Joomla / JEvents): listing enumerates occurrences with the date in
  // the fiche URL; the detail page carries time (summary), location and text.
  const cossListHtml = `<table><tr>
    <td><a href="/agenda/icalrepeat.detail/2026/08/21/2148/-/cossgrill-2026">17:00 CossGrill 2026</a></td>
    <td><a href="/agenda/icalrepeat.detail/2026/08/21/2148/-/cossgrill-2026">CossGrill dup</a></td>
    <td><a href="/agenda/icalrepeat.detail/2026/08/01/2147/-/fete-du-1er-aout-a-allens">18:00 Fête du 1er août à Allens</a></td>
    <td><a href="/menu/contact.html">Contact</a></td>
  </tr></table>`;
  const cossOccs = extractCossonayListings(cossListHtml, SOURCES.cossonay.baseUrl);
  assert.strictEqual(cossOccs.length, 2, 'Cossonay listing dedupes occurrences by URL and ignores non-detail links');
  const cossGrillOcc = cossOccs.find(o => /cossgrill/.test(o.url));
  assert.strictEqual(cossGrillOcc.startDate, '2026-08-21', 'Cossonay occurrence date comes from the fiche URL');
  assert.strictEqual(cossGrillOcc.url, 'https://www.cossonay.ch/agenda/icalrepeat.detail/2026/08/21/2148/-/cossgrill-2026', 'Cossonay builds an absolute fiche URL');
  assert.deepStrictEqual(cossonaySummaryTimes('Vendredi 21 Août 2026, 17:00 - 22:00'), { startTime: '17:00', endTime: '22:00' }, 'Cossonay summary yields the start and end times');
  assert.deepStrictEqual(cossonaySummaryTimes('Samedi 01 Août 2026'), { startTime: null, endTime: null }, 'Cossonay all-day summary yields no time');
  const cossDetailHtml = `<div class="jev_eventdetails_body">
    <div class="jev_evdt_header"><h2 class="jev_evdt_title">CossGrill 2026</h2></div>
    <div class="jev_evdt_summary">Vendredi 21 Août 2026, 17:00 - 22:00</div>
    <div class="jev_evdt_location"><span class="location">Lieu&nbsp;</span>Place du Temple</div>
    <div class="jev_evdt_desc">Une rencontre estivale en Vieille-Ville de Cossonay autour d'une grillade party. Bar et grillades sur place, entrée libre.</div>
  </div>`;
  const cossGrill = parseCossonayDetail(cossDetailHtml, cossGrillOcc);
  assert.strictEqual(cossGrill.source, 'cossonay');
  assert.strictEqual(cossGrill.title, 'CossGrill 2026', 'Cossonay reads the fiche title');
  assert.strictEqual(cossGrill.startDate, `2026-08-21T17:00:00${zurichOffsetForDate('2026-08-21')}`, 'Cossonay times the start from the summary at the URL date (DST-aware)');
  assert.strictEqual(cossGrill.endDate, null, 'Cossonay keeps single-day occurrences (JEvents splits multi-day into one fiche per day)');
  assert.strictEqual(cossGrill.locationName, 'Place du Temple', 'Cossonay strips the "Lieu" label from the location');
  assert.strictEqual(cossGrill.city, 'Cossonay', 'Cossonay defaults the city to the commune');
  assert.strictEqual(estimateDistanceKm(cossGrill), 24, 'Cossonay should resolve to 24 km from Yverdon');
  assert(/gratuit/i.test(cossGrill.priceText), 'Cossonay picks up the free-entry cue from the description');
  // All-day village fiche: no time in the summary → date-level start kept.
  const cossAllens = parseCossonayDetail(
    `<h2 class="jev_evdt_title">Fête du 1er août à Allens</h2><div class="jev_evdt_summary">Samedi 01 Août 2026</div><div class="jev_evdt_location"><span class="location">Lieu&nbsp;</span>Allens</div>`,
    cossOccs.find(o => /allens/.test(o.url)));
  assert.strictEqual(cossAllens.startDate, '2026-08-01', 'Cossonay all-day fiche keeps a date-level start');
  assert.strictEqual(cossAllens.city, 'Cossonay', 'Cossonay hamlet (Allens) resolves via the commune city');
  assert.strictEqual(estimateDistanceKm(cossAllens), 24, 'Cossonay hamlet resolves to the commune distance');

  // Fontaines-sur-Grandson (Joomla / JEvents, mounted under /index.php/calendrier/):
  // same generic JEvents pattern as Cossonay — the occurrence date comes from the
  // fiche URL, minimalist fiches (title only). Reuses extractCossonayListings +
  // parseJEventsDetail with the Fontaines identity.
  const fontListHtml = `<table><tr>
    <td><a href="/index.php/calendrier/icalrepeat.detail/2026/10/31/49/-/potirons-en-fete">Potirons en fête</a></td>
    <td><a href="/index.php/calendrier/icalrepeat.detail/2026/12/06/50/-/st-nicolas">St-Nicolas</a></td>
    <td><a href="/index.php/calendrier/list.events/-">Toutes les manifestations</a></td>
  </tr></table>`;
  const fontOccs = extractCossonayListings(fontListHtml, SOURCES.fontaines.baseUrl);
  assert.strictEqual(fontOccs.length, 2, 'Fontaines listing dedupes occurrences and ignores non-detail links');
  const fontPot = fontOccs.find(o => /potirons/.test(o.url));
  assert.strictEqual(fontPot.startDate, '2026-10-31', 'Fontaines occurrence date comes from the fiche URL');
  assert.strictEqual(fontPot.url, 'https://www.fontaines-sur-grandson.ch/index.php/calendrier/icalrepeat.detail/2026/10/31/49/-/potirons-en-fete', 'Fontaines builds an absolute fiche URL');
  // Minimalist all-day fiche (no time/location) → date-level start, default city.
  const fontEvent = parseFontainesDetail(
    `<div class="jev_evdt_header"><h2 class="jev_evdt_title">Potirons en fête</h2></div><div class="jev_evdt_summary"></div><div class="jev_evdt_location"></div><div class="jev_evdt_desc"></div>`,
    fontPot);
  assert.strictEqual(fontEvent.source, 'fontaines', 'Fontaines events carry the fontaines source key');
  assert.strictEqual(fontEvent.title, 'Potirons en fête', 'Fontaines reads the fiche title');
  assert.strictEqual(fontEvent.startDate, '2026-10-31', 'Fontaines all-day fiche keeps a date-level start');
  assert.strictEqual(fontEvent.endDate, null, 'Fontaines keeps single-day occurrences');
  assert.strictEqual(fontEvent.city, 'Fontaines-sur-Grandson', 'Fontaines defaults the city to the commune');
  assert.strictEqual(estimateDistanceKm(fontEvent), 7, 'Fontaines-sur-Grandson should resolve to 7 km from Yverdon');
  // Timed fiche with a "Lieu" label → DST-aware start + stripped location label.
  const fontTimed = parseFontainesDetail(
    `<h2 class="jev_evdt_title">St-Nicolas</h2><div class="jev_evdt_summary">Samedi 06 Décembre 2026, 17:00 - 19:00</div><div class="jev_evdt_location"><span class="location">Lieu&nbsp;</span>Grande salle</div>`,
    fontOccs.find(o => /st-nicolas/.test(o.url)));
  assert.strictEqual(fontTimed.startDate, `2026-12-06T17:00:00${zurichOffsetForDate('2026-12-06')}`, 'Fontaines times the start from the summary (winter offset)');
  assert.strictEqual(fontTimed.locationName, 'Grande salle', 'Fontaines strips the "Lieu" label from the location');

  const champventRows = extractChampventManifestationRows('<ul class="koCheckList"><li>1-3 mai 2026 | Rencontre des vieux tracteurs | Amicale des vieux tracteurs</li><li>31 décembre 2026 | Nouvel-An | Société de jeunesse</li></ul>', SOURCES.champvent.manifestationsUrl);
  assert.strictEqual(champventRows.length, 2);
  assert.strictEqual(champventRows[0].startDate, '2026-05-01');
  assert.strictEqual(champventRows[0].endDate, '2026-05-03');
  const champventListing = extractChampventNewsListings('<div class="itemList"><a href="actualite/chasse-aux-oeufs-a-champvent"><div class="itemTitle">Chasse aux oeufs à Champvent</div><div class="itemStatus">Mercredi, 25 Mars 2026</div><div class="itemDescription">Une activité pour les enfants. Gratuit.</div></a></div>', SOURCES.champvent.url);
  assert.strictEqual(champventListing.length, 1);
  const champventEvents = parseChampventNewsDetail('<main><h1 class="editorjsH1">Chasse aux oeufs à Champvent</h1><div class="itemStatus">Mercredi, 25 Mars 2026</div><div class="ce-block__content">La Chasse se déroulera le dimanche de Pâques, le 5 avril 2026, à la Ferme Olivier Chautems, chemin des Dumières, à Champvent. Les jeux sont totalement gratuits, sans inscription nécessaire et un petit cadeau sera offert à chaque enfant participant.</div></main>', champventListing[0]);
  assert.strictEqual(champventEvents.length, 1);
  assert.strictEqual(champventEvents[0].source, 'champvent');
  assert.strictEqual(champventEvents[0].startDate, '2026-04-05');
  assert.strictEqual(champventEvents[0].city, 'Champvent');
  assert(champventEvents[0].priceText.match(/gratuit/i), 'Champvent fixture should keep free evidence');
  const echallensListings = extractEchallensListings('<div id="jcl_layout_body"><div class="item-event" itemscope itemtype="https://schema.org/Event"><meta itemprop="url" content="https://www.echallens.ch/vivre-a-echallens/manifestations/calendrier-des-manifestations/169-non-categorise/470982-rando-des-blés-2026.html"/><meta itemprop="name" content="Rando des Blés 2026"/><meta itemprop="startDate" content="2026-06-21T09:00:00+02:00"/><h3><a class="eventtitle" href="/vivre-a-echallens/manifestations/calendrier-des-manifestations/169-non-categorise/470982-rando-des-blés-2026.html">Rando des Blés 2026</a></h3><h5 class="date-event">21-06-2026 9:00</h5></div></div>', SOURCES.echallens.url);
  assert.strictEqual(echallensListings.length, 1);
  const echallensEvent = parseEchallensDetail('<main><div class="jcal_event details_event" itemscope itemtype="https://schema.org/Event"><meta itemprop="url" content="https://www.echallens.ch/vivre-a-echallens/manifestations/calendrier-des-manifestations/169-non-categorise/470982-rando-des-blés-2026.html"/><h1 itemprop="name">Rando des Blés 2026</h1><div class="date-event jcl_event_detail"><meta itemprop="startDate" content="2026-06-21T09:00:00+0200" />Dim. 21 Jui, 2026 9:00 - 16:00</div><div class="eventdesclarge"><p>Randonnée populaire familiale. Plus d\'informations sur le site du <a href="https://vcechallens.ch/larandodesbles/">Vélo Club</a>.</p></div></div></main>', echallensListings[0]);
  assert.strictEqual(echallensEvent.source, 'echallens');
  assert.strictEqual(echallensEvent.startDate, '2026-06-21T09:00:00+02:00');
  assert.strictEqual(echallensEvent.endDate, '2026-06-21T16:00:00+02:00');
  assert.strictEqual(echallensEvent.city, 'Echallens');
  assert(echallensEvent.officialSources.some(u => /vcechallens/.test(u)), 'Échallens fixture should preserve external organizer evidence');
  const manual = loadManualJohanEvents();
  assert(manual.events.length >= 8, 'manualJohan source should load Johan-provided events');
  assert(manual.events.some(e => e.title === 'Tu comprendras quand tu seras grand' && e.startDate.startsWith('2026-10-25T11:00:00')), 'manualJohan should include theatre programme OCR/official entries');
  assert(manual.events.every(e => e.source === 'manualJohan' && e.url.startsWith('manual://johan/')), 'manualJohan events should have stable manual URLs');
  assert(manual.events.some(e => e.confidenceStatus === 'confirmed' && e.officialSources.length), 'manualJohan confirmed entries should carry official-source provenance');
  assert(manual.events.some(e => e.confidenceStatus === 'needs_review'), 'manualJohan uncertain OCR entries should remain needs_review');
  const manualNeedsReview = manual.events.find(e => e.confidenceStatus === 'needs_review' && e.startDate);
  assert.strictEqual(rejectionReason(manualNeedsReview, { start: manualNeedsReview.startDate.slice(0, 10), endExclusive: '2099-01-01' }), 'manual_needs_review');
  const officialWebDuplicate = normalizeEvent({ source: 'theatreOfficialFixture', title: 'Tu comprendras quand tu seras grand', startDate: '2026-10-25T11:00:00+01:00', city: 'Neuchâtel', locationText: 'Théâtre du Passage, Neuchâtel', url: 'https://www.theatredupassage.ch/abonnements/passdecouverte/passfamille', ageText: 'Dès 6 ans', description: 'Fixture officielle' });
  const duplicateManual = manual.events.find(e => e.title === officialWebDuplicate.title && e.startDate === officialWebDuplicate.startDate);
  assert.strictEqual(canonicalRecommendationPool([duplicateManual, officialWebDuplicate])[0].source, 'theatreOfficialFixture', 'official web sources should win recommendation dedupe over manual OCR/DB entries');
  const candidates = loadPrioritizedSourceCandidates();
  assert(candidates.diagnostics.topCandidates.some(s => /passage/i.test(s.name)), 'source candidates should include Théâtre du Passage');
  assert(candidates.diagnostics.topCandidates.some(s => /pommier/i.test(s.name)), 'source candidates should include Le Pommier');
  assert(candidates.diagnostics.topCandidates.some(s => /Benno Besson/i.test(s.name)), 'source candidates should include Théâtre Benno Besson');
  assert(candidates.diagnostics.topCandidates.some(s => /Échandole|Echandole/i.test(s.name)), 'source candidates should include L’Échandole');
  // --- Two-stage scoring tests (TASK-229) -----------------------------------
  // A data-poor aggregator candidate (j3l-style: strong listing signals, but no
  // description/age/price) should be selected as promising, get its detail page
  // fetched, and rise after enrichment. A non-promising far/dull event must never
  // be fetched.
  {
    const twoWindow = { start: '2026-05-23', endExclusive: '2026-05-25' };
    const poor = normalizeEvent({
      source: 'j3l',
      title: 'Atelier nature et découverte des animaux pour enfants',
      startDate: '2026-05-23T10:00:00+02:00',
      locationText: 'Yverdon-les-Bains',
      url: 'https://agenda.example.invalid/atelier-nature-enfants'
      // deliberately no description / ageText / priceText → data-poor
    });
    const dull = normalizeEvent({
      source: 'j3l',
      title: 'Assemblée générale ordinaire du comité',
      startDate: '2026-05-23T20:00:00+02:00',
      locationText: 'Genève',
      description: 'Ordre du jour statutaire, rapports annuels et votations internes du comité pour les membres.',
      ageText: 'adultes / membres',
      priceText: 'Réservé aux membres',
      url: 'https://agenda.example.invalid/assemblee-generale'
    });
    assert(isDataPoor(poor), 'poor candidate should be data-poor');
    assert(!isDataPoor(dull), 'dull candidate is data-rich, not a fetch target');

    const scoredTwo = [poor, dull].map(event => ({ event, score: scoreEventStage1(event, twoWindow) }));
    const stage1Poor = scoredTwo[0].score.total;

    // Detail page the enrichment layer will fetch for the poor candidate only.
    const detailHtml = '<html><body><main><h1>Atelier nature et découverte des animaux pour enfants</h1>' +
      '<p>Organisation Pro Natura. Lieu Yverdon-les-Bains. Horaires 10h-12h. Prix Gratuit. ' +
      'Atelier famille dès 4 ans: observation des insectes, des oiseaux et petite balade nature au bord du lac ' +
      'avec un animateur. Sur inscription, goûter offert aux enfants.</p></main></body></html>';
    const fetched = [];
    const fetchDetail = async (url) => {
      fetched.push(url);
      if (/atelier-nature-enfants/.test(url)) return detailHtml;
      throw new Error(`unexpected fetch: ${url}`);
    };

    // Threshold chosen so only the strong listing candidate is promising; topN=0 so
    // selection is threshold-only (the dull event must not sneak in via top-N).
    const cfg = { stage1Threshold: stage1Poor, topNPerSource: 0, maxDetailFetches: 25, fetchDetail };
    const stats = await enrichPromisingCandidates(scoredTwo, twoWindow, cfg);

    assert.deepStrictEqual(fetched, [poor.url], `only the promising data-poor candidate should be fetched, got ${JSON.stringify(fetched)}`);
    assert.strictEqual(stats.fetchAttempts, 1, `exactly one detail fetch expected, got ${stats.fetchAttempts}`);
    assert.strictEqual(stats.enrichedRescored, 1, 'enriched candidate should be re-scored');
    const poorItem = scoredTwo.find(s => s.event.url === poor.url);
    assert(poorItem.enriched, 'poor candidate should be marked enriched');
    assert(poorItem.score.total > stage1Poor, `enriched score ${poorItem.score.total} should exceed stage-1 ${stage1Poor}`);
    assert(poorItem.event.ageMin === 4, `enrichment should extract "dès 4 ans" (got ${poorItem.event.ageMin})`);
    assert(/gratuit/i.test(poorItem.event.priceText), 'enrichment should extract the free-entry price');

    // Robust fallback: a fetch that throws must leave the stage-1 score intact.
    const scoredFail = [normalizeEvent({ ...poor })].map(event => ({ event, score: scoreEventStage1(event, twoWindow) }));
    const s1 = scoredFail[0].score.total;
    const failStats = await enrichPromisingCandidates(scoredFail, twoWindow, {
      stage1Threshold: s1, topNPerSource: 0, fetchDetail: async () => { throw new Error('network down'); }
    });
    assert.strictEqual(failStats.fetchFailures, 1, 'one failed fetch expected');
    assert.strictEqual(scoredFail[0].score.total, s1, 'failed enrichment must fall back to stage-1 score');
    assert(!scoredFail[0].enriched, 'failed candidate should not be marked enriched');
    console.log(`[TEST] two-stage scoring: poor ${stage1Poor} -> ${poorItem.score.total} (enriched), dull never fetched, fetch-failure falls back cleanly`);
  }

  // --- Digest selection tests (TASK-230) ------------------------------------
  // Reproduces the reported bug: high-scoring permanent Champ-Pittet / Grandson
  // exhibits (in-window every weekend) used to take all 5 slices and evict the
  // dated one-off gems. Asserts diversity-by-source, the evergreen cap, and a
  // deterministic score-desc order.
  {
    const win = { start: '2026-08-22', endExclusive: '2026-08-24' };
    const evergreen = (source, id, total) => ({
      event: { source, id, title: id, url: `https://x.invalid/${id}`, startDate: '2026-03-28', endDate: '2026-12-31' },
      score: { total, label: 'recommandé', reasons: [], caveats: [] }
    });
    const dated = (source, id, total) => ({
      event: { source, id, title: id, url: `https://x.invalid/${id}`, startDate: '2026-08-23', endDate: null },
      score: { total, label: 'recommandé', reasons: [], caveats: [] }
    });

    // evergreen-vs-dated helper
    assert(isEvergreenEvent(evergreen('champPittet', 'cp', 96).event, win), 'permanent exhibit (long span, starts before, runs past) is evergreen');
    assert(!isEvergreenEvent(dated('grandsonChateau', 'gc', 94).event, win), 'dated one-off on the target weekend is not evergreen');
    assert(!isEvergreenEvent({ source: 's', startDate: '2026-08-23', endDate: '2026-08-25' }, win), 'a 2-day weekend event is not evergreen even if it spills one day past');
  {
    // Friday-evening extension (2026-09-23): Friday ≥17h events join the Sat–Sun window.
    const w = nextWeekendWindow(new Date('2026-09-23T08:00:00Z'));
    assert.deepStrictEqual(w, { start: '2026-09-26', endExclusive: '2026-09-28', friday: '2026-09-25' }, 'weekend window carries the preceding Friday');
    assert.strictEqual(windowFriday({ start: '2026-09-26', endExclusive: '2026-09-28' }), '2026-09-25', '--window without friday derives it from a Saturday start');
    const base = { source: 'yverdonVille', title: 'Last Friday', url: 'https://example.ch/lf', locationText: 'Sports 5, Yverdon-les-Bains', city: 'Yverdon-les-Bains', description: 'DJ, food trucks, en famille' };
    const friEve = { ...base, startDate: '2026-09-25T17:00:00+02:00' };
    assert(isFridayEveningEvent(friEve, w), 'Friday 17h counts as Friday evening');
    assert.strictEqual(rejectionReason(friEve, w), null, 'Friday-evening event is not rejected as outside window');
    assert.strictEqual(scoreEvent(friEve, w).details.date.reason, 'vendredi soir (dès 17h)', 'Friday evening gets its own date-fit reason');
    assert(/^outside_window/.test(rejectionReason({ ...base, startDate: '2026-09-25T14:00:00+02:00' }, w)), 'Friday afternoon stays outside the window');
    assert(/^outside_window/.test(rejectionReason({ ...base, startDate: '2026-09-25' }, w)), 'date-only Friday stays outside the window');
    assert(/^outside_window/.test(rejectionReason({ ...base, startDate: '2026-09-24T18:00:00+02:00' }, w)), 'Thursday evening stays outside the window');
  }

    const pool = [
      evergreen('champPittet', 'cp-abeilles', 96),
      evergreen('champPittet', 'cp-sentier', 95),
      evergreen('champPittet', 'cp-quivitla', 94),
      evergreen('grandson', 'gr-expo1', 93),
      evergreen('grandson', 'gr-expo2', 92),
      dated('grandsonChateau', 'gc-armoirie', 94),
      dated('echallensTourisme', 'et-mondes', 92),
      dated('fribourgTerroir', 'ft-prehistoire', 90),
      dated('avenches', 'av-aventicum', 88)
    ];
    // Shuffle to prove the selection sorts deterministically regardless of input order.
    const shuffled = [pool[5], pool[0], pool[8], pool[3], pool[6], pool[1], pool[7], pool[4], pool[2]];
    const top = shortlistedRecommendations(shuffled, win, { size: 5 });

    assert.strictEqual(top.length, 5, `shortlist should fill to 5, got ${top.length}`);
    const sources = top.map(t => t.event.source);
    assert.strictEqual(new Set(sources).size, 5, `each shortlist entry should come from a distinct source, got ${sources.join(', ')}`);
    const evergreenPicked = top.filter(t => isEvergreenEvent(t.event, win)).length;
    assert(evergreenPicked <= SHORTLIST_MAX_EVERGREEN, `at most ${SHORTLIST_MAX_EVERGREEN} evergreen entry expected, got ${evergreenPicked}`);
    for (const gem of ['gc-armoirie', 'et-mondes', 'ft-prehistoire']) {
      assert(top.some(t => t.event.id === gem), `dated gem ${gem} should surface in the shortlist`);
    }
    const cpCount = sources.filter(s => s === 'champPittet').length;
    assert(cpCount <= 1, `Champ-Pittet must not monopolise the shortlist, got ${cpCount} entries`);
    // Determinism: same pool → identical ids in identical order.
    const again = shortlistedRecommendations(pool, win, { size: 5 }).map(t => t.event.id);
    assert.deepStrictEqual(top.map(t => t.event.id), again, 'selection must be deterministic across input orderings');

    // Thin pool: only same-source evergreen exhibits still return all of them
    // (escalation) rather than dropping below the old slice() count.
    const thin = [evergreen('champPittet', 'a', 96), evergreen('champPittet', 'b', 95), evergreen('champPittet', 'c', 94)];
    assert.strictEqual(shortlistedRecommendations(thin, win, { size: 5 }).length, 3, 'thin same-source pool should still fill from what exists');
    console.log(`[TEST] digest selection (TASK-230): 5 distinct sources, ${evergreenPicked} evergreen, dated gems surfaced, deterministic`);
  }

  // --- TASK-231: taste curation, top-10, anti-repetition, feedback, LLM re-rank ---
  {
    const win = { start: '2026-08-22', endExclusive: '2026-08-24' };
    // Raw event objects (not normalizeEvent, which regenerates the id) so tests can
    // address candidates by a stable id handle.
    const mk = (source, id, title, extra = {}) => ({
      event: { source, id, title, description: '', tags: [], url: `https://x.invalid/${id}`, startDate: '2026-08-23', endDate: null, ...extra },
      score: { total: 80, baseTotal: 80, label: 'recommandé', reasons: [], caveats: [] }
    });

    // Taste signals: civic near-excluded, art demoted, generic walk demoted,
    // festival/terroir boosted, evergreen penalised, dated one-off bonused.
    const civic = tasteSignals(normalizeEvent({ source: 's', title: 'Conseil communal — séance publique', startDate: '2026-08-23' }), win);
    assert(civic.flags.includes('civic') && civic.delta <= -30, `civic should be near-excluded, got ${civic.delta}`);
    const art = tasteSignals(normalizeEvent({ source: 's', title: 'Vernissage — exposition de peinture et sculpture', startDate: '2026-08-23' }), win);
    assert(art.flags.includes('art'), 'art event should carry the art flag');
    const temple = tasteSignals(normalizeEvent({ source: 's', title: 'Visite du Temple', startDate: '2026-08-23' }), win);
    assert(temple.flags.includes('religious') && temple.delta <= -10, `religious visit should be penalised, got ${temple.delta}`);
    const noel = tasteSignals(normalizeEvent({ source: 's', title: 'Marché de Noël devant l\'église', startDate: '2026-08-23' }), win);
    assert(!noel.flags.includes('religious'), 'festive event at a church is not penalised as religious');
    const senior = tasteSignals(normalizeEvent({ source: 's', title: 'Après-midi découverte sportive Pro Senectute', startDate: '2026-08-23' }), win);
    assert(senior.flags.includes('seniors') && senior.delta <= -30, `seniors event should be near-excluded, got ${senior.delta}`);
    // Andy's interests (2026-12-16): boosted by day, never flagged in the evening.
    const chessDay = tasteSignals(normalizeEvent({ source: 's', title: 'Initiation aux échecs pour enfants', startDate: '2026-08-23T14:00:00+02:00' }), win);
    assert(chessDay.flags.includes('andy-interest') && chessDay.delta > 0, 'daytime chess initiation gets the Andy interest bonus');
    const gamesEve = tasteSignals(normalizeEvent({ source: 's', title: 'Soirée-jeux de société', startDate: '2026-08-23T19:30:00+02:00' }), win);
    assert(gamesEve.flags.includes('andy-interest-evening') && gamesEve.delta <= -40, 'evening board-game event is pushed under the 60 gate');
    const lotoEve = tasteSignals(normalizeEvent({ source: 's', title: 'Loto des Fêtes', city: 'Grandson', locationText: 'Grandson', startDate: '2026-08-23T20:00:00+02:00' }), win);
    assert(lotoEve.flags.includes('andy-interest-evening'), 'evening loto is not signalled');
    const lotoFar = tasteSignals(normalizeEvent({ source: 'echallens', title: 'Loto de Noël', city: 'Echallens', locationText: 'Echallens', startDate: '2026-08-23T14:00:00+02:00' }), win);
    assert(lotoFar.flags.includes('loto-too-far'), 'loto far from Grandson is not signalled');
    const lotoNear = tasteSignals(normalizeEvent({ source: 'grandson', title: 'Loto des enfants', city: 'Grandson', locationText: 'Grandson', startDate: '2026-08-23T14:00:00+02:00' }), win);
    assert(lotoNear.flags.includes('andy-interest') && !lotoNear.flags.includes('loto-too-far'), 'daytime loto in Grandson region is boosted');
    const roboDay = tasteSignals(normalizeEvent({ source: 's', title: 'Atelier robotique Thymio', startDate: '2026-08-23T10:00:00+02:00' }), win);
    assert(roboDay.flags.includes('andy-interest'), 'daytime robotics workshop gets the bonus');
    const walk = tasteSignals(normalizeEvent({ source: 's', title: 'Balades découverte de Môtiers', startDate: '2026-08-23' }), win);
    assert(walk.flags.includes('generic-walk'), 'generic walk should carry the generic-walk flag');
    const festival = tasteSignals(normalizeEvent({ source: 's', title: 'Fête de la préhistoire — atelier enfants', startDate: '2026-08-23' }), win);
    assert(festival.delta > 0, `festival/terroir should be bonused, got ${festival.delta}`);
    const evergreenSig = tasteSignals(normalizeEvent({ source: 's', title: 'Expo abeilles', startDate: '2026-03-28', endDate: '2026-12-31' }), win);
    assert(evergreenSig.flags.includes('evergreen'), 'permanent exhibit should carry the evergreen flag');

    // applyTasteCuration mutates totals and downgrades civic below the 60 gate.
    const scored = [
      mk('a', 'civic1', 'Conseil communal — votation'),
      mk('b', 'fest1', 'Fête du terroir — atelier enfants'),
      mk('c', 'art1', "Vernissage exposition d'art")
    ];
    applyTasteCuration(scored, win, { feedback: { rules: [] } });
    const civicItem = scored.find(s => s.event.id === 'civic1');
    assert(civicItem.score.total < 60, `civic total should drop below the shortlist gate, got ${civicItem.score.total}`);
    assert(scored.find(s => s.event.id === 'fest1').score.total >= 80, 'festival should be boosted at/above base');

    // Feedback loop: a persisted rule shifts the score on the next run.
    const fb = { rules: [{ match: 'abeilles', delta: -25 }] };
    const adj = feedbackAdjustment(normalizeEvent({ source: 's', title: 'Expo abeilles Pro Natura' }), fb);
    assert.strictEqual(adj.delta, -25, `feedback rule should apply -25, got ${adj.delta}`);

    // Anti-repetition: an event whose signature was shown recently is excluded.
    const e1 = { source: 'grandson', id: 'g1', title: 'Escape Game au château', startDate: '2026-08-23', url: 'https://x/g1' };
    const n1 = { source: 'newsrc', id: 'n1', title: 'Nouveau festival de village', startDate: '2026-08-23', url: 'https://x/n1' };
    const state = recordShownEvents([e1], { file: '/tmp/ka-shown-test.json', now: Date.now() });
    const excl = shownSignaturesWithin(state, 56, Date.now());
    assert(excl.has(eventSignature(e1)), 'recorded event signature should be in the recent-shown set');
    const poolRep = [
      { event: e1, score: { total: 95, label: 'recommandé', reasons: [], caveats: [] } },
      { event: n1, score: { total: 80, label: 'recommandé', reasons: [], caveats: [] } }
    ];
    const repTop = shortlistedRecommendations(poolRep, win, { size: 10, excludeSignatures: excl });
    assert(!repTop.some(t => t.event === e1), 'already-shown event must not be re-proposed');
    assert(repTop.some(t => t.event === n1), 'a fresh event should still be shortlisted');
    require('fs').unlinkSync('/tmp/ka-shown-test.json');

    // Top-10 sizing + LLM re-rank ordering (injected, no network).
    const big = [];
    for (let i = 0; i < 14; i++) big.push(mk(`src${i}`, `id${i}`, `Festival ${i}`));
    const { rerankShortlist } = require('./automation/rerank_llm.js');
    const fakeModel = async () => JSON.stringify({
      model: 'test/model',
      outputs: [{ text: '[{"id":"id13","keep":true,"why":"le plus fun"},{"id":"id7","keep":true,"why":"pile dans nos goûts"}]' }]
    });
    const rr = await rerankShortlist(big, win, { runModel: fakeModel });
    assert(rr && rr.ranking.length === 2, 'LLM re-rank should parse the injected ranking');
    const byId = new Map(big.map(x => [x.event.id, x]));
    rr.ranking.forEach((r, idx) => { byId.get(r.id).score.llm = { rank: idx + 1, why: r.why }; });
    const top10 = shortlistedRecommendations(big, win, { size: 10 });
    assert.strictEqual(top10.length, 10, `digest should be a top-10, got ${top10.length}`);
    assert.strictEqual(top10[0].event.id, 'id13', 'LLM top pick should lead the shortlist');
    assert.strictEqual(top10[1].event.id, 'id7', 'LLM second pick should be second');

    // LLM fallback: a throwing/garbage model resolves to null → deterministic order.
    const bad = await rerankShortlist(big, win, { runModel: async () => 'not json at all' });
    assert.strictEqual(bad, null, 'unparseable model output must fall back to null (deterministic)');
    const throws = await rerankShortlist(big, win, { runModel: async () => { throw new Error('model limit'); } });
    assert.strictEqual(throws, null, 'model error must fall back to null (deterministic)');
    console.log('[TEST] curation (TASK-231): taste rules, top-10, anti-repetition, feedback, LLM re-rank + fallback OK');
  }
  console.log(`[TEST] fixture/date/source-probe tests passed (${fixtures.length} fixtures)`);
}

async function main() {
  if (process.argv.includes('--fixture-test')) { await runFixtureTests(); return; }
  const windowArg = process.argv.find(a => a.startsWith('--window='));
  const window = windowArg ? (() => { const [start, endExclusive] = windowArg.split('=')[1].split(':'); const w = { start, endExclusive }; const friday = windowFriday(w); return friday ? { ...w, friday } : w; })() : nextWeekendWindow(new Date());
  const { events, sourceLogs } = await collectAll();
  const normalized = events.filter(e => e && e.id);
  const recommendationPool = canonicalRecommendationPool(normalized);
  const rejected = [];
  const accepted = [];
  for (const e of recommendationPool) {
    const reason = rejectionReason(e, window);
    if (reason) rejected.push({ reason, event: e }); else accepted.push(e);
  }
  // Stage 1: cheap score for every accepted event on listing-only fields.
  const scored = accepted.map(event => ({ event, score: scoreEventStage1(event, window) }));
  // Stage 2: conditionally fetch detail pages for promising + data-poor candidates
  // and re-score. Falls back to the stage-1 score on any fetch/parse failure.
  const twoStage = await enrichPromisingCandidates(scored, window);
  scored.sort((a, b) => b.score.total - a.score.total);
  console.log(`Two-stage scoring: accepted=${twoStage.accepted} promising=${twoStage.promising} detailFetches=${twoStage.fetchAttempts}/${twoStage.enrichableAccepted} (systematic baseline) success=${twoStage.fetchSuccess} failures=${twoStage.fetchFailures} rescored=${twoStage.enrichedRescored} improved=${twoStage.improved} in ${twoStage.elapsedMs}ms`);

  // TASK-231 curation: taste rules + persisted feedback, then re-sort on the curated
  // total. Anti-repetition excludes anything shown in a recent digest.
  const shownState = loadShownState();
  const excludeSignatures = shownSignaturesWithin(shownState);
  const feedback = loadTasteFeedback();
  applyTasteCuration(scored, window, { feedback });
  scored.sort((a, b) => b.score.total - a.score.total);
  console.log(`Taste curation: applied to ${scored.length} events; feedback rules=${feedback.rules.length}; anti-repetition excludes=${excludeSignatures.size}`);

  // Pool is wide on purpose: the deterministic scorer saturates at 100 on noisy tags,
  // so a narrow cut drops real gems (fêtes, ateliers) before the LLM ever sees them.
  // TASK-231 LLM re-rank of the curated shortlist pool. Bounded (~18 events), and
  // fully fallback-safe: any error/timeout/parse failure keeps the deterministic
  // order so the digest never regresses. Skipped with KA_RERANK=0.
  if (process.env.KA_RERANK !== '0') {
    try {
      const { rerankShortlist } = require('./automation/rerank_llm.js');
      const pool = scored
        .filter(x => x.score.total >= 60 && !excludeSignatures.has(eventSignature(x.event)))
        .slice(0, RERANK_POOL_SIZE);
      const rr = await rerankShortlist(pool, window, {});
      if (rr && Array.isArray(rr.ranking) && rr.ranking.length) {
        const byId = new Map(pool.map(x => [x.event.id, x]));
        rr.ranking.forEach((r, idx) => {
          const it = byId.get(r.id);
          if (it) it.score.llm = { rank: idx + 1, why: (r.why || '').trim(), keep: r.keep !== false };
        });
        console.log(`LLM re-rank: ${rr.ranking.length}/${pool.length} candidates ranked (model=${rr.model || '?'})`);
      } else {
        console.log('LLM re-rank: no usable ranking → deterministic order (fallback)');
      }
    } catch (err) {
      console.log(`LLM re-rank: error → deterministic fallback (${err.message})`);
    }
  } else {
    console.log('LLM re-rank: disabled via KA_RERANK=0 → deterministic order');
  }

  const digestOpts = { size: DIGEST_SIZE, excludeSignatures };
  const quality = inspectQuality(normalized, accepted, rejected, sourceLogs);
  const summary = telegramSummary(scored, window, digestOpts);
  const reviewQueue = eventReviewQueue(scored, window, digestOpts);

  const now = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = path.join(process.cwd(), 'automation', 'out', `v02-${now}`);
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.join(outDir, 'event-reviews'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'fetch-log.json'), JSON.stringify(sourceLogs, null, 2));
  fs.writeFileSync(path.join(outDir, 'normalized-events.json'), JSON.stringify({ generatedAt: new Date().toISOString(), window, count: normalized.length, events: normalized }, null, 2));
  fs.writeFileSync(path.join(outDir, 'quality-inspection.json'), JSON.stringify(quality, null, 2));
  fs.writeFileSync(path.join(outDir, 'scored-events.json'), JSON.stringify({ window, count: scored.length, scored }, null, 2));
  fs.writeFileSync(path.join(outDir, 'two-stage-scoring.json'), JSON.stringify(twoStage, null, 2));
  fs.writeFileSync(path.join(outDir, 'event-review-queue.json'), JSON.stringify(reviewQueue, null, 2));
  fs.writeFileSync(path.join(outDir, 'event-reviews', 'TODO.md'), eventReviewQueueMarkdown(reviewQueue));
  fs.writeFileSync(path.join(outDir, 'telegram-summary.txt'), summary + '\n');
  fs.writeFileSync(path.join(outDir, 'errors.log'), sourceLogs.filter(s => s.status === 'error').map(s => `${s.source}: ${s.error}`).join('\n'));

  console.log(`Saved artifacts: ${outDir}`);
  console.log(`Raw=${quality.counts.raw} Accepted=${quality.counts.accepted} Rejected=${quality.counts.rejected} Duplicates=${quality.counts.duplicates}`);
  console.log(`Quality: dates=${quality.acceptedQuality.withDatePct}% locations=${quality.acceptedQuality.withLocationPct}% urls=${quality.acceptedQuality.withUrlPct}%`);
  console.log(`Dedicated reviews required before send: ${reviewQueue.count} event(s). See ${path.join(outDir, 'event-reviews', 'TODO.md')}`);
  console.log('\n--- Telegram summary preview (draft, not send-ready) ---\n' + summary);
  if (!sourceLogs.some(s => s.status === 'ok' && s.count > 0)) process.exitCode = 2;
  if (!accepted.length) process.exitCode = 3;
}

if (require.main === module) {
  // Overall wall-clock watchdog: even with per-source timeouts, guarantee the
  // process never hangs forever. A loud non-zero exit (124) lets the cron's
  // failureAlert fire instead of a silent stall. Skipped for the fast fixture run.
  if (!process.argv.includes('--fixture-test')) {
    // Sized from a measured run (2026-08-05): 29 sources at ~18s each when healthy,
    // plus 4 that hang until the 90s per-source guard => ~895s for a full pass.
    // The original 600s dated from a much smaller source list; the ~20 sources added
    // in June 2026 pushed a full run past it, so every run since ~2026-07-18 aborted
    // here before writing an artifact (17 consecutive failures, silent because the
    // cron's alert was separately suppressed). Keep well under the cron's own 2700s
    // timeout so this loud exit 124 stays ours and carries a useful message.
    const MAX_RUNTIME_MS = 1800000; // 30 min
    const watchdog = setTimeout(() => {
      console.error(`Watchdog: run exceeded ${MAX_RUNTIME_MS / 1000}s, aborting (no artifact produced).`);
      process.exit(124);
    }, MAX_RUNTIME_MS);
    watchdog.unref();
  }
  main().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { parseFrenchDate, parseInfomaniakDateRange, normalizeEvent, rejectionReason, scoreEvent, scoreEventStage1, listingView, isDataPoor, isEnrichableUrl, extractDetailFields, mergeEnrichment, selectPromising, enrichPromisingCandidates, TWO_STAGE_CONFIG, telegramSummary, eventReviewQueue, shortlistedRecommendations, isEvergreenEvent, isFridayEveningEvent, windowFriday, nextWeekendWindow, DIGEST_SIZE, TASTE_CONFIG, eventSignature, tasteSignals, applyTasteCuration, loadShownState, shownSignaturesWithin, recordShownEvents, loadTasteFeedback, feedbackAdjustment, SHOWN_STATE_FILE, TASTE_FEEDBACK_FILE, canonicalRecommendationPool, loadManualJohanEvents, loadPrioritizedSourceCandidates, extractGrandsonCalendarOccurrences, parseGrandsonDetail, scrapeGrandson, scrapeYverdon, buildGeocityEvent, parseEmoiEvent, scrapeEmoi, yverdonVilleEventUrl, scrapeYverdonVille, scrapeInfomaniakYverdon, extractAgendaChProfiles, scrapeAgendaCh, extractLaDeriveeApiToken, parseLaDeriveeEvent, scrapeLaDerivee, parseOrbeEvent, scrapeOrbe, extractVallorbeListings, parseVallorbeDetail, parseVallorbeConditions, parseVallorbeStructured, vallorbeFallbackEvent, parseVallorbeEndTime, parseVallorbeDateTime, scrapeVallorbe, extractSainteCroixListings, parseSainteCroixDetail, parseSainteCroixDateTime, sainteCroixFallbackEvent, iwebRangeUrl, fetchDetailsBatched, scrapeSainteCroix, parseChampventDateRanges, extractChampventNewsListings, extractChampventManifestationRows, parseChampventNewsDetail, scrapeChampvent, extractEchallensListings, parseEchallensDetail, scrapeEchallens, extractEchallensTourismeListings, parseEchallensTourismeDateRange, inferYearForDayMonth, parseEchallensTourismeDetail, fetchEchallensTourismeDetails, scrapeEchallensTourisme, extractTempsLibreListings, parseTempsLibreDetail, scrapeTempsLibre, extractTheatreDuPassageFamilyListings, parseTheatreDuPassageDetail, scrapeTheatreDuPassage, extractTheatreBennoBessonListings, scrapeTheatreBennoBesson, parseEchandoleDateText, extractEchandoleListings, parseEchandoleDetail, scrapeEchandole, extractLeProgrammeVaudListings, parseLeProgrammeVaudDetail, scrapeLeProgrammeVaudKids, extractNeuchatelVilleListings, parseNeuchatelVilleDetail, scrapeNeuchatelVille, extractLePommierListings, parseLePommierDetail, scrapeLePommier, avenchesDateToIso, parseAvenchesEvent, scrapeAvenches, parseValleeDeJouxEvent, scrapeValleeDeJoux, parseFribourgHoraire, fribourgCity, parseFribourgDetail, scrapeFribourgTerroir, parsePayerneDateSentence, extractPayerneCards, scrapePayerne, parseVullyListingDate, extractVullyListings, assignVullyYears, scrapeVully, murtenMoratEventUrl, parseMurtenDetailTime, extractMurtenListings, parseMurtenDetail, scrapeMurtenMorat, chavornayEventUrl, parseChavornayDetailTime, extractChavornayListings, parseChavornayDetail, scrapeChavornay, parseLaSaugeDateLine, extractLaSaugeListings, assignLaSaugeYears, scrapeLaSauge, parseParcJuraVaudoisDate, parseParcJuraVaudoisTime, extractParcJuraVaudoisListings, assignParcJuraVaudoisYears, parseParcJuraVaudoisDetail, scrapeParcJuraVaudois, champPittetIsoDate, extractChampPittetListings, parseChampPittetDetail, scrapeChampPittet, ovvInferYear, ovvCityFromAddress, ovvEventId, extractOvvListings, ovvUtcToZurichIso, parseOvvDetail, ovvPrice, ovvEventFromListing, scrapeOvv, parseBuskersEditions, scrapeBuskers, parseNeuchatelStreetFoodInfo, scrapeNeuchatelStreetFood, castrumUtcToZurichIso, extractCastrumListings, castrumEventFromRow, scrapeCastrum, parseMaisonAilleursSlugDate, maisonAilleursLead, maisonAilleursTime, maisonAilleursAgeText, maisonAilleursPrice, maisonAilleursEventFromRecord, scrapeMaisonAilleurs, lateniumLead, lateniumTime, lateniumPrice, lateniumAgeText, lateniumEventFromRecord, scrapeLatenium, haversineKm, extractJ3lFeatures, j3lScopedRows, j3lIsoDate, j3lEventFromRow, scrapeJ3l, parseGrandsonChateauDates, parseGrandsonChateauTime, extractGrandsonChateauListings, parseGrandsonChateauDetail, grandsonChateauEventsFromListing, scrapeGrandsonChateau, parseMuseeYverdonDate, extractMuseeYverdonListings, parseMuseeYverdonDetail, museeYverdonEventsFromListing, scrapeMuseeYverdon, parseBibliothequeYverdonTitleDate, extractBibliothequeYverdonListings, parseBibliothequeYverdonDetail, bibliothequeYverdonEventFromListing, scrapeBibliothequeYverdon, extractSunsetJazzDays, sunsetJazzEventFromDay, scrapeSunsetJazz, laSarrazDayFromDetails, laSarrazPrice, parseLaSarrazEvent, scrapeChateauLaSarraz, parsePomyEvent, scrapePomy, parseChamblonEvent, scrapeChamblon, parseMathodEvent, scrapeMathod, extractCossonayListings, cossonaySummaryTimes, parseJEventsDetail, parseCossonayDetail, scrapeCossonay, scrapeJEventsCommune, parseFontainesDetail, scrapeFontaines, parseEventonJsonLdDate, valDeTraversCity, extractValDeTraversListings, valDeTraversEventFromRow, fetchValDeTraversTypes, scrapeValDeTravers, vaudfamilleDateParam, parseVaudfamilleLastPage, extractVaudfamilleListings, vaudfamilleEventFromListing, scrapeVaudfamille, cacyInferYear, parseCacyDateLine, extractCacyListings, parseCacyDetail, cacyEventFromListing, scrapeCacy, laMariveDateToIso, extractLaMariveListings, parseLaMariveDetail, laMariveEventFromListing, scrapeLaMarive, vaudTourismeMapIndex, parseVaudEventCards, collapseDateRuns, vaudTourismeCity, vaudTourismeEventsFromGroup, scrapeVaudTourisme, parseTerreNatureDateRange, terreNatureLocation, terreNatureWithinScope, terreNaturePractical, extractTerreNatureDetailFields, terreNatureEventFromDetail, scrapeTerreNature, isAdultAlcoholFocused, parseNeuchatelVinsTerroirDate, neuchatelVinsTerroirPlace, neuchatelVinsTerroirPractical, extractNeuchatelVinsTerroirCards, neuchatelVinsTerroirEventFromCard, scrapeNeuchatelVinsTerroir, parseLanterneDate, parseLanterneMagiqueClub, parsePetiteLanterne, lanterneMagiqueEvents, petiteLanterneEvents, scrapeLanterneMagique, parseQuicksiteDateHolder, quicksiteWindowQuery, extractQuicksiteListings, parseQuicksiteMeta, parseQuicksiteDetail, lucensEventFromListing, scrapeLucens, romainmotierDate, extractRomainmotierListings, romainmotierEventFromListing, scrapeRomainmotier, extractOronListings, parseOronIcal, parseOronTime, parseOronDetail, oronEventFromListing, scrapeOron, parseExploritDateLine, extractExploritListings, parseExploritDetail, exploritEventFromListing, parseExploritCampPeriods, exploritCampEvents, scrapeExplorit };
