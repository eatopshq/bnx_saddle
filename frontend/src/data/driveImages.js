// Real BnX workshop photography, sourced from the client's shared Drive
// folder ("Photos shared by client") and self-hosted in /public/images.
// (Google Drive blocks cross-origin <img>/fetch embedding of shared files —
// hotlinking directly from Drive doesn't work reliably, so these were
// downloaded once and resized/compressed for web use.)
const local = (file) => `/images/${file}`

export const driveImages = {
  blackTealMain: local('blackTealMain.jpg'), // black roughout, teal buckstitch
  blackTealAngle: local('blackTealAngle.jpg'), // same saddle, second angle
  blackWhiteStitch: local('blackWhiteStitch.jpg'),
  navyWhiteStitch: local('navyWhiteStitch.jpg'),
  chestnutTooled: local('chestnutTooled.jpg'), // rust/tan hand-tooled
  brownFloralTooled: local('brownFloralTooled.jpg'),
  greenSignature: local('greenSignature.jpg'),
  greenSignatureAlt: local('greenSignatureAlt.jpg'),
  plainBlack: local('plainBlack.jpg'),

  heroSlides: [
    { src: local('blackTealMain.jpg'), label: 'Black roughout saddle, teal buckstitch' },
    { src: local('chestnutTooled.jpg'), label: 'Chestnut hand-tooled saddle' },
    { src: local('greenSignature.jpg'), label: 'Green signature saddle' },
    { src: local('brownFloralTooled.jpg'), label: 'Brown floral-tooled saddle' },
    { src: local('navyWhiteStitch.jpg'), label: 'Navy saddle, white stitch' },
    { src: local('blackWhiteStitch.jpg'), label: 'Black roughout saddle, white stitch' },
  ],

  // Workshop process detail shots (two build sessions, "3apr"/"8apr"),
  // used for the Build Journal filmstrips, Our Story workshop grid, and
  // blog covers — real BnX photography, not stock placeholders.
  storyHero: local('8apr-50.jpg'), // saddle mounted, dynamic wide shot

  journalTree: local('8apr-19.jpg'),
  journalSkirt: local('3apr-33.jpg'),
  journalTooling: local('8apr-07.jpg'),
  journalBuckstitch: local('3apr-11.jpg'),
  journalFinished: local('8apr-49.jpg'),

  pdpTreeDay2: local('3apr-04.jpg'),
  pdpToolingDay14: local('8apr-42.jpg'),
  pdpBuckstitchDay21: local('3apr-21.jpg'),

  homeWorkshopStitching: local('3apr-49.jpg'),
  homeWorkshopLeather: local('3apr-38.jpg'),
  homeWorkshopTreeShaping: local('8apr-20.jpg'),
  homeWorkshopTooling: local('8apr-08.jpg'),
  homeWorkshopFinished: local('8apr-37.jpg'),
  homeWorkshopHardware: local('8apr-33.jpg'),

  storyWorkshopStitching: local('8apr-11.jpg'),
  storyWorkshopLeather: local('3apr-46.jpg'),
  storyWorkshopTreeShaping: local('3apr-08.jpg'),
  storyWorkshopHardware: local('3apr-22.jpg'),

  blogChoosing: local('8apr-05.jpg'),
  blogBuildDays: local('3apr-45.jpg'),
  blogGulletFit: local('8apr-25.jpg'),
  blogShipping: local('3apr-50.jpg'),

  // Finished-saddle studio shots from the 2026-27 order photography
  // (saddle on the stand, garden backdrop). Portrait, ~900px wide.
  recentBuilds: [
    { n: '01', label: 'Chestnut roughout barrel saddle, white buckstitch' },
    { n: '02', label: 'Black roughout barrel saddle, white buckstitch' },
    { n: '03', label: 'Black roughout barrel saddle, hand-tooled accents' },
    { n: '04', label: 'Charcoal roughout barrel saddle, tooled skirt' },
    { n: '05', label: 'Black roughout barrel saddle, tooled tan seat' },
    { n: '06', label: 'Black roughout barrel saddle, tooled tan seat' },
    { n: '07', label: 'Chocolate roughout barrel saddle, silver conchos' },
    { n: '08', label: 'Chestnut roughout barrel saddle' },
    { n: '09', label: 'Chocolate barrel saddle, tooled tan seat' },
    { n: '10', label: 'Black roughout barrel saddle, silver stitch' },
    { n: '11', label: 'Chocolate barrel saddle, tooled tan seat' },
    { n: '12', label: 'Dark chocolate roughout barrel saddle' },
    { n: '13', label: 'Chocolate roughout barrel saddle' },
    { n: '14', label: 'Chocolate roughout barrel saddle, silver conchos' },
    { n: '15', label: 'Chestnut roughout barrel saddle, white buckstitch' },
    { n: '16', label: 'Dark chocolate barrel saddle, white buckstitch' },
  ].map((b) => ({ id: 'build-' + b.n, label: b.label, src: local('build-' + b.n + '.jpg') })),
}

/** Blog/product image: a built-in key (e.g. "blackTealMain"), a /images path, or an https URL. */
export function resolveImage(value) {
  if (!value || typeof value !== 'string') return undefined
  if (driveImages[value] && typeof driveImages[value] === 'string') return driveImages[value]
  return value.startsWith('/') || value.startsWith('https://') ? value : undefined
}
