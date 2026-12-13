export const COUNTRY_GROUPS = {
  india: {
    name: "India",
    regions: [
      {
        name: "North India",
        groups: [
          { type: "union-territory", name: "Jammu and Kashmir", destinations: [
            ["srinagar", "Srinagar", "Lakes & Culture", null],
            ["gulmarg", "Gulmarg", "Mountains & Adventure", null],
            ["pahalgam", "Pahalgam", "Nature & Family", null],
            ["sonamarg", "Sonamarg", "Mountains & Adventure", null],
            ["vaishno-devi-katra", "Vaishno Devi / Katra", "Pilgrimage", null],
          ]},
          { type: "state", name: "Himachal Pradesh", destinations: [
            ["shimla", "Shimla", "Hill Station", null],
            ["manali", "Manali", "Mountains & Adventure", null],
            ["dharamshala", "Dharamshala", "Culture & Mountains", null],
            ["dalhousie", "Dalhousie", "Hill Station", null],
            ["spiti-valley", "Spiti Valley", "Adventure & Heritage", null],
            ["kasol", "Kasol", "Nature & Adventure", null],
          ]},
          { type: "state", name: "Punjab", destinations: [
            ["amritsar", "Amritsar", "Religious & Heritage", null],
            ["chandigarh-punjab", "Chandigarh", "Culture & City", null],
            ["pathankot", "Pathankot", "Nature & Gateway", null],
            ["anandpur-sahib", "Anandpur Sahib", "Pilgrimage", null],
            ["jalandhar", "Jalandhar", "Culture & Family", null],
          ]},
          { type: "state", name: "Haryana", destinations: [
            ["kurukshetra", "Kurukshetra", "Pilgrimage & Heritage", null],
            ["gurugram", "Gurugram", "City & Family", null],
            ["panchkula", "Panchkula", "Nature & City", null],
            ["morni-hills", "Morni Hills", "Nature & Adventure", null],
            ["surajkund", "Surajkund", "Culture & Heritage", null],
          ]},
          { type: "state", name: "Uttarakhand", destinations: [
            ["rishikesh", "Rishikesh", "Pilgrimage & Adventure", null],
            ["haridwar", "Haridwar", "Pilgrimage", null],
            ["nainital", "Nainital", "Hill Station", null],
            ["mussoorie", "Mussoorie", "Hill Station", null],
            ["kedarnath", "Kedarnath", "Pilgrimage & Mountains", null],
            ["badrinath", "Badrinath", "Pilgrimage & Mountains", null],
            ["auli", "Auli", "Adventure & Mountains", null],
            ["jim-corbett", "Jim Corbett", "Wildlife", null],
          ]},
          { type: "state", name: "Uttar Pradesh", destinations: [
            ["lucknow", "Lucknow", "Culture & Heritage", null],
            ["ayodhya", "Ayodhya", "Pilgrimage & Heritage", null],
            ["varanasi", "Varanasi", "Pilgrimage & Culture", null],
            ["prayagraj", "Prayagraj", "Pilgrimage & Culture", null],
            ["agra", "Agra", "Heritage", null],
            ["mathura", "Mathura", "Pilgrimage", null],
            ["vrindavan", "Vrindavan", "Pilgrimage", null],
            ["chitrakoot", "Chitrakoot", "Pilgrimage", null],
            ["dudhwa", "Dudhwa National Park", "Wildlife", null],
            ["kushinagar", "Kushinagar", "Buddhist Heritage", null],
          ]},
          { type: "union-territory", name: "Delhi", destinations: [
            ["delhi", "Delhi", "Heritage & Culture", null],
            ["old-delhi", "Old Delhi", "Heritage & Food", null],
            ["new-delhi", "New Delhi", "Culture & City", null],
            ["humayun-tomb", "Humayun's Tomb", "Heritage", null],
            ["qutub-minar", "Qutub Minar", "Heritage", null],
          ]},
          { type: "union-territory", name: "Ladakh", destinations: [
            ["leh", "Leh", "Mountains & Adventure", null],
            ["nubra-valley", "Nubra Valley", "Nature & Adventure", null],
            ["pangong-lake", "Pangong Lake", "Nature & Mountains", null],
            ["kargil", "Kargil", "Heritage & Mountains", null],
            ["tso-moriri", "Tso Moriri", "Nature & Wildlife", null],
          ]},
          { type: "union-territory", name: "Chandigarh", destinations: [
            ["chandigarh", "Chandigarh", "Architecture & City", null],
            ["rock-garden", "Rock Garden", "Culture", null],
            ["sukhna-lake", "Sukhna Lake", "Nature", null],
            ["capitol-complex", "Capitol Complex", "Architecture & Heritage", null],
            ["rose-garden", "Rose Garden", "Family & Nature", null],
          ]},
        ],
      },
      {
        name: "South India",
        groups: [
          { type: "state", name: "Andhra Pradesh", destinations: [
            ["tirupati", "Tirupati", "Pilgrimage", null], ["amaravati", "Amaravati", "Culture & Heritage", null], ["visakhapatnam", "Visakhapatnam", "Beaches & City", null], ["araku-valley", "Araku Valley", "Nature", null], ["hampi-andhra", "Lepakshi", "Heritage", null],
          ]},
          { type: "state", name: "Telangana", destinations: [
            ["hyderabad", "Hyderabad", "Culture & Heritage", null], ["ramoji-film-city", "Ramoji Film City", "Family", null], ["warangal", "Warangal", "Heritage", null], ["yadagirigutta", "Yadagirigutta", "Pilgrimage", null], ["nagarjuna-sagar", "Nagarjuna Sagar", "Nature & Heritage", null],
          ]},
          { type: "state", name: "Karnataka", destinations: [
            ["mysuru", "Mysuru", "Heritage & Culture", null], ["bengaluru", "Bengaluru", "City & Culture", null], ["hampi", "Hampi", "Heritage", null], ["coorg", "Coorg", "Nature & Hill", null], ["udipi", "Udupi", "Pilgrimage & Beach", null], ["gokarna", "Gokarna", "Beach & Pilgrimage", null],
          ]},
          { type: "state", name: "Kerala", destinations: [
            ["munnar", "Munnar", "Hill & Nature", null], ["alleppey", "Alleppey", "Backwaters", null], ["kochi", "Kochi", "Heritage & City", null], ["wayanad", "Wayanad", "Wildlife & Nature", null], ["thekkady", "Thekkady", "Wildlife", null], ["kovalam", "Kovalam", "Beach", null], ["varkala", "Varkala", "Beach & Culture", null],
          ]},
          { type: "state", name: "Tamil Nadu", destinations: [
            ["chennai", "Chennai", "City & Culture", null], ["madurai", "Madurai", "Pilgrimage & Heritage", null], ["rameswaram", "Rameswaram", "Pilgrimage", null], ["ooty", "Ooty", "Hill Station", null], ["kanyakumari", "Kanyakumari", "Nature & Pilgrimage", null], ["mahabalipuram", "Mahabalipuram", "Heritage & Beach", null],
          ]},
          { type: "union-territory", name: "Puducherry", destinations: [
            ["pondicherry", "Pondicherry", "Beach & Culture", null], ["aurovile", "Auroville", "Culture", null], ["paradise-beach", "Paradise Beach", "Beach", null], ["promenade", "Promenade Beach", "Family", null], ["serenity-beach", "Serenity Beach", "Beach", null],
          ]},
          { type: "union-territory", name: "Lakshadweep", destinations: [
            ["agatti", "Agatti", "Beach & Islands", null], ["kavaratti", "Kavaratti", "Islands", null], ["bangaram", "Bangaram", "Beach & Adventure", null], ["minicoy", "Minicoy", "Culture & Beach", null], ["kalpeni", "Kalpeni", "Nature & Beach", null],
          ]},
        ],
      },
      {
        name: "East India",
        groups: [
          { type: "state", name: "Bihar", destinations: [
            ["bodh-gaya", "Bodh Gaya", "Buddhist Pilgrimage", null], ["rajgir", "Rajgir", "Pilgrimage & Heritage", null], ["nalanda", "Nalanda", "Heritage", null], ["patna", "Patna", "Culture & History", null], ["vaishali", "Vaishali", "Buddhist Heritage", null],
          ]},
          { type: "state", name: "Jharkhand", destinations: [
            ["ranchi", "Ranchi", "Nature & City", null], ["hundru-falls", "Hundru Falls", "Nature & Adventure", null], ["deoghar", "Deoghar", "Pilgrimage", null], ["netarhat", "Netarhat", "Hill Station", null], ["betla", "Betla National Park", "Wildlife", null],
          ]},
          { type: "state", name: "Odisha", destinations: [
            ["puri", "Puri", "Pilgrimage & Beach", null], ["konark", "Konark", "Heritage", null], ["bhubaneswar", "Bhubaneswar", "Heritage & Temples", null], ["chilika", "Chilika Lake", "Nature & Wildlife", null], ["simlipal", "Simlipal", "Wildlife", null],
          ]},
          { type: "state", name: "West Bengal", destinations: [
            ["kolkata", "Kolkata", "Culture & Heritage", null], ["darjeeling", "Darjeeling", "Hill Station", null], ["sundarbans", "Sundarbans", "Wildlife", null], ["siliguri", "Siliguri", "Gateway & Nature", null], ["digha", "Digha", "Beach", null], ["kalimpong", "Kalimpong", "Hill Station", null],
          ]},
          { type: "union-territory", name: "Andaman and Nicobar Islands", destinations: [
            ["port-blair", "Port Blair", "Beach & History", null], ["havelock", "Havelock / Swaraj Dweep", "Beach & Adventure", null], ["neil-island", "Neil / Shaheed Dweep", "Beach", null], ["baratang", "Baratang", "Nature", null], ["ross-island", "Ross Island", "Heritage", null],
          ]},
        ],
      },
      {
        name: "West India",
        groups: [
          { type: "state", name: "Rajasthan", destinations: [
            ["jaipur", "Jaipur", "Heritage", null], ["udaipur", "Udaipur", "Palaces & Lakes", null], ["jaisalmer", "Jaisalmer", "Desert & Heritage", null], ["jodhpur", "Jodhpur", "Heritage", null], ["pushkar", "Pushkar", "Pilgrimage", null], ["mount-abu", "Mount Abu", "Hill Station", null], ["bikaner", "Bikaner", "Culture & Heritage", null], ["ranthambore", "Ranthambore", "Wildlife", null],
          ]},
          { type: "state", name: "Gujarat", destinations: [
            ["ahmedabad", "Ahmedabad", "Culture & Heritage", null], ["statue-unity", "Statue of Unity", "Modern Landmark", null], ["dwarka", "Dwarka", "Pilgrimage", null], ["somnath", "Somnath", "Pilgrimage", null], ["gir", "Gir National Park", "Wildlife", null], ["kutch", "Kutch", "Nature & Culture", null],
          ]},
          { type: "state", name: "Maharashtra", destinations: [
            ["mumbai", "Mumbai", "City & Culture", null], ["matheran", "Matheran", "Hill Station", null], ["lonavala", "Lonavala", "Hill Station", null], ["ajanta-ellora", "Ajanta & Ellora", "Heritage", null], ["mahabaleshwar", "Mahabaleshwar", "Hill Station", null], ["shirdi", "Shirdi", "Pilgrimage", null],
          ]},
          { type: "state", name: "Goa", destinations: [
            ["goa-north", "North Goa", "Beach", null], ["goa-south", "South Goa", "Beach", null], ["panaji", "Panaji", "City & Culture", null], ["old-goa", "Old Goa", "Heritage", null], ["palolem", "Palolem", "Beach", null],
          ]},
          { type: "union-territory", name: "Dadra and Nagar Haveli and Daman and Diu", destinations: [
            ["daman", "Daman", "Beach & Heritage", null], ["diu", "Diu", "Beach & Heritage", null], ["silvassa", "Silvassa", "Nature & Culture", null], ["nagoa", "Nagoa Beach", "Beach", null], ["deva-ka-smruti", "Deva Ka Smruti", "Culture", null],
          ]},
        ],
      },
      {
        name: "Central India",
        groups: [
          { type: "state", name: "Madhya Pradesh", destinations: [
            ["khajuraho", "Khajuraho", "Heritage", null], ["ujjain", "Ujjain", "Pilgrimage", null], ["sanchi", "Sanchi", "Buddhist Heritage", null], ["bhopal", "Bhopal", "Culture & Lakes", null], ["orchha", "Orchha", "Heritage", null], ["kanha", "Kanha National Park", "Wildlife", null], ["pachmarhi", "Pachmarhi", "Hill Station", null], ["gwalior", "Gwalior", "Heritage", null],
          ]},
          { type: "state", name: "Chhattisgarh", destinations: [
            ["raipur", "Raipur", "City & Culture", null], ["chitrakoot-falls", "Chitrakote Falls", "Waterfall", null], ["bastar", "Bastar", "Culture & Nature", null], ["barnawapara", "Barnawapara Wildlife Sanctuary", "Wildlife", null], ["mainpat", "Mainpat", "Nature & Hill", null],
          ]},
        ],
      },
      {
        name: "North-East India",
        groups: [
          { type: "state", name: "Assam", destinations: [
            ["guwahati", "Guwahati", "Pilgrimage & City", null], ["kaziranga", "Kaziranga", "Wildlife", null], ["majuli", "Majuli", "Culture & River Island", null], ["dibrugarh", "Dibrugarh", "Nature & Tea", null], ["sivasagar", "Sivasagar", "Heritage", null],
          ]},
          { type: "state", name: "Arunachal Pradesh", destinations: [
            ["tawang", "Tawang", "Pilgrimage & Mountains", null], ["ziro", "Ziro", "Nature & Culture", null], ["bomdila", "Bomdila", "Mountain Town", null], ["roing", "Roing", "Nature", null], ["itznagar", "Itanagar", "Culture & City", null],
          ]},
          { type: "state", name: "Manipur", destinations: [
            ["loktak", "Loktak Lake", "Nature", null], ["imphal", "Imphal", "Culture & Heritage", null], ["shirui", "Shirui Hills", "Nature", null], ["kangla", "Kangla Fort", "Heritage", null], ["keibul-lamjao", "Keibul Lamjao", "Wildlife", null],
          ]},
          { type: "state", name: "Meghalaya", destinations: [
            ["shillong", "Shillong", "Hill & Culture", null], ["cherrapunji", "Cherrapunji", "Nature & Waterfalls", null], ["mawsynram", "Mawsynram", "Nature", null], ["dawki", "Dawki", "Nature & Adventure", null], ["mawlai", "Mawlynnong", "Culture & Nature", null],
          ]},
          { type: "state", name: "Mizoram", destinations: [
            ["aizawl", "Aizawl", "City & Culture", null], ["reiek", "Reiek", "Nature & Heritage", null], ["tamdil", "Tam Dil", "Nature", null], ["phawngpui", "Phawngpui", "Mountains", null], ["lunglei", "Lunglei", "Nature", null],
          ]},
          { type: "state", name: "Nagaland", destinations: [
            ["kohima", "Kohima", "Culture & Heritage", null], ["mokokchung", "Mokokchung", "Culture", null], ["dimapur", "Dimapur", "Culture & Heritage", null], ["dzukou", "Dzukou Valley", "Nature & Trekking", null], ["mon", "Mon", "Culture", null],
          ]},
          { type: "state", name: "Sikkim", destinations: [
            ["gangtok", "Gangtok", "Hill & Culture", null], ["tsomgo", "Tsomgo Lake", "Nature & Mountains", null], ["lachung", "Lachung", "Nature", null], ["pelling", "Pelling", "Mountain Views", null], ["namchi", "Namchi", "Pilgrimage & Culture", null],
          ]},
          { type: "state", name: "Tripura", destinations: [
            ["agartala", "Agartala", "Culture & City", null], ["neermahal", "Neermahal", "Heritage", null], ["unjkot", "Unakoti", "Heritage", null], ["tripurasundari", "Tripura Sundari Temple", "Pilgrimage", null], ["chabimura", "Chabimura", "Nature & Heritage", null],
          ]},
        ],
      },
    ],
  },
  nepal: {
    name: "Nepal",
    regions: [
      { name: "Koshi Province", groups: [{ type: "province", name: "Koshi Province", destinations: [["kathmandu-koshi", "Ilam", "Nature & Tea", null], ["biratnagar", "Biratnagar", "City & Culture", null], ["dharan", "Dharan", "City & Gateway", null], ["tinjure-milke", "Tinjure-Milke Ridge", "Nature", null], ["mount-everest", "Everest Region", "Trekking & Mountains", null]] }]},
      { name: "Madhesh Province", groups: [{ type: "province", name: "Madhesh Province", destinations: [["janakpur", "Janakpur", "Pilgrimage & Culture", null], ["birgunj", "Birgunj", "City & Gateway", null], ["gaushala", "Gaushala", "Pilgrimage", null], ["saptari", "Saptari", "Culture", null], ["gadhimai", "Gadhimai", "Pilgrimage", null]] }]},
      { name: "Bagmati Province", groups: [{ type: "province", name: "Bagmati Province", destinations: [["kathmandu", "Kathmandu", "Culture & Heritage", null], ["bhaktapur", "Bhaktapur", "Heritage", null], ["patan", "Patan", "Culture & Heritage", null], ["nagarkot", "Nagarkot", "Nature & Views", null], ["gosaikunda", "Gosaikunda", "Pilgrimage & Lake", null]] }]},
      { name: "Gandaki Province", groups: [{ type: "province", name: "Gandaki Province", destinations: [["pokhara", "Pokhara", "Lakes & Mountains", null], ["annapurna", "Annapurna Region", "Trekking", null], ["bandipur", "Bandipur", "Culture & Heritage", null], ["muktinath", "Muktinath", "Pilgrimage", null], ["mustang", "Mustang", "Mountains & Culture", null]] }]},
      { name: "Lumbini Province", groups: [{ type: "province", name: "Lumbini Province", destinations: [["lumbini", "Lumbini", "Buddhist Pilgrimage", null], ["tilaurakot", "Tilaurakot", "Heritage", null], ["tansen", "Tansen", "Culture & History", null], ["kapilvastu", "Kapilvastu", "Buddhist Heritage", null], ["bardia", "Bardia National Park", "Wildlife", null]] }]},
      { name: "Karnali Province", groups: [{ type: "province", name: "Karnali Province", destinations: [["rara-lake", "Rara Lake", "Nature & Lakes", null], ["jumla", "Jumla", "Nature & Culture", null], ["sinja", "Sinja Valley", "Heritage", null], ["dolpo", "Dolpa", "Trekking & Culture", null], ["shey-phoksundo", "Shey Phoksundo", "Mountains & Lake", null]] }]},
      { name: "Sudurpashchim Province", groups: [{ type: "province", name: "Sudurpashchim Province", destinations: [["khaptad", "Khaptad National Park", "Nature", null], ["bajhang", "Bajhang", "Culture & Mountains", null], ["doti", "Doti", "Heritage", null], ["mahakali", "Mahakali / Darchula", "Nature", null], ["badimalika", "Badimalika", "Pilgrimage & Mountains", null]] }]},
    ],
  },
};

const EXACT_IMAGE_MAP = {
  srinagar: "/images/wiki/destinations/srinagar.jpg",
  gulmarg: "/images/wiki/destinations/gulmarg.jpg",
  pahalgam: "/images/wiki/destinations/pahalgam.jpg",
  sonamarg: "/images/wiki/destinations/sonamarg.jpg",
  "vaishno-devi-katra": "/images/wiki/destinations/vaishno-devi-katra.jpg",
  dalhousie: "/images/wiki/destinations/dalhousie.jpg",
  "spiti-valley": "/images/wiki/destinations/spiti-valley.jpg",
  "chandigarh-punjab": "/images/wiki/destinations/chandigarh-punjab.jpg",
  pathankot: "/images/wiki/destinations/pathankot.jpg",
  "anandpur-sahib": "/images/wiki/destinations/anandpur-sahib.jpg",
  jalandhar: "/images/wiki/destinations/jalandhar.jpg",
  kurukshetra: "/images/wiki/destinations/kurukshetra.jpg",
  gurugram: "/images/wiki/destinations/gurugram.jpg",
  panchkula: "/images/wiki/destinations/panchkula.jpg",
  "morni-hills": "/images/wiki/destinations/morni-hills.jpg",
  surajkund: "/images/wiki/destinations/surajkund.jpg",
  badrinath: "/images/wiki/destinations/badrinath.jpg",
  auli: "/images/wiki/destinations/auli.jpg",
  mathura: "/images/wiki/destinations/mathura.jpg",
  chitrakoot: "/images/wiki/destinations/chitrakoot.jpg",
  dudhwa: "/images/wiki/destinations/dudhwa.jpg",
  kushinagar: "/images/wiki/destinations/kushinagar.jpg",
  "old-delhi": "/images/wiki/destinations/old-delhi.jpg",
  "new-delhi": "/images/wiki/destinations/new-delhi.jpg",
  "humayun-tomb": "/images/wiki/destinations/humayun-tomb.jpg",
  "qutub-minar": "/images/wiki/destinations/qutub-minar.jpg",
  "nubra-valley": "/images/wiki/destinations/nubra-valley.jpg",
  "pangong-lake": "/images/wiki/destinations/pangong-lake.jpg",
  kargil: "/images/wiki/destinations/kargil.jpg",
  "tso-moriri": "/images/wiki/destinations/tso-moriri.jpg",
  chandigarh: "/images/wiki/destinations/chandigarh.jpg",
  "rock-garden": "/images/wiki/destinations/rock-garden.jpg",
  "sukhna-lake": "/images/wiki/destinations/sukhna-lake.jpg",
  "capitol-complex": "/images/wiki/destinations/capitol-complex.jpg",
  "rose-garden": "/images/wiki/destinations/rose-garden.jpg",
  shimla: "/images/wiki/destinations/shimla.jpg",
  dharamshala: "/images/wiki/destinations/dharamshala.jpg",
  kasol: "/images/wiki/destinations/kasol.jpg",
  amritsar: "/images/wiki/destinations/amritsar.jpg",
  rishikesh: "/images/wiki/destinations/rishikesh.jpg",
  haridwar: "/images/wiki/destinations/haridwar.jpg",
  nainital: "/images/wiki/destinations/nainital.jpg",
  mussoorie: "/images/wiki/destinations/mussoorie.jpg",
  kedarnath: "/images/KedarnathTerra.jpg",
  "jim-corbett": "/images/wiki/destinations/jimcorbett.jpg",
  ayodhya: "/images/wiki/destinations/ayodhya.jpg",
  prayagraj: "/images/wiki/destinations/prayagraj.jpg",
  vrindavan: "/images/wiki/destinations/vrindavan.jpg",
  delhi: "/images/wiki/destinations/delhi.jpg",
  kathmandu: "/images/wiki/destinations/kathmandu.jpg",
  bhaktapur: "/images/wiki/destinations/bhaktapur.jpg",
  patan: "/images/wiki/destinations/patan.jpg",
  nagarkot: "/images/wiki/destinations/nagarkot.jpg",
  leh: "/images/wiki/destinations/leh.jpg",
  visakhapatnam: "/images/wiki/destinations/visakhapatnam.jpg",
  "araku-valley": "/images/wiki/destinations/araku-valley.jpg",
  "nagarjuna-sagar": "/images/wiki/destinations/nagarjuna-sagar.jpg",
  alleppey: "/images/wiki/destinations/alleppey.jpg",
  kovalam: "/images/wiki/destinations/kovalam.jpg",
  varkala: "/images/wiki/destinations/varkala.jpg",
  mahabalipuram: "/images/wiki/destinations/mahabalipuram.jpg",
  pondicherry: "/images/wiki/destinations/pondicherry.jpg",
  "paradise-beach": "/images/wiki/destinations/paradise-beach.jpg",
  "serenity-beach": "/images/wiki/destinations/serenity-beach.jpg",
  agatti: "/images/wiki/destinations/agatti.jpg",
  kavaratti: "/images/wiki/destinations/kavaratti.jpg",
  bangaram: "/images/wiki/destinations/bangaram.jpg",
  minicoy: "/images/wiki/destinations/minicoy.jpg",
  kalpeni: "/images/wiki/destinations/kalpeni.jpg",
  ranchi: "/images/wiki/destinations/ranchi.jpg",
  siliguri: "/images/wiki/destinations/siliguri.jpg",
  digha: "/images/wiki/destinations/digha.jpg",
  "port-blair": "/images/wiki/destinations/port-blair.jpg",
  "neil-island": "/images/wiki/destinations/neil-island.jpg",
  baratang: "/images/wiki/destinations/baratang.jpg",
  udaipur: "/images/wiki/destinations/udaipur.jpg",
  lucknow: "/images/wiki/destinations/lucknow.jpg",
};

function buildIndiaDestinations() {
  const destinations = [];
  for (const region of COUNTRY_GROUPS.india.regions) {
    for (const group of region.groups) {
      for (const [slug, name, category, image] of group.destinations) {
        destinations.push({
          slug,
          name,
          country: "india",
          countryName: "India",
          region: region.name,
          stateOrProvince: group.name,
          groupType: group.type,
          category,
          image: EXACT_IMAGE_MAP[slug] || image,
          overview: slug === "agra"
            ? "Agra in Uttar Pradesh is known for Mughal-era monuments, riverfront heritage and established craft traditions. A practical visit usually combines the Taj Mahal, Agra Fort and nearby heritage sights while allowing time for traffic and monument entry planning."
            : `${name} is a destination in ${group.name}, India. It is suitable for travelers looking for ${category.toLowerCase()} experiences. Confirm current opening hours, permits, seasonal access and travel arrangements before departure.`,
          attractions: ["Main landmark or local highlight", "Nearby cultural or natural attraction", "Local market or community experience"],
          activities: ["Sightseeing", "Local food walk", "Photography", "Guided cultural or nature experience"],
          travelTips: ["Confirm opening hours before travel.", "Carry suitable clothing for the season.", "Ask Himanshu Tiwari for a custom route and local booking support."],
          durationEstimate: "1–3 days",
        });
      }
    }
  }
  return destinations;
}

function buildNepalDestinations() {
  const destinations = [];
  for (const province of COUNTRY_GROUPS.nepal.regions) {
    for (const group of province.groups) {
      for (const [slug, name, category, image] of group.destinations) {
        const isNagarkot = slug === "nagarkot";
        destinations.push({
          slug,
          name,
          country: "nepal",
          countryName: "Nepal",
          region: province.name,
          stateOrProvince: group.name,
          groupType: group.type,
          category,
          image: EXACT_IMAGE_MAP[slug] || image,
          overview: slug === "kathmandu"
            ? "Kathmandu is Nepal's principal cultural and travel gateway, with historic temple squares, neighborhood courtyards and strong links to Himalayan routes. Visits should allow time for UNESCO-related heritage areas, local traffic and permit or route checks for onward travel."
            : isNagarkot
              ? "Nagarkot is a hill station on the eastern rim of the Kathmandu Valley in Bhaktapur District, known for Himalayan sunrise viewpoints, ridge walks and a cool retreat above Kathmandu."
              : `${name} is a destination in ${group.name}, Nepal. It is useful for travelers interested in ${String(category || "travel").toLowerCase()} experiences. Verify permits, routes, altitude conditions and seasonal access before travel.`,
          attractions: isNagarkot
            ? ["Nagarkot View Tower", "Nagarkot Panoramic Hiking Trail", "Changu Narayan Temple"]
            : ["Main landmark or local highlight", "Nearby trekking or cultural attraction", "Local market or community experience"],
          activities: isNagarkot
            ? ["Sunrise Himalayan viewing", "Nagarkot nature walk", "Kathmandu Valley excursion"]
            : ["Sightseeing", "Local food walk", "Guided cultural or nature experience", "Photography"],
          travelTips: isNagarkot
            ? ["Check cloud and sunrise conditions the evening before.", "Carry warm layers and suitable walking footwear.", "Arrange the Kathmandu road return and any nearby valley transfer in advance."]
            : ["Confirm permits and seasonal road conditions.", "Plan altitude or trekking routes carefully.", "Ask for a custom India-Nepal route and transport plan."],
          durationEstimate: isNagarkot ? "1–2 days" : "2–5 days",
        });
      }
    }
  }
  return destinations;
}

export const INDIA_DESTINATIONS = buildIndiaDestinations();
export const NEPAL_DESTINATIONS = buildNepalDestinations();
export const ALL_DESTINATIONS = [...INDIA_DESTINATIONS, ...NEPAL_DESTINATIONS];

export const FEATURED_DESTINATION_IDS = [
  "india:lucknow",
  "india:ayodhya",
  "india:varanasi",
  "india:agra",
  "india:jaipur",
  "india:nainital",
  "nepal:kathmandu",
  "nepal:pokhara",
];

export const FEATURED_DESTINATIONS = FEATURED_DESTINATION_IDS
  .map((id) => {
    const [country, slug] = id.split(":");
    return findDestination(country, slug);
  })
  .filter(Boolean);

export function findDestination(country, slug) {
  return ALL_DESTINATIONS.find((item) => item.country === country && item.slug === slug) || null;
}
