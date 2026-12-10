// Teo's library. Every item is one open RSS feed: podcasts and LibriVox books alike.
// Source: "Teo's starter listening catalogue" (checked 10 Dec 2026).
// To add a show, add one line here with its feed and cover URL.

export type Lang = "FR" | "EN" | "ES";
export type Kind = "podcast" | "book";

export interface CatalogueItem {
  id: string;
  title: string;
  lang: Lang;
  kind: Kind;
  feed: string;
  cover: string;
  /**
   * Feeds list podcasts newest first, and the player plays them in that order.
   * Serial shows (stories told over several episodes) set this so they play from episode 1.
   */
  oldestFirst?: boolean;
}

export const CATALOGUE: CatalogueItem[] = [
  // French podcasts
  { id: "oli", title: "Une histoire et… Oli", lang: "FR", kind: "podcast",
    feed: "https://radiofrance-podcast.net/podcast09/podcast_d555ed4e-dbe5-4908-912e-b3169f9ceede.xml",
    cover: "https://www.radiofrance.fr/s3/cruiser-production-eu3/2025/10/e9ad5830-54bd-4400-b908-5a51daa2b96c/1400x1400_sc_carre-une-histoire-et-oli-generique.jpg" },
  { id: "odyssees", title: "Les Odyssées", lang: "FR", kind: "podcast",
    feed: "https://radiofrance-podcast.net/podcast09/35099478-7c72-4f9e-a6de-1b928400e9e5/rss_20108.xml",
    cover: "https://www.radiofrance.fr/s3/cruiser-production-eu3/2019/07/9d4f9d47-679b-4546-8d26-c768ab84dc62/1400x1400_rf_omm_0000022609_ite.jpg" },
  { id: "bestioles", title: "Bestioles", lang: "FR", kind: "podcast",
    feed: "https://radiofrance-podcast.net/podcast09/podcast_a80ecbd5-df3d-4c9d-bee7-4e3d9efc1974.xml",
    cover: "https://www.radiofrance.fr/s3/cruiser-production-eu3/2025/12/c7b61f65-164a-4ec8-b0dd-74a887acf3bc/1400x1400_sc_carre-bestioles-novembre.jpg" },
  { id: "encore", title: "Encore une histoire", lang: "FR", kind: "podcast",
    feed: "https://feeds.acast.com/public/shows/670d1795df4dd6f896655670",
    cover: "https://assets.pippa.io/shows/670d1795df4dd6f896655670/show-cover.jpeg" },
  { id: "ptites", title: "Les P'tites Histoires", lang: "FR", kind: "podcast",
    feed: "https://feeds.acast.com/public/shows/5b7989f2-e269-4dd2-94c0-752f7bbc687a",
    cover: "https://assets.pippa.io/shows/619570212eacc3a36070252b/1767609079904-4946f769-c0f7-44fc-9f18-fc1589ac53dc.jpeg" },
  { id: "contes", title: "Les contes d'un autre temps", lang: "FR", kind: "podcast",
    feed: "https://feeds.audiomeans.fr/feed/c459750b-aad6-4636-a0d6-c7c7c58015bf.xml",
    cover: "https://static.audiomeans.fr/img/podcast/0694c1ed-41d2-476b-b526-f40e8b1a2247.jpg" },
  { id: "oreilles", title: "Histoires pour les Oreilles", lang: "FR", kind: "podcast",
    feed: "https://anchor.fm/s/1108d6ed4/podcast/rss",
    cover: "https://d3t3ozftmdmh3i.cloudfront.net/staging/podcast_uploaded_nologo/45626717/a81dab9a16d00985.jpg" },

  // French podcasts added 10 Dec 2026 (round 2)
  { id: "conte", title: "Conte-moi l'aventure !", lang: "FR", kind: "podcast",
    feed: "https://feeds.audiomeans.fr/feed/2634f188-47a0-48e1-b4ae-0ac360ed3ac3.xml",
    cover: "https://static.audiomeans.fr/img/podcast/4ab56215-8a76-4423-aaea-b29e05259aa1.jpg" },
  { id: "fondacci", title: "Des histoires en musique", lang: "FR", kind: "podcast",
    feed: "https://feeds.audiomeans.fr/feed/2f301d7e-7dd7-47de-9221-33caea88a5a4.xml",
    cover: "https://static.audiomeans.fr/img/podcast/651edd1a-37a4-46d1-905a-5d5610af6002.jpg" },
  { id: "octave", title: "Octave et Mélo", lang: "FR", kind: "podcast",
    feed: "https://radiofrance-podcast.net/podcast09/podcast_b74c0784-60e1-4d07-a52d-dd62b17ab3e9.xml",
    cover: "https://www.radiofrance.fr/s3/cruiser-production-eu3/2022/05/b54c2fa9-608c-4e37-8166-fb0748e52363/1400x1400_sc_fm-octaveetmelo-vignette-3000x3000px.jpg" },
  { id: "zinstrus", title: "Les Zinstrus", lang: "FR", kind: "podcast",
    feed: "https://radiofrance-podcast.net/podcast09/rss_22142.xml",
    cover: "https://www.radiofrance.fr/s3/cruiser-production-eu3/2024/08/f24dec06-c3ca-4a63-b2f9-8d10b78c16df/1400x1400_sc_zintrus-generique.jpg" },
  { id: "bateaux", title: "Les p'tits bateaux", lang: "FR", kind: "podcast",
    feed: "https://radiofrance-podcast.net/podcast09/35099478-7c72-4f9e-a6de-1b928400e9e5/rss_10137.xml",
    cover: "https://www.radiofrance.fr/s3/cruiser-production-eu3/2023/06/8ec7cb0e-d7b7-4370-b388-e03a9b495dc6/1400x1400_sc_rf_omm_0000038838_ite.jpg" },
  { id: "pommedapi", title: "La grande histoire de Pomme d'Api", lang: "FR", kind: "podcast",
    feed: "https://feed.ausha.co/B6r8OclKP6gn",
    cover: "https://image.ausha.co/ZvneIxFuuDouEZTgDWn7x0K68CMVNtTEohyQDhTx_1400x1400.jpeg" },

  // English podcasts
  { id: "circle", title: "Circle Round", lang: "EN", kind: "podcast",
    feed: "https://rss.wbur.org/circleround/podcast",
    cover: "https://media.wbur.org/wp/2017/06/Circle-Round_3000x3000_Summer.jpg" },
  { id: "spratt", title: "Bedtime Stories with R.A. Spratt", lang: "EN", kind: "podcast",
    feed: "https://rss.buzzsprout.com/852289.rss",
    cover: "https://storage.buzzsprout.com/xtm90y6dvl8iacfsqxfl6kdmsrcy?.jpg" },
  { id: "onemore", title: "One More Tale", lang: "EN", kind: "podcast",
    feed: "https://feeds.acast.com/public/shows/one-more-tale",
    cover: "https://assets.pippa.io/shows/67c4ded0a7ca43b05e0ee57f/1741124213003-590d7d81-aa4b-4939-b741-776b81d2cb13.jpeg" },
  { id: "pirates", title: "Story Pirates", lang: "EN", kind: "podcast",
    feed: "https://feeds.megaphone.fm/LEME2692268862",
    cover: "https://megaphone-images.spotifycdn.com/podcasts/a9e42edc-3a93-11f1-affa-b30a4f4e7cef/image/613d7db4b38654fe865908922a130778.jpg" },
  { id: "wow", title: "Wow in the World", lang: "EN", kind: "podcast",
    feed: "https://rss.art19.com/wow-in-the-world",
    cover: "https://content.production.cdn.art19.com/images/14/d3/c8/dc/14d3c8dc-9cd9-48ea-9a3d-d235825a529a/4bbf0e7addb317eb4e14fcf69fce5edd2f49ad28f14c2aeedbb7793877035bbd9de7a6f013a506a24426e12d4d3ab7dd254c9cea99272b7b9962e9aab283d120.jpeg" },
  { id: "brainson", title: "Brains On!", lang: "EN", kind: "podcast",
    feed: "https://feeds.megaphone.fm/LEME2532531912",
    cover: "https://megaphone-images.spotifycdn.com/podcasts/b89ea504-34f0-11f1-b10d-d70de597c917/image/083709759cb37d3dba5b50f178545727.png" },

  // English podcasts added 10 Dec 2026 (round 2)
  { id: "stories", title: "Stories Podcast", lang: "EN", kind: "podcast",
    feed: "https://feeds.megaphone.fm/STM4306131571",
    cover: "https://megaphone-images.spotifycdn.com/podcasts/ab251c42-5fcb-11ef-a0f6-e7c1506b46d7/image/5fc6f290c925f159c1d8576865d1e96e.png" },
  { id: "greeking", title: "Greeking Out", lang: "EN", kind: "podcast", oldestFirst: true,
    feed: "https://feeds.simplecast.com/BB0tfiQq",
    cover: "https://image.simplecastcdn.com/images/2a5b2793-8836-4839-a6db-63f4ba9ac5e7/420ef276-4fce-4bbe-a497-1cd576d5c40a/3000x3000/0590c224a9d24878b5acc0c5e81f5165.jpg" },
  { id: "shortcurly", title: "Short & Curly", lang: "EN", kind: "podcast",
    feed: "https://www.abc.net.au/feeds/7388142/podcast.xml",
    cover: "https://www.abc.net.au/radio/images/programs-2026/ShortandCurly_800x800.jpg" },
  { id: "eleanor", title: "Eleanor Amplified", lang: "EN", kind: "podcast", oldestFirst: true,
    feed: "https://whyy.org/wp-content/uploads/rss/eleanor.rss",
    cover: "https://whyy-od.streamguys1.com/recast/whyy/20241024145744-PodcastIcon_3000x3000_EA.jpg" },

  // Spanish podcasts
  { id: "cuentos", title: "Cuentos Increíbles", lang: "ES", kind: "podcast",
    feed: "https://feeds.megaphone.fm/SONORO9353867074",
    cover: "https://megaphone-images.spotifycdn.com/podcasts/dcbd17d4-c741-11f1-aeb4-0bae00911618/image/f90f5b6bc9a3d14f52b84dbfecd970b6.jpg" },
  { id: "tiabotas", title: "Cuentos infantiles con La Tía Botas", lang: "ES", kind: "podcast",
    feed: "https://anchor.fm/s/104a8d090/podcast/rss",
    cover: "https://d3t3ozftmdmh3i.cloudfront.net/staging/podcast_uploaded_nologo/43631396/12e576678b556887.jpg" },
  { id: "hoyquiero", title: "Hoy Quiero Contarles", lang: "ES", kind: "podcast",
    feed: "https://www.spreaker.com/show/4241837/episodes/feed",
    cover: "https://d3wo5wojvuv7l.cloudfront.net/t_rss_itunes_square_1400/images.spreaker.com/original/df48d303738d0fe83cf9f32c684a1b75.jpg" },
  { id: "encantados", title: "Cuentos encantados", lang: "ES", kind: "podcast",
    feed: "https://feeds.ivoox.com/feed_fg_f1758796_filtro_1.xml",
    cover: "https://static-2.ivoox.com/canales/9/7/5/6/7271567586579_XXL.jpg" },

  // LibriVox audiobooks (public domain)
  { id: "perrault", title: "Contes du temps passé", lang: "FR", kind: "book",
    feed: "https://librivox.org/rss/131",
    cover: "https://archive.org/download/contes_temps_passe_librivox/Histoires_Contes_temps_passe_moralites_1107.jpg" },
  { id: "iletait", title: "Il était une fois…", lang: "FR", kind: "book",
    feed: "https://librivox.org/rss/3998",
    cover: "https://www.archive.org/download/LibrivoxCdCoverArt8/iletaitunefois2_1104.jpg" },
  { id: "fontaine", title: "Fables de La Fontaine", lang: "FR", kind: "book",
    feed: "https://librivox.org/rss/2292",
    cover: "https://www.archive.org/download/LibrivoxCdCoverArt14/Fables_Fontaine_Bk1_V2_1201.jpg" },
  { id: "justso", title: "Just So Stories", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/1163",
    cover: "https://www.archive.org/download/LibrivoxCdCoverArt/Just_So_Stories_1003.jpg" },
  { id: "oz", title: "The Wonderful Wizard of Oz", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/5827",
    cover: "https://www.archive.org/download/LibrivoxCdCoverArt14/Wonderful_Wizard_Oz_Solo_V2_1202.jpg" },
  { id: "velveteen", title: "The Velveteen Rabbit", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/432",
    cover: "https://archive.org/download/velveteen_rabbit_librivox/Velveteen_Rabbit_1104.jpg" },
  { id: "peter", title: "Peter Rabbit and Others", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/15229",
    cover: "https://archive.org/download/thetaleofpeterrabbitandothers_2008_librivox/peterrabbitotherstories_2008.jpg" },
  { id: "pombo", title: "Fábulas y Verdades", lang: "ES", kind: "book",
    feed: "https://librivox.org/rss/20074",
    cover: "https://archive.org/download/fabulasyverdades_2412_librivox/fabulas_verdades_2412.jpg" },
  { id: "platero", title: "Platero y yo", lang: "ES", kind: "book",
    feed: "https://librivox.org/rss/9920",
    cover: "https://archive.org/download/LibrivoxCdCoverArt17/plateroyyo_1506.jpg" },
  { id: "esopo", title: "Las Fábulas de Esopo", lang: "ES", kind: "book",
    feed: "https://librivox.org/rss/73",
    cover: "https://archive.org/download/fabulas_esopo_01_librivox/Fbulas_Esopo_Vol_01_1107.jpg" },

  // LibriVox audiobooks added 10 Dec 2026 (round 2). The two French ones use the
  // Loyal Books mirror of the LibriVox recording, which has a per-chapter feed.
  { id: "iletait1", title: "Il était une fois… (tome 1)", lang: "FR", kind: "book",
    feed: "https://www.loyalbooks.com/book/Il-etait-une-fois-contes-pour-enfants-1/feed",
    cover: "https://archive.org/services/img/contesethistoirespreferesdesenfants_001_1003_librivox" },
  { id: "tresor", title: "Trésor des Fèves et Fleur des Pois", lang: "FR", kind: "book",
    feed: "https://www.loyalbooks.com/book/tresor-des-feves-et-fleur-des-pois-by-charles-nodier-0904/feed",
    cover: "https://archive.org/services/img/tresordesfevesetfleurdespois_ezwa_0904_librivox" },
  { id: "pooh", title: "Winnie-the-Pooh", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/17468",
    cover: "https://archive.org/download/winniethepooh_2201_librivox/winnie_the_pooh1_2201.jpg" },
  { id: "dolittle", title: "The Story of Doctor Dolittle", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/9671",
    cover: "https://archive.org/download/doctordolittledramatic_1511_librivox/doctordolittle_dr_1511.jpg" },
  { id: "jungle", title: "The Jungle Book", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/6712",
    cover: "https://archive.org/services/img/thejunglebook_pc_librivox" },
  { id: "peterpan", title: "Peter Pan", lang: "EN", kind: "book",
    feed: "https://librivox.org/rss/747",
    cover: "https://archive.org/services/img/peterpan_0801_librivox" },
];

export const DEFAULT_SLOTS: [string, string] = ["oli", "circle"];

export function findItem(id: string): CatalogueItem | undefined {
  return CATALOGUE.find((i) => i.id === id);
}
