// The CGH Supabase project (its own project, not Plotlist's) and the business details, copied from the iPhone/Mac
// app (App/Backend.swift BackendConfig, App/SiteContent.swift). The publishable key is meant to ship in apps: row level
// security decides what it may do.

export const BACKEND = {
  url: 'https://ybamdmavavkeisxolydo.supabase.co',
  key: 'sb_publishable_Fvblee8WymSXgaLJUzVNXg_QVfMP-pp',
  photoBucket: 'yard-photos',
};

export const APP_VERSION = '1.0.17';

export const Business = {
  name: 'CGH Landscape & Services',
  owner: 'Jay Carter',
  ownerFirst: 'Jay',
  phoneDisplay: '(704) 584-8923',
  tel: 'tel:7045848923',
  sms: 'sms:7045848923',
  email: 'j.carter1351@gmail.com',
  instagram: '@c.g.h_landscape',
  website: 'https://11510-nc.github.io/cgh-landscape-app/',
  hours: 'Mon–Sat, 6am–7pm',
  hoursNote: 'Same-day & emergency service available',
  regionLine: 'Charlotte, NC · Rock Hill, York & Clover, SC',
};

export const Site = {
  heroTitleLines: ['North & South Carolina', 'trust CGH with'],
  heroAccent: '1,500+ lawns.',
  heroTail: 'One crew, Charlotte to Rock Hill, York & Clover.',
  heroSub: 'Lawn care, landscaping, tree work, pressure washing & more — residential and commercial, the same trusted crew across both Carolinas.',
  trustPills: [['Established', '2021'], ['100+', 'Clients Served'], ['1,500+', 'Jobs Completed'], ['Licensed', '& Insured'], ['Residential', '& Commercial']],
  servicesHead: 'Full-service lawn care, landscaping & more',
  servicesSub: 'One call covers the whole property — mowing crews, landscaping, tree work, and the handyman jobs that come with owning a home or managing a commercial lot.',
  servicesFoot: 'Free estimates on every job — call for a quote, residential or commercial.',
  services: [
    { id: 'mulch', title: 'Mulch & Pine Needle Install', icon: 'leaf', featured: true, formChoice: 'Mulch & Pine Needle Install',
      blurb: 'Fresh beds, sharp edges, and color that holds all season. Install and removal, sized for any property — this is the upgrade most yards are missing.' },
    { id: 'mowing', title: 'Mowing, Trimming & Blowing', icon: 'scissors', formChoice: 'Mowing / Lawn Care',
      blurb: 'Weekly or bi-weekly crews keeping the cut, edges, and curb clean.' },
    { id: 'aeration', title: 'Aeration & Full Lawn Care', icon: 'drop', formChoice: 'Aeration / Fertilizing',
      blurb: 'Aeration, fertilizing, weed control, shrub care — a real lawn program, not just a mow.' },
    { id: 'cleanups', title: 'Spring & Fall Cleanups', icon: 'wind', formChoice: 'Other',
      blurb: 'Leaf removal and seasonal cleanups so the property looks right every time of year.' },
    { id: 'tree', title: 'Tree Trimming & Removal', icon: 'tree', formChoice: 'Tree Trimming / Removal',
      blurb: 'Trimming and removal handled safely and cleaned up after — no irrigation install, maintenance only.' },
    { id: 'pressure', title: 'Pressure Washing', icon: 'sprinkler', formChoice: 'Pressure Washing',
      blurb: 'Driveways, siding, walkways — restored to looking new.' },
    { id: 'junk', title: 'Junk Removal', icon: 'trash', formChoice: 'Junk Removal',
      blurb: 'Clear it out, fast — yard debris or unwanted items hauled off.' },
    { id: 'handyman', title: 'Handyman Services', icon: 'hammer', formChoice: 'Handyman',
      blurb: 'The smaller jobs around the property that still need a pro.' },
  ],
  steps: [
    ['Call or Request a Free Estimate', 'Tell us what the property needs.'],
    ['We Visit & Quote', 'We look at the property and give you a real price.'],
    ['You Approve, We Schedule', 'Pick a time that works — we show up when we say.'],
    ['Job Done Right', 'Clean work, every time, residential or commercial.'],
  ],
  areaHead: 'One crew, the whole region',
  areaSub: "Charlotte built our reputation. Now the same team and the same standard are serving Rock Hill, York & Clover — it's one service area, not a side trip across the state line.",
  areaTowns: [['Charlotte', 'NC'], ['Matthews', 'NC'], ['Mint Hill', 'NC'], ['Rock Hill', 'SC'], ['York', 'SC'], ['Clover', 'SC']],
  commercialHead: 'Built for property managers too',
  commercialSub: "CGH already handles commercial properties alongside residential work. If you manage a property, HOA, or business location, here's what you're actually getting.",
  responsePromise: "Response promise: reach us before 6pm and we'll respond the same day.",
  afterHours: "After hours? You'll hear from us first thing the next morning.",
  commercialPoints: [
    ['Reliable Scheduling', 'We show up when we say — consistency matters more for a business than a homeowner.'],
    ['One Crew, Every Visit', 'Same standard of work across every visit, not a rotating cast.'],
    ['Licensed & Insured', 'Documentation available for property management requirements.'],
    ['Residential AND Commercial Capacity', 'Already serving both — ready to take on more commercial contracts.'],
  ],
  aboutHead: 'Started solo. Built it into a team.',
  aboutText: 'Jay Carter founded CGH Landscape & Services in 2021. Today he leads a small crew serving more than 100 clients across the Charlotte region and into the Carolinas — over 1,500 jobs completed, residential and commercial. Licensed and insured, and still answering the phone himself.',
  stats: [['2021', 'Established'], ['100+', 'Clients Served'], ['1,500+', 'Jobs Completed']],
  faq: [
    ['Do you serve South Carolina too?', 'Yes — Rock Hill, York, and Clover are part of our regular service area, the same crew and standard as Charlotte.'],
    ['Are you licensed and insured?', 'Yes, fully licensed and insured for residential and commercial work.'],
    ['Do you offer free estimates?', "Every job starts with a free estimate. Call and we'll get you a quote."],
    ['Do you work with commercial properties?', 'Yes — we handle both residential and commercial contracts.'],
    ['What if I need same-day or emergency service?', 'We offer emergency and same-day service for an added fee. Just give us a call.'],
    ['Do you offer recurring billing?', 'Recurring and automatic payment options are coming soon for regular maintenance clients — ask us when you call.'],
  ],
  // The estimate form's choices (must match the database's check constraints).
  formServices: ['Mowing / Lawn Care', 'Mulch & Pine Needle Install', 'Aeration / Fertilizing', 'Tree Trimming / Removal', 'Pressure Washing', 'Junk Removal', 'Handyman', 'Other'],
  formTowns: ['Charlotte, NC', 'Matthews, NC', 'Mint Hill, NC', 'Rock Hill, SC', 'York, SC', 'Clover, SC', 'Other'],
  heardAbout: ['Referral / Word of Mouth', 'Google Search', 'Social Media', 'Yard Sign', 'Door Flyer', 'Truck', 'Other'],
};

export const PAYMENT_METHODS = { cash: 'Cash', check: 'Check', card: 'Card', venmo: 'Venmo', zelle: 'Zelle', cash_app: 'Cash App', other: 'Other' };
export const RECURRENCE = { none: 'One time', weekly: 'Weekly', biweekly: 'Bi-weekly', monthly: 'Monthly' };
export const REQUEST_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'];
