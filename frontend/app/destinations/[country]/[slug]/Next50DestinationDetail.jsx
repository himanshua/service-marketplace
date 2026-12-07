import DestinationTemplate from "../../DestinationTemplate";

const ATTRACTIONS = {
  srinagar:["Dal Lake","Nishat Bagh","Shankaracharya Temple"],gulmarg:["Gulmarg Gondola","Apharwat area","St. Mary's Church"],pahalgam:["Betaab Valley","Aru Valley","Lidder River"],sonamarg:["Thajiwas Glacier","Baltal","Zoji La approaches"],"vaishno-devi-katra":["Vaishno Devi Temple","Bhawan area","Bhairon Temple"],shimla:["The Ridge","Mall Road","Jakhoo Temple"],dharamshala:["McLeod Ganj","Namgyal Monastery","Bhagsunag"],dalhousie:["Khajjiar","Dainkund Peak","St. John's Church"],"spiti-valley":["Key Monastery","Kibber","Chandratal Lake"],kasol:["Parvati River","Manikaran","Tosh Valley"],amritsar:["Golden Temple","Jallianwala Bagh","Wagah Border"],"chandigarh-punjab":["Chandigarh Capitol Complex","Sukhna Lake","Rock Garden"],pathankot:["Shahpurkandi Fort","Ranjit Sagar Dam","Nurpur Fort"],"anandpur-sahib":["Takht Sri Keshgarh Sahib","Virast-e-Khalsa","Charan Ganga"],jalandhar:["Devi Talab Mandir","Pushpa Gujral Science City","Wonderland Theme Park"],kurukshetra:["Brahma Sarovar","Jyotisar","Bhadrakali Temple"],gurugram:["Kingdom of Dreams","Sheetla Mata Mandir","Sultanpur National Park"],panchkula:["Morni Hills","Sukhna Wildlife Sanctuary","Cactus Garden"],"morni-hills":["Tikkar Taal","Morni Fort area","Ghagghar trail"],surajkund:["Surajkund Lake","International Crafts Mela grounds","Anangpur Dam"],rishikesh:["Lakshman Jhula area","Triveni Ghat","Ram Jhula"],haridwar:["Har Ki Pauri","Mansa Devi Temple","Chandi Devi Temple"],nainital:["Naini Lake","Snow View","Naina Devi Temple"],mussoorie:["Mall Road","Gun Hill","Kempty Falls"],kedarnath:["Kedarnath Temple","Vasuki Tal","Gandhi Sarovar"],badrinath:["Badrinath Temple","Mana village","Tapt Kund"],auli:["Auli skiing slopes","Gorson Bugyal","Nanda Devi viewpoints"],"jim-corbett":["Dhikala zone","Jim Corbett Museum","Garjiya Devi Temple"],ayodhya:["Ram Mandir","Hanuman Garhi","Sarayu riverfront"],prayagraj:["Triveni Sangam","Allahabad Fort","Anand Bhavan"],mathura:["Shri Krishna Janmabhoomi","Dwarkadhish Temple","Vishram Ghat"],vrindavan:["Banke Bihari Temple","ISKCON Temple","Prem Mandir"],chitrakoot:["Ramghat","Kamadgiri","Hanuman Dhara"],dudhwa:["Dudhwa Tiger Reserve","Dudhwa National Park grasslands","Jungle safari zone"],kushinagar:["Mahaparinirvana Temple","Ramabhar Stupa","Kushinagar Museum"],delhi:["Red Fort","India Gate","Qutub Minar"],"old-delhi":["Chandni Chowk","Jama Masjid","Red Fort"],"new-delhi":["India Gate","Rashtrapati Bhavan","National War Memorial"],"humayun-tomb":["Humayun's Tomb","Isa Khan Niyaz's Tomb","Sunder Nursery"],"qutub-minar":["Qutub Minar","Quwwat-ul-Islam Mosque","Iron Pillar"],leh:["Leh Palace","Shanti Stupa","Hall of Fame"],"nubra-valley":["Diskit Monastery","Hunder dunes","Samstanling Monastery"],"pangong-lake":["Pangong Lake","Spangmik village","Chang La approach"],kargil:["Dras War Memorial","Mulbekh Monastery","Suru Valley"],"tso-moriri":["Tso Moriri","Korzok village","Tso Moriri wetlands"],chandigarh:["Rock Garden","Sukhna Lake","Capitol Complex"],"rock-garden":["Nek Chand's Rock Garden","Sukhna Lake","Sector 17"],"sukhna-lake":["Sukhna Lake","Lake promenade","Regulatory End boating area"],"capitol-complex":["Open Hand Monument","Assembly Hall","High Court"],"rose-garden":["Zakir Hussain Rose Garden","Sector 16 lake area","Terraced Garden"],
};

const EXPERIENCE_NAMES = {
  mountains:["Mountain viewpoints","Local heritage walk","Regional cuisine"], lakes:["Lake boating","Lakeside walk","Sunrise and sunset viewpoints"], pilgrimage:["Temple visit","Local ritual walk","Community food experience"], culture:["Old-city walk","Local market visit","Regional craft experience"], nature:["Nature walk","Wildlife or scenery drive","Local picnic stop"], wildlife:["Wildlife safari","Nature interpretation walk","Conservation area viewing"], city:["Central district walk","Museum visit","Local food trail"], heritage:["Monument walk","Museum visit","Old-city heritage walk"], beach:["Beach walk","Sunset viewpoint","Local coastal food experience"],
};

function categoryFor(item) {
  const c=String(item.category||"").toLowerCase();
  if(/mountain|adventure|hill/.test(c)) return "mountains";
  if(/lake|island|beach|backwater/.test(c)) return "lakes";
  if(/pilgrimage|religious|temple/.test(c)) return "pilgrimage";
  if(/wildlife|national park|safari/.test(c)) return "wildlife";
  if(/heritage|history|culture|palace/.test(c)) return "heritage";
  if(/city|gateway|family/.test(c)) return "city";
  if(/nature/.test(c)) return "nature";
  return "culture";
}

function makeOverview(item) {
  const category=String(item.category||"travel").toLowerCase();
  return `${item.name} in ${item.stateOrProvince}, ${item.countryName}, is a ${category} destination. Plan enough time for its principal sights, local travel conditions and a realistic day-by-day route.`;
}

function makeAttractions(item) {
  const names=ATTRACTIONS[item.slug];
  if(names) return names.map((name,index)=>({name,image:item.image||null,category:index===0?"Principal attraction":"Places to visit",description:`Visit ${name} as part of a practical ${item.name} itinerary. Confirm current opening hours and access conditions before departure.`}));
  return [];
}

export default function Next50DestinationDetail({item,whatsappUrl,related}) {
  const category=categoryFor(item);
  const expNames=EXPERIENCE_NAMES[category]||EXPERIENCE_NAMES.culture;
  const experiences=expNames.map((name,index)=>({name,image:item.image||null,category:index===0?"Recommended experience":"Local experience",description:`Include ${name.toLowerCase()} in a measured ${item.name} visit. Confirm seasonal access, route conditions and local arrangements before travel.`}));
  const attractions=makeAttractions(item);
  const nearby=(Array.isArray(related)?related:[]).slice(0,3).map(candidate=>({id:`${candidate.country}-${candidate.slug}`,name:candidate.name,slug:candidate.slug,country:candidate.country,countryName:candidate.countryName,stateOrProvince:candidate.stateOrProvince,image:candidate.image}));
  const gallery=(item.image? [
    {src:item.image,alt:`${item.name} destination view in ${item.stateOrProvince}, ${item.countryName}`,caption:`Explore ${item.name}`},
    ...(attractions[0]?[{src:item.image,alt:`${attractions[0].name} and surrounding ${item.name} destination`,caption:attractions[0].name}]:[]),
    ...(attractions[1]?[{src:item.image,alt:`${attractions[1].name} in ${item.name}, ${item.stateOrProvince}`,caption:attractions[1].name}]:[])
  ]:[]);
  const attractionNames=attractions.slice(0,3).map((entry)=>entry.name);
  const categoryAnswer=category==="mountains"?"Mountain roads, snow and weather can change access quickly; check current conditions and permits before departure.":category==="pilgrimage"?"Temple entry rules, queue arrangements and festival periods vary; confirm official timings and permitted belongings before visiting.":category==="wildlife"?"Safari availability and park zones vary by season and booking rules; confirm the current schedule with the managing authority.":category==="lakes"?"Water transport and lakeside access are weather-dependent; confirm local conditions and operator availability before travel.":"Opening hours, entry rules and local road conditions should be confirmed directly before each visit.";
  const faqs=[
    {question:`How many days are enough for ${item.name}?`,answer:`Plan approximately ${item.durationEstimate||"2–4 days"}, adjusted for weather, transfer time and how many of ${attractionNames.join(", ")||`the principal sights`} you want to include.`},
    {question:`What is the usual best time to visit ${item.name}?`,answer:category==="mountains"?"October to June can suit many mountain visits, but snow routes and monsoon closures may alter access. Confirm seasonal conditions before booking.":category==="pilgrimage"?"October to March is commonly comfortable for many northern pilgrimage routes, while festival periods bring larger crowds. Check the current calendar and weather.":category==="wildlife"?"The practical season depends on the reserve and monsoon closures. Confirm the official safari calendar before choosing dates.":"October to March is generally practical for many India routes, while coastal and regional monsoon conditions vary. Confirm local weather before booking."},
    {question:`How can I reach ${item.name}?`,answer:`Use the nearest airport or rail connection to ${item.name}, then confirm road or local transfer arrangements. Current timetables and road access should be checked before departure.`},
    {question:`What transport is practical in ${item.name}?`,answer:category==="mountains"||category==="wildlife"?"A pre-arranged commercial vehicle or authorized local operator is practical. Confirm road access, permit requirements and return timing in advance.":"A pre-arranged commercial vehicle or licensed local transport is practical. Confirm fares, route access and availability in advance."},
    {question:`What should I prioritize in ${item.name}?`,answer:`Start with ${attractionNames.join(", ")||`the principal local sights`}. Then add one local walk or food experience and leave buffer time for transfers.`},
    {question:`Are there any seasonal access issues in ${item.name}?`,answer:categoryAnswer},
  ];
  return <DestinationTemplate item={{...item,overview:makeOverview(item)}} whatsappUrl={whatsappUrl} hero={{title:`Explore ${item.name}`,description:makeOverview(item),image:item.image,alt:`${item.name}, ${item.stateOrProvince}, ${item.countryName}`}} attractions={attractions} experiences={experiences} gallery={gallery} nearby={nearby} planning={{bestTime:"October to March is commonly suitable for many North and Central Indian routes; mountain, wildlife and coastal conditions vary by season.",duration:item.durationEstimate||"2–4 days",howToReach:"Use the nearest airport or rail station, then confirm road or local transfer arrangements before departure.",transport:"Use a pre-arranged commercial vehicle or licensed local transport and confirm fares and route conditions in advance."}} itinerary={[`Day 1: Arrive, orient to ${item.name} and visit the principal central attraction.`,`Day 2: Visit the principal heritage, nature or cultural circuit and allow time for local food.`,`Optional day: Add a nearby attraction or a relaxed local experience based on weather and access.`]} faqs={faqs}/>;
}
