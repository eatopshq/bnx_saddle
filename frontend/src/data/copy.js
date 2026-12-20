// Fixed site copy, used verbatim per the approved content brief.

import { driveImages } from './driveImages.js'

export const hero = {
  eyebrow: 'Balius & Xanthus Saddlery',
  title: 'Your horse is one of a kind. Your saddle should be too.',
  subtitle: 'A custom saddle at the most affordable price. 23 years of experience in the equestrian business.',
  cta: 'Explore Saddles',
}

export const trustItems = ['23+ Years', 'Custom Hand-Built Trees', 'Ships Worldwide', 'You Watch It Built']

export const whyTrust = [
  'We build our own saddle trees (hand-built in-house, fitted from the ground up)',
  '10 master craftsmen, 15+ years each (India’s historic leather craft)',
  'You see it being built (real photo updates)',
  'Shipped worldwide, packed to arrive right (US/Canada/Australia)',
  'A real person answers you (no call centers; multilingual incl. Spanish)',
]

export const disciplines = [
  { name: 'Barrel', slug: 'barrel', description: 'Built for speed around the barrel.', shopLabel: 'Shop Barrel', image: driveImages.blackWhiteStitch },
  { name: 'Lightweight', slug: 'lightweight', description: 'Less bulk, same fit, leather backed.', shopLabel: 'Shop Lightweight', image: driveImages.navyWhiteStitch },
  { name: 'Ranch', slug: 'ranch', description: 'Full skirts, all-day comfort — built for real work.', shopLabel: 'Shop Ranch', image: driveImages.chestnutTooled },
  { name: 'Roper', slug: 'roper', description: 'Reinforced horn and tree for the jerk of a catch.', shopLabel: 'Shop Roper', image: driveImages.plainBlack },
  { name: 'Trail', slug: 'trail', description: 'All-day cushion for the miles between camps.', shopLabel: 'Shop Trail', image: driveImages.brownFloralTooled },
  { name: 'Spectrum', slug: 'spectrum', description: 'Our premium signature builds — top-grain hides, hand tooling.', shopLabel: 'Shop Spectrum', eyebrow: 'Signature line', image: driveImages.greenSignature },
]

export const myth = {
  eyebrow: 'The Myth',
  title: 'Named for the horses that never die.',
  paragraphs: [
    'In Homer’s telling, Achilles rode two horses that could never die — Balius and Xanthus. We took their name because it’s the standard we build to: saddles made to outlast the rider.',
    'For 23 years, one family in India has built every BnX saddle by hand — ten master craftsmen, each with more than fifteen years at the bench.',
  ],
  meta: '23 Years · One Family · India',
}

export const ourStory = {
  eyebrow: 'Our Story',
  heroTitle: 'Named for the horses that never die.',
  pullQuote: 'In Homer’s telling, Achilles rode two horses that could never die — Balius and Xanthus. We took their name because it’s the standard we build to: saddles made to outlast the rider.',
  paragraph2: 'For 23 years, one family in India, home to centuries of leatherwork, has built every BnX saddle by hand. Ten master craftsmen, each with more than fifteen years at the bench, shape every barrel racer, ranch, roper, and trail saddle we make.',
  section2: {
    heading: 'We build our own trees.',
    customHeading: 'Most shops buy a tree. We build ours.',
    body: 'Most makers buy a stock tree and adjust around it. We hand-build ours in-house, so your gullet, seat, and skirt are fitted to your horse from the ground up — pine wood, reinforced with fibreglass, and warrantied five years.',
  },
  section3: {
    heading: 'And you watch it happen.',
    body: 'From the first cut of leather to the last row of buckstitch, we send real photos of your saddle being built — not a tracking number at the end. Because a custom saddle should arrive exactly as it left our workshop, whether that’s Texas, Alberta, or Queensland.',
  },
}

export const whyTrustDetailed = [
  { title: 'Our own saddle trees', body: 'Hand-built in-house, fitted from the ground up.' },
  { title: '10 master craftsmen', body: '15+ years each, from India’s historic leather craft.' },
  { title: 'You see it being built', body: 'Real photo updates during production.' },
  { title: 'Shipped worldwide', body: 'Packed to arrive right — US, Canada, Australia.' },
  { title: 'A real person answers', body: 'No call centers; multilingual support incl. Spanish.' },
]

export const homeJournalStages = [
  { id: 'tree', label: 'Saddle tree — in progress', caption: 'STAGE 01 · SADDLE TREE — DAYS 1–10', src: driveImages.journalTree },
  { id: 'skirt', label: 'Leather cut — in progress', caption: 'STAGE 02 · LEATHER CUT — DAYS 11–13', src: driveImages.journalSkirt },
  { id: 'tooling', label: 'Tooling — in progress', caption: 'STAGE 03 · TOOLING — DAYS 14–20', src: driveImages.journalTooling },
  { id: 'buckstitch', label: 'Assembly — in progress', caption: 'STAGE 04 · ASSEMBLY — DAYS 21–29', src: driveImages.journalBuckstitch },
  { id: 'finished', label: 'Finished saddle', caption: 'STAGE 05 · FINISHED & QC — DAYS 30–31', src: driveImages.journalFinished },
]

// Homepage "Top pick of the week" — change the SKU here to feature a different saddle.
export const topPick = {
  sku: 'BXBR 4076',
  eyebrow: 'Top Pick Of The Week',
}

export const pdpJournalStages = [
  { id: 'tree-day2', label: 'Tree — day 2', caption: 'TREE — DAY 2', src: driveImages.pdpTreeDay2 },
  { id: 'tooling-day14', label: 'Tooling — day 14', caption: 'TOOLING — DAY 14', src: driveImages.pdpToolingDay14 },
  { id: 'buckstitch-day21', label: 'Buckstitch — day 21', caption: 'BUCKSTITCH — DAY 21', src: driveImages.pdpBuckstitchDay21 },
]

export const workshopPhotos = [
  { id: 'workshop-1', label: 'Hand-stitching detail', src: driveImages.homeWorkshopStitching },
  { id: 'workshop-2', label: 'Leather texture', src: driveImages.homeWorkshopLeather },
  { id: 'workshop-3', label: 'Tree & fork shaping', src: driveImages.homeWorkshopTreeShaping },
  { id: 'workshop-4', label: 'Tooling detail', src: driveImages.homeWorkshopTooling },
  { id: 'workshop-5', label: 'Finished & ready to ship', src: driveImages.homeWorkshopFinished },
  { id: 'workshop-6', label: 'Hand-finished hardware', src: driveImages.homeWorkshopHardware },
]

// Real customer testimonials, sourced verbatim from bnxsaddlery.com/testimonials.
export const allTestimonials = [
  { quote: 'It fits diva like a glove! Spinal relief skirting forward hung stirrups and such a deep comfy seat!', name: 'Gabrielle Koltiska', location: 'Sheridan, Wyoming', product: 'Custom saddle' },
  { quote: 'BNX was an amazing company to order a saddle from...they have a great eye for things, matching and looking good.', name: 'Jess Laney', location: 'Pennsylvania', product: 'Custom saddle' },
  { quote: 'Absolutely loved my saddle! Everyone was very nice and patient and it fits my horse absolutely perfect!', name: 'Brooklyn Johnson', location: 'Gulf Breeze, Florida', product: 'Custom Barrel Saddle' },
  { quote: 'Very nice, she loves it! Fits the horse very well.', name: 'Angele Arbour', location: 'Ontario, Canada', product: 'Custom Saddle' },
  { quote: 'This saddle is beautiful and I love it. It fits my horse perfectly and he seems to enjoy riding again.', name: 'Brianna Ringer', location: 'Hartville, Ohio', product: 'Custom saddle (6 3/4 gullet)' },
  { quote: 'I am beyond impressed working with this company!...they were so responsive and took every detail I talked about.', name: 'Georgia Deal', location: 'North Carolina', product: 'Saddle and breast collar' },
  { quote: 'In love with my new saddle...really good quality, fully customisable, and fast shipping all under $1000!', name: 'Paris Vycke', location: 'Queensland, Australia', product: 'Roper Saddle' },
  { quote: "Received my custom tack set and it's absolutely gorgeous! Very well packaged and extremely well made!", name: 'Tiffany Richards', location: 'Vermont', product: 'Custom tack set' },
  { quote: 'How big, beautiful, comfortable and at a good price!!!', name: 'Alonso', location: 'Guadalajara, Jalisco, Mexico', product: 'Custom saddle' },
  { quote: 'The saddles are of the best quality, super comfortable, the leather is top quality. We are very happy with them.', name: 'Mariana Ramirez Merino', location: 'Guadalajara, Jalisco, Mexico', product: 'Saddles' },
]

// Finished BnX saddles shown on each review card (workshop photography, not customer-supplied photos).
const reviewPhotos = Object.fromEntries(
  allTestimonials.map((t, i) => [t.name, `/images/build-${String(i + 1).padStart(2, '0')}.jpg`]),
)

const toCardTestimonial = (t) => ({
  quote: t.quote,
  photo: reviewPhotos[t.name],
  name: t.name,
  attribution: `${t.name.toUpperCase()} · ${t.product.toUpperCase()} · ${t.location.toUpperCase()}`,
})

// Complete, un-truncated quotes for the Home page's 3-up grid.
export const testimonials = ['Brooklyn Johnson', 'Paris Vycke', 'Tiffany Richards'].map((name) =>
  toCardTestimonial(allTestimonials.find((t) => t.name === name)),
)

// All 10, for the dedicated /ridden-by page.
export const riddenByTestimonials = allTestimonials.map(toCardTestimonial)

export const customCta = {
  title: 'You dream it. We build it.',
  copy: 'Every seat, gullet, and stitch made to your horse. Start a custom order and we’ll send the first workshop photo before we’re done.',
  cta: 'Start a custom order',
}

export const marqueeText = 'BUILT TO ENDURE — BENCH TO BARN. NO ONE IN BETWEEN — SHIPPED WORLDWIDE — MADE BY HAND IN INDIA — '

export const furtherDetails = [
  'Pine wood tree, reinforced with fibreglass, 5-year warranty on normal use. Includes leather latigo, off billet, and stirrups. Seats available 10"–17" in ½" steps. Custom lettering, upgraded stirrups, and personalization available on request. Suede solid-color seat option available.',
  'Lead times: in-stock items ship within 48 hours; custom builds take 28–31 days. Payment accepted via major debit/credit cards, net banking, or PayPal.',
]

export const shipWarrantyPayment = [
  'Ships worldwide · US, Canada, Australia',
  '5-year warranty on the tree, normal use',
  'Major cards, net banking, PayPal accepted',
]

export const careTopics = [
  { title: 'Cleaning & conditioning', body: 'Wipe down after every ride, saddle-soap monthly, and condition roughout leather with a soft brush — never soak it.' },
  { title: 'Choosing a leather', body: 'Roughout grips better in wet weather; smooth leather sheds dust and cleans up faster for showing.' },
  { title: 'Fit & gullet sizing', body: 'Measure your horse’s withers before ordering — regular, wide, and extra-wide gullets cover most builds. Unsure? Ask a question on any product page.' },
  { title: 'Seat size guide', body: '10"–17" in ½" steps — as a rule, sit your hip-to-knee measurement plus two inches.' },
  { title: 'Storage between rides', body: 'A proper saddle stand, out of direct sun, with a breathable cover — never plastic.' },
  { title: 'Tree warranty care', body: 'Every BnX tree carries a 5-year warranty under normal use — avoid dropping or overloading a dry tree.' },
]

export const faqs = [
  { q: 'How long does a custom saddle take?', a: 'In-stock items ship within 48 hours; custom builds take 28–31 days, with build-journal photos along the way.' },
  { q: 'Do you ship outside the US?', a: 'Yes — we ship worldwide and regularly send saddles to Canada and Australia.' },
  { q: 'What if the fit is wrong?', a: 'Every tree is hand-built to the specs you confirm. Reach out before ordering if you are unsure about gullet or seat size — we are glad to help you measure.' },
  { q: 'What payment methods do you accept?', a: 'Major debit and credit cards, net banking, and PayPal. For financing and payment plans, please reach out to us by email.' },
  { q: 'Can I customize an in-stock saddle?', a: 'Limited personalization (lettering, stirrups) can sometimes be added to in-stock pieces — ask us before ordering.' },
]

export const policies = {
  shipping: 'In-stock orders ship within 48 hours; custom builds in 28–31 days. We ship worldwide, with tracked freight to the US, Canada, and Australia. Because every saddle is built to order, returns are accepted only for tree defects or shipping damage within 14 days of delivery — contact us before sending anything back.',
  privacy: 'We collect only what’s needed to build and ship your order — name, contact details, shipping address, and payment information processed securely through our payment partners. We don’t sell customer data. Contact us any time to review or delete what we hold on you.',
  terms: 'All saddles are made to order unless marked "Ships now." Prices are in USD and exclude duties on international shipments. By placing a custom order you agree to the specifications confirmed in your build sheet; changes after production begins may affect lead time and price.',
}

export const contact = {
  address: ['India'],
  phone: '+91-8853418666',
  whatsapp: 'https://wa.me/918853418666',
  email: 'bnxsaddlery@gmail.com',
  hours: 'Mon–Sat, 9am–6pm IST',
  languages: 'English & Spanish support',
  instagram: 'https://instagram.com/bnxsaddlery',
  facebook: 'https://facebook.com/BnXSaddlery',
}

// "Will it fit my horse?" — placed right after the hero trust bar.
export const fitSection = {
  eyebrow: 'Fit First',
  title: 'Built for your horse’s back.',
  lead: 'Not the other way around.',
  intro: 'Will it fit? That’s the only question that matters, and it’s the one a saddle built to a size chart can never answer. Every BnX tree is cut for the horse you actually ride — wide-backed, high-withered, mutton-withered, or gaited.',
  columns: [
    {
      label: 'Gullet',
      body: 'Regular, wide or extra-wide as standard — and beyond, if your horse needs it. We cut our own trees, so we aren’t limited to whatever a supplier keeps in stock.',
    },
    {
      label: 'Wither clearance',
      body: 'Built generous as standard, with wide clearance up to 9″ for high-withered horses — so nothing comes down on the spine, however the horse moves.',
    },
    {
      label: 'Seat',
      body: '10″ to 17″, in half-inch steps. Hard or padded. Your leg, not an average leg.',
    },
  ],
  closing: 'Send us two photos and a wither tracing. We’ll tell you what to order — and if we can’t fit your horse, we’ll say so.',
  ctaPrimary: { label: 'Get a free fit check', to: '/contact' },
  ctaSecondary: { label: 'Ask on WhatsApp', href: contact.whatsapp },
}

// "How ordering actually works" — sits between the featured build and the myth/story section.
export const orderingSteps = {
  eyebrow: 'How It Works',
  title: 'From your first message to your first ride.',
  steps: [
    {
      n: '01',
      title: 'Tell us about your horse.',
      body: 'Discipline, breed, build, what’s gone wrong with saddles before. Photos and a wither tracing if you have them. We usually come back the same day with a spec and a firm price.',
    },
    {
      n: '02',
      title: 'We build the tree.',
      body: 'Pine wood, reinforced with fibreglass, in our own tree shop — with a five-year warranty on it. Almost nobody at this price builds their own trees. It’s the reason we can fit your horse instead of the average horse.',
    },
    {
      n: '03',
      title: 'You watch it happen.',
      body: 'A photograph at every stage — tree, skirt, tooling, buckstitch, finished — straight to your phone. If the tooling or the colour isn’t what you pictured, we change it on the bench, not after it lands.',
    },
    {
      n: '04',
      title: 'It ships.',
      body: 'Boxed, insured, tracked, worldwide — 28–31 days from confirmed spec to dispatch. Import duties and taxes on international orders are the buyer’s responsibility.',
    },
  ],
  ctaPrimary: { label: 'Start your build', to: '/custom' },
  ctaSecondary: { label: 'Ask us a question on WhatsApp', href: contact.whatsapp },
}

// The price argument — why a fully custom saddle costs what it costs.
export const priceArgument = {
  eyebrow: 'Why It Costs What It Costs',
  title: 'A custom saddle for the price of a factory one.',
  paragraphs: [
    'In the US, “custom” usually starts north of $3,000 and takes months. Ours starts at $625 and takes 28–31 days. Not because we cut anything out of the saddle — because there’s no distributor, no importer and no tack-store markup between our bench and your barn.',
  ],
  emphasis: 'You aren’t paying less for a lesser saddle. You’re paying less for the same saddle without four people’s margin stacked on top of it.',
  comparisonNote: 'Figures for other makers are typical market ranges, not any one brand’s pricing — worth checking against a maker directly.',
  columns: ['BnX Custom', 'Typical US Custom Maker', 'Typical Off-the-Shelf Import'],
  rows: [
    { label: 'Typical price', values: ['$625 – $925', '$3,000 – $6,000+', '$300 – $900'] },
    { label: 'Built to your horse', values: ['Yes — tree cut to your measurements', 'Yes', 'No — stock bars only'] },
    { label: 'Tree', values: ['Hand-built in our own shop, 5-yr warranty', 'Usually hand-built or bought in', 'Unspecified, rarely warrantied'] },
    { label: 'Lead time', values: ['28–31 days', 'Often several months', 'Immediate'] },
    { label: 'You see it being built', values: ['Photos at every stage', 'Sometimes', 'No'] },
  ],
}

// "What happens if it's not right" — the guarantee section, placed immediately before the final CTA.
export const guarantee = {
  eyebrow: 'The Guarantee',
  title: 'What happens if it isn’t right.',
  points: [
    {
      title: 'You sign it off before it ships.',
      body: 'Photographs at every stage. If the colour, the tooling or the buckstitch isn’t what you pictured, we change it on the bench — not after it’s crossed an ocean.',
    },
    {
      title: 'Five years on the tree.',
      body: 'If the tree fails in normal use inside five years, we replace it. Accidental damage excepted, and we’ll tell you plainly which is which.',
    },
    {
      title: 'Defects and shipping damage: 14 days.',
      body: 'Custom or not, every order is covered. Contact us within 14 days of delivery and we’ll make it right — no need to send anything back before you hear from us.',
    },
    {
      title: 'Custom saddles are final.',
      body: 'They’re cut to your horse’s measurements and there’s no second customer for them. That’s exactly why we won’t let one leave the bench until you’ve told us you’re happy.',
    },
  ],
  closing: 'Twenty-three years, and the saddle has never been the part we worry about.',
}

// Homepage FAQ, in an accordion between the guarantee and the final CTA.
export const homeFaqs = [
  {
    q: 'How do I know it’ll fit my horse?',
    a: 'Send us two photographs and a wither tracing before you order — we’ll tell you the gullet and seat size to go with. It costs nothing, and if we don’t think we can fit your horse, we’ll tell you that too.',
  },
  {
    q: 'How long does it take?',
    a: 'Custom builds take 28–31 days from confirmed spec to dispatch. In-stock saddles and tack ship within 48 hours.',
  },
  {
    q: 'What’s the tree made of?',
    a: 'A pine wood tree, hand-shaped in our own shop and reinforced with fibreglass — with a five-year warranty against failure in normal use.',
  },
  {
    q: 'Can I return it?',
    a: 'If any order — custom or not — arrives with a defect or shipping damage, contact us within 14 days and we’ll make it right. Custom saddles are otherwise final — they’re cut to your horse, and that’s why you approve photographs at every stage before it ships.',
  },
  {
    q: 'Do you ship to my country?',
    a: 'Yes — we regularly ship to the US, Canada and Australia, and have shipped further afield. Prices are in USD; import duties and taxes on international orders are the buyer’s responsibility.',
  },
  {
    q: 'Can I pay in instalments?',
    a: 'Financing is available at checkout, alongside major cards, net banking and PayPal.',
  },
]

// "Tack & Gear" homepage band — the low-commitment entry point below the fold.
export const tackBand = {
  label: 'Same bench, ships in 2 weeks',
  copy: 'Headstalls, breast collars and matching tacksets — cut from the same hides, tooled at the same benches, out the door in 2 weeks.',
  cta: { label: 'Shop tack & gear', to: '/tack' },
}
