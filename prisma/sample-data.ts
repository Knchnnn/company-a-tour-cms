// Demo content. Loaded only by `npm run db:sample` / `npm run setup:demo`, and used by the tests.
// Packages 1-2 are the brief's sample data; the rest are labelled demo extras. All names, emails and phone numbers are fictional.
export const IMG = {
  backwaters: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=2000&q=80",
  hills: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=2000&q=80",
  temple: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=2000&q=80",
  coast: "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2000&q=80",
};

export const day = (title: string, description: string, meals = "") => ({ title, description, meals });

export const PACKAGES = [
  // ---- From the brief's sample data
  {
    code: "PKG-KL-07", title: "Munnar, Thekkady and Alleppey houseboat", region: "Kerala", durationDays: 6, hotelCategory: "4 star", status: "PUBLISHED",
    summary: "Tea hills in Munnar, spice forests and a boat ride in Thekkady, then a night drifting through the Alleppey backwaters on a private houseboat.",
    coverImage: IMG.backwaters, gallery: [IMG.hills, IMG.coast], themes: ["houseboat", "hills", "family", "backwaters", "wildlife", "honeymoon"],
    mapLat: 9.8, mapLng: 76.95, mapLabel: "Munnar · Thekkady · Alleppey",
    itinerary: [
      day("Arrive Kochi, drive to Munnar", "Meet your driver at Kochi airport and head up into the Western Ghats. Stop at the Cheeyappara waterfalls on the way and settle into your hotel above the tea gardens.", "Dinner"),
      day("Munnar tea country", "Walk through a working tea estate, visit the tea museum, then spend the afternoon at Eravikulam and Mattupetty Dam. Evenings are cool, so carry a light jacket.", "Breakfast, Dinner"),
      day("Munnar to Thekkady", "A scenic drive through cardamom and pepper hills. In the afternoon, visit a spice plantation and watch a traditional Kalaripayattu show.", "Breakfast, Dinner"),
      day("Periyar and on to Alleppey", "Take the early boat ride on Periyar Lake, where elephants often come to drink. After lunch, drive down to Alleppey and board your private houseboat by 1 pm.", "Breakfast, Lunch, Dinner"),
      day("Backwaters and Kochi", "Wake up on the water. After breakfast, disembark, then drive to Fort Kochi for the Chinese fishing nets, Jew Town and an evening on the waterfront.", "Breakfast"),
      day("Departure", "Breakfast at the hotel and a relaxed transfer to Kochi airport for your onward journey.", "Breakfast"),
    ],
    inclusions: ["Airport pickup and drop", "5 nights in 4 star hotels and a 1 night private houseboat", "Daily breakfast; dinner on most days", "Private AC vehicle with driver for all transfers", "Periyar boat ride and spice plantation visit", "All taxes and driver allowances"],
    exclusions: ["Flights and trains", "Lunches, except on the houseboat", "Entry fees and camera charges", "Personal expenses and tips"],
    hotels: [{ name: "Tea Valley Resort", city: "Munnar", nights: 2, category: "4 star" }, { name: "Spice Route Hotel", city: "Thekkady", nights: 1, category: "4 star" }, { name: "Private deluxe houseboat", city: "Alleppey", nights: 1, category: "Houseboat" }, { name: "Fort Heritage Hotel", city: "Kochi", nights: 1, category: "4 star" }],
    seoTitle: "Munnar, Thekkady & Alleppey houseboat – 6 days Kerala package", seoDescription: "Six days across Kerala's hills, spice forests and backwaters with a private houseboat night. Per-person prices by season.",
    prices: [{ season: "Peak", monthFrom: 10, monthTo: 3, pricePerPerson: 32500, gstPercent: 5 }, { season: "Monsoon", monthFrom: 6, monthTo: 9, pricePerPerson: 24900, gstPercent: 5 }],
  },
  {
    code: "PKG-SI-12", title: "Madurai, Rameswaram and Kanyakumari", region: "Tamil Nadu", durationDays: 5, hotelCategory: "3 star", status: "DRAFT",
    summary: "Temple towns and the southern tip of India: the Meenakshi temple, the Pamban bridge and a sunrise where three seas meet.",
    coverImage: IMG.temple, gallery: [], themes: ["heritage", "pilgrimage"], mapLat: 9.5, mapLng: 78.1, mapLabel: "Madurai · Rameswaram · Kanyakumari",
    itinerary: [
      day("Arrive Madurai", "Check in and visit the Meenakshi Amman temple for the evening ceremony.", "Dinner"),
      day("Madurai to Rameswaram", "Drive across the Pamban bridge and visit the Ramanathaswamy temple.", "Breakfast, Dinner"),
      day("Dhanushkodi and on to Kanyakumari", "A morning at the ghost town of Dhanushkodi, then a long drive south.", "Breakfast, Dinner"),
      day("Kanyakumari sunrise", "Watch the sunrise at the tip, visit the Vivekananda Rock Memorial and Thiruvalluvar statue.", "Breakfast"),
      day("Departure", "Transfer to Trivandrum airport or station.", "Breakfast"),
    ],
    inclusions: ["4 nights in 3 star hotels", "Daily breakfast", "Private AC vehicle", "All taxes"], exclusions: ["Flights and trains", "Temple and ferry tickets", "Lunch and dinner unless stated"],
    hotels: [{ name: "Heritage Residency", city: "Madurai", nights: 1, category: "3 star" }, { name: "Seashore Inn", city: "Rameswaram", nights: 1, category: "3 star" }, { name: "Cape View Hotel", city: "Kanyakumari", nights: 2, category: "3 star" }],
    seoTitle: "", seoDescription: "", prices: [{ season: "All year", monthFrom: 1, monthTo: 12, pricePerPerson: 18750, gstPercent: 5 }],
  },
  // ---- Demo extras so suggestions have choices (not in the brief's sample data)
  {
    code: "PKG-KL-09", title: "Kumarakom and Alleppey backwater escape", region: "Kerala", durationDays: 4, hotelCategory: "4 star", status: "PUBLISHED",
    summary: "A slow four days on the backwaters: a lakeside resort in Kumarakom, a bird sanctuary morning and a night on a private houseboat.",
    coverImage: IMG.coast, gallery: [IMG.backwaters], themes: ["houseboat", "backwaters", "honeymoon", "family"], mapLat: 9.55, mapLng: 76.4, mapLabel: "Kumarakom · Alleppey",
    itinerary: [
      day("Arrive Kochi, drive to Kumarakom", "Transfer to your lakeside resort and enjoy a sunset on the water.", "Dinner"),
      day("Kumarakom bird sanctuary", "A guided morning at the sanctuary, then a village canoe ride.", "Breakfast, Dinner"),
      day("Houseboat night", "Board your private houseboat in Alleppey and cruise the narrow canals. Fresh Kerala meals are cooked on board.", "Breakfast, Lunch, Dinner"),
      day("Departure", "Disembark after breakfast and transfer to Kochi.", "Breakfast"),
    ],
    inclusions: ["3 nights in a 4 star resort and a 1 night houseboat", "Meals on the houseboat, breakfast elsewhere", "Private AC vehicle", "All taxes"], exclusions: ["Flights and trains", "Personal expenses"],
    hotels: [{ name: "Lakeside Resort", city: "Kumarakom", nights: 2, category: "4 star" }, { name: "Private deluxe houseboat", city: "Alleppey", nights: 1, category: "Houseboat" }],
    seoTitle: "", seoDescription: "", prices: [{ season: "Peak", monthFrom: 10, monthTo: 3, pricePerPerson: 26500, gstPercent: 5 }, { season: "Off season", monthFrom: 4, monthTo: 9, pricePerPerson: 19900, gstPercent: 5 }],
  },
  {
    code: "PKG-KL-03", title: "Kovalam and Varkala beach break", region: "Kerala", durationDays: 4, hotelCategory: "4 star", status: "PUBLISHED",
    summary: "Sun, surf and cliff-top cafes: two of Kerala's best beaches, with an Ayurvedic massage in between.",
    coverImage: IMG.coast, gallery: [], themes: ["beach", "ayurveda", "honeymoon"], mapLat: 8.55, mapLng: 76.85, mapLabel: "Kovalam · Varkala",
    itinerary: [day("Arrive Trivandrum, Kovalam", "Check in beside the beach and unwind.", "Dinner"), day("Kovalam day", "Beach time, a sunset at the lighthouse and an optional Ayurvedic massage.", "Breakfast"), day("Varkala cliff", "Drive to Varkala and spend the day on the cliff and the Papanasam beach.", "Breakfast"), day("Departure", "Transfer to Trivandrum airport.", "Breakfast")],
    inclusions: ["3 nights in 4 star beach hotels", "Daily breakfast", "Private AC vehicle", "All taxes"], exclusions: ["Flights", "Lunch and dinner", "Water sports"],
    hotels: [{ name: "Blue Wave Resort", city: "Kovalam", nights: 2, category: "4 star" }, { name: "Cliff Edge Stay", city: "Varkala", nights: 1, category: "4 star" }],
    seoTitle: "", seoDescription: "", prices: [{ season: "All year", monthFrom: 1, monthTo: 12, pricePerPerson: 15800, gstPercent: 5 }],
  },
  {
    code: "PKG-KL-11", title: "Wayanad and Kozhikode hill escape", region: "Kerala", durationDays: 5, hotelCategory: "3 star", status: "PUBLISHED",
    summary: "Misty hills, waterfalls and forest walks in Wayanad, with an evening of Malabar food in Kozhikode. Easy on families with children.",
    coverImage: IMG.hills, gallery: [], themes: ["hills", "family", "wildlife"], mapLat: 11.65, mapLng: 76.1, mapLabel: "Wayanad · Kozhikode",
    itinerary: [day("Arrive Kozhikode, drive to Wayanad", "Climb the nine hairpin bends of Thamarassery ghat.", "Dinner"), day("Edakkal caves and Banasura Sagar", "A short trek to the caves and a boat ride on the dam.", "Breakfast, Dinner"), day("Forest and waterfalls", "Soochipara falls and a guided nature walk.", "Breakfast, Dinner"), day("Kozhikode", "Drive down and sample Malabar biryani on the beach front.", "Breakfast"), day("Departure", "Transfer to Kozhikode airport.", "Breakfast")],
    inclusions: ["4 nights in 3 star hotels", "Breakfast and dinner daily", "Private AC vehicle", "All taxes"], exclusions: ["Flights", "Entry fees", "Lunches"],
    hotels: [{ name: "Mist Valley Resort", city: "Wayanad", nights: 3, category: "3 star" }, { name: "Beach Road Hotel", city: "Kozhikode", nights: 1, category: "3 star" }],
    seoTitle: "", seoDescription: "", prices: [{ season: "All year", monthFrom: 1, monthTo: 12, pricePerPerson: 17900, gstPercent: 5 }],
  },
];

export const POSTS = [
  {
    slug: "best-time-to-visit-kerala", title: "The best time to visit Kerala, month by month", category: "Travel guides", status: "PUBLISHED",
    excerpt: "Kerala changes completely between the dry winter and the green monsoon. Here is what each month feels like and what it costs.",
    coverImage: IMG.backwaters, related: ["PKG-KL-07", "PKG-KL-09"],
    seoTitle: "Best time to visit Kerala: a month-by-month guide", seoDescription: "When to go to Kerala for beaches, hills and backwaters, and how season changes your prices.",
    content: "Most people ask for one best month. The honest answer is that Kerala has three good ones, and which you pick depends on what you want from the trip.\n\n## October to March: the classic season\n\nDry, bright and comfortable. This is when houseboats are busiest and hotels are at their most expensive, so book early. **December is the busiest month of all.**\n\n## April and May: hot, quiet and good value\n\nThe plains are warm, but the hills in Munnar and Wayanad stay pleasant. Prices drop and the crowds thin out.\n\n## June to September: the green monsoon\n\nHeavy rain turns the whole state a deep green. It is the season for Ayurvedic treatments, empty waterfalls turned full and the lowest prices of the year.\n\n> Rain in Kerala usually comes in bursts, not all day.\n\nIf you want a houseboat night with dry weather, choose the winter months. If you want to save and do not mind a shower, the monsoon is lovely. See the [Munnar, Thekkady and Alleppey houseboat](/packages/munnar-thekkady-and-alleppey-houseboat) for how seasonal prices look.",
  },
  {
    slug: "what-to-expect-on-an-alleppey-houseboat", title: "What to expect on an Alleppey houseboat night", category: "Travel guides", status: "PUBLISHED",
    excerpt: "Check-in time, meals, the bedrooms and the quiet. A first-timer's guide to sleeping on the backwaters.",
    coverImage: IMG.coast, related: ["PKG-KL-07", "PKG-KL-09"],
    seoTitle: "", seoDescription: "",
    content: "A houseboat night is the thing most travellers remember longest. A few things are worth knowing before you go.\n\n## Timings\n\nBoarding is usually around noon to 1 pm and you disembark by 9 am the next morning. The boat is moored by sunset for safety.\n\n## Food\n\n- Welcome drink on arrival\n- A freshly cooked Kerala lunch with karimeen when available\n- Evening tea with snacks, then dinner\n\n## Rooms\n\nBedrooms are air-conditioned at night, with attached bathrooms. Families with a child will usually share one room.\n\nThe pace is slow, so bring a book. You will not need it for long.",
  },
  {
    slug: "monsoon-in-munnar", title: "Munnar in the monsoon: worth it?", category: "Seasonal tips", status: "DRAFT",
    excerpt: "Draft: fog, leeches and the best tea of the year.", coverImage: IMG.hills, related: ["PKG-KL-07"], seoTitle: "", seoDescription: "",
    content: "Draft in progress.",
  },
];


// Fictional enquiries covering good, vague and unmatched cases so reviewers can see how the AI behaves when unsure.
export const ENQUIRIES = [
  { key: "brief", name: "Anita Rao", email: "anita.rao@example.com", phone: "+91 90000 00001", source: "WEBSITE" as const, wa: true,
    message: "Hi, 2 adults and 1 kid, Kerala 5-6 nights in December, budget around 1.2 lakh total, houseboat a must" },
  { key: "friends", name: "Vikram Shah", email: "vikram@example.com", phone: "", source: "EMAIL" as const, wa: false,
    message: "We are 4 friends looking at Wayanad next month, budget Rs 80,000 in total. Any package with trekking?" },
  { key: "honeymoon", name: "Meera Iyer", email: "meera@example.com", phone: "+91 90000 00003", source: "WHATSAPP" as const, wa: true,
    message: "Hello! Honeymoon trip for 2, beach and some ayurveda, 4 days in February, around 70000 total" },
  { key: "vague", name: "Rahul Verma", email: "rahul@example.com", phone: "", source: "WEBSITE" as const, wa: false,
    message: "Hi, I want to plan a holiday. What do you have?" },
  { key: "group", name: "Jonas Becker", email: "jonas@example.com", phone: "", source: "EMAIL" as const, wa: false,
    message: "Group of 8 from Germany, 10 days in South India in October, budget 3 lakh per person. Safari is a must." },
];
