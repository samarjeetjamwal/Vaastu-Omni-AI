import type { ZoneInfo, ScenarioChip } from './types';

export const VAASTU_16_ZONES: ZoneInfo[] = [
  {
    code: 'N',
    fullName: 'North',
    sanskritName: 'Uttara (Kubera)',
    deity: 'Kubera / Soma',
    centerDegree: 0,
    startDegree: 348.75,
    endDegree: 11.25,
    element: 'Water',
    attributes: 'Money, opportunities, fluid growth & clarity',
    idealUses: ['Entrance foyer', 'Client reception', 'Cash counter', 'Living room'],
    avoidUses: ['Red-heavy decor', 'Heavy masonry storage', 'Open kitchen flame'],
    colorPalette: ['Soft sky', 'Mist white', 'Deep slate blue', 'Sage'],
    remedyMaterials: ['Copper strip', 'Mirror (if closed)', 'Ceramic water vessel'],
    shastraNote:
      'Mayamatam and Vishwakarma Prakash designate the northern axis as the corridor of Soma and Kubera, governing unobstructed inflow and cool reflective balance.',
    scienceNorth:
      'Receives consistent, glare-free indirect daylight without overheating interiors—ideal for high-focus receptions and open social zones.',
    scienceSouth:
      'In the Southern Hemisphere, North faces the equator and receives peak winter sun and strong overhead light; deep eaves or breathable shades prevent glare while harvesting natural warmth.',
  },
  {
    code: 'NNE',
    fullName: 'North-North-East',
    sanskritName: 'Ishanya-Uttara',
    deity: 'Aditi / Diti',
    centerDegree: 22.5,
    startDegree: 11.25,
    endDegree: 33.75,
    element: 'Water',
    attributes: 'Health, immunity, recovery & calm vitality',
    idealUses: ['Medicine cabinet', 'Wellness corner', 'Restorative reading chair', 'Water purifier'],
    avoidUses: ['Heavy clutter', 'Waste bins', 'Red/orange lighting'],
    colorPalette: ['Pale aqua', 'Alabaster', 'Muted eucalyptus'],
    remedyMaterials: ['Clear glass carafe', 'Linen textures', 'Indoor fern or peace lily'],
    shastraNote:
      'Associated with Aditi (healing and wholeness) in the Vastu Purusha Mandala; keeping this sector clean preserves physiological equilibrium.',
    scienceNorth:
      'Cool northern light with gentle dawn transition supports circadian recovery and low visual fatigue for rest or healing routines.',
    scienceSouth:
      'Bright equatorial exposure supports natural sanitation and daytime vitamin-D warmth; pair with sheer daylight filters for calm recovery.',
  },
  {
    code: 'NE',
    fullName: 'North-East',
    sanskritName: 'Ishanya',
    deity: 'Ishana (Shiva)',
    centerDegree: 45,
    startDegree: 33.75,
    endDegree: 56.25,
    element: 'Water',
    attributes: 'Intuition, clarity, meditation & mental stillness',
    idealUses: ['Meditation sanctuary', 'Prayer/altar', 'Quiet study', 'Open balcony'],
    avoidUses: ['Toilet', 'Kitchen stove', 'Heavy stairwell', 'Overhead beam overload'],
    colorPalette: ['Ivory', 'Warm alabaster', 'Pale saffron accent', 'Silver mist'],
    remedyMaterials: ['Quartz/sea-salt bowl', 'Soft brass bell', 'Low-profile timber platform'],
    shastraNote:
      'Brihat Samhita and Manasara honor Ishanya as the crown of the Vastu Purusha—lightest in structural mass, open to morning sky, and free of subterranean waste.',
    scienceNorth:
      'Captures gentle early-morning oblique light rich in short-wavelength blue spectrum, signaling healthy cortisol awakening without midday thermal load.',
    scienceSouth:
      'Bright morning-to-midday solar arc energizes contemplation and naturally dehumidifies stone or timber corners when ventilated.',
  },
  {
    code: 'ENE',
    fullName: 'East-North-East',
    sanskritName: 'Purva-Ishanya',
    deity: 'Parjanya / Jayanta',
    centerDegree: 67.5,
    startDegree: 56.25,
    endDegree: 78.75,
    element: 'Air',
    attributes: 'Rejuvenation, joy, lighthearted flow & freshness',
    idealUses: ['Family lounge', 'Creative corner', 'Morning tea seating', 'Children play nook'],
    avoidUses: ['Dark stagnant storage', 'Heavy metal cabinets'],
    colorPalette: ['Soft celadon', 'Warm white', 'Pale birch'],
    remedyMaterials: ['Botanical greenery', 'Bamboo blinds', 'Woven rattan'],
    shastraNote:
      'Ruled by Parjanya (nourishing rain), ENE sustains emotional buoyancy and open domestic hospitality.',
    scienceNorth:
      'Crisp morning cross-breeze entry zone with uplifting horizontal daylight that promotes positive mood and alertness.',
    scienceSouth:
      'Receives temperate morning sunlight ideal for breakfast terraces and biophilic plant growth without harsh afternoon heat.',
  },
  {
    code: 'E',
    fullName: 'East',
    sanskritName: 'Purva (Indra)',
    deity: 'Surya / Indra',
    centerDegree: 90,
    startDegree: 78.75,
    endDegree: 101.25,
    element: 'Air',
    attributes: 'Social connection, visibility, career momentum & renewal',
    idealUses: ['Main entrance', 'Dining / breakfast zone', 'Networking studio', 'Open windows'],
    avoidUses: ['Blocked window grilles', 'Tall dark bookcases against light'],
    colorPalette: ['Fresh sage', 'Soft ivory', 'Muted honey oak'],
    remedyMaterials: ['Brass sun emblem', 'Broad-leaf greenery', 'Warm circadian LEDs'],
    shastraNote:
      'Samarangana Sutradhara emphasizes eastern openness so early solar rays (prana) cleanse and animate the central living spine.',
    scienceNorth:
      'Direct morning azimuth triggers circadian alignment, naturally lowers indoor humidity, and reduces artificial lighting demand before noon.',
    scienceSouth:
      'Identical sunrise axis delivers crisp morning solar sterilization and invigorating blue-enriched light across both hemispheres.',
  },
  {
    code: 'ESE',
    fullName: 'East-South-East',
    sanskritName: 'Agni-Purva',
    deity: 'Satya / Bhrisha',
    centerDegree: 112.5,
    startDegree: 101.25,
    endDegree: 123.75,
    element: 'Air',
    attributes: 'Churning, analysis, research & decision processing',
    idealUses: ['Kitchen prep / pantry', 'Analytics desk', 'Washing machine', 'Library processing'],
    avoidUses: ['Master bed (can trigger overthinking)', 'Meditation zone'],
    colorPalette: ['Soft pistachio', 'Warm stone', 'Pale cream'],
    remedyMaterials: ['Matte stone tray', 'Natural linen curtains', 'Minimalist storage'],
    shastraNote:
      'Classical MahaVaastu associates ESE with mental churning (manthan)—useful for diagnostics and problem-solving, restless for deep sleep.',
    scienceNorth:
      'Late-morning rising sun increases thermal activity and visual stimulation—suited to active preparation rather than restful unwinding.',
    scienceSouth:
      'Mid-morning light transitions smoothly from cool dawn to brighter warmth; works well for task-oriented desks with adjustable blinds.',
  },
  {
    code: 'SE',
    fullName: 'South-East',
    sanskritName: 'Agneya',
    deity: 'Agni (Fire)',
    centerDegree: 135,
    startDegree: 123.75,
    endDegree: 146.25,
    element: 'Fire',
    attributes: 'Vitality, cash flow liquidity, transformation & metabolism',
    idealUses: ['Kitchen stove / hearth', 'Electrical panel', 'Home gym', 'Active workstation'],
    avoidUses: ['Large water tanks', 'Blue/black bedroom', 'Unvented damp bathroom'],
    colorPalette: ['Warm terracotta whisper', 'Champagne gold', 'Soft peach-linen'],
    remedyMaterials: ['Brushed copper accents', '2700K warm sconce', 'Natural clay vessels'],
    shastraNote:
      'Mayamatam places Agni (culinary and metabolic fire) strictly in the South-East so smoke, heat, and steam vent cleanly without polluting the center.',
    scienceNorth:
      'Morning-to-midday sun naturally disinfects cooking surfaces while prevailing afternoon breezes draw kitchen heat outward.',
    scienceSouth:
      'Receives gentler morning warmth; strong exhaust ventilation and warm-spectrum task lighting keep the hearth dry and hygienic.',
  },
  {
    code: 'SSE',
    fullName: 'South-South-East',
    sanskritName: 'Dakshin-Agni',
    deity: 'Savita / Pusha',
    centerDegree: 157.5,
    startDegree: 146.25,
    endDegree: 168.75,
    element: 'Fire',
    attributes: 'Confidence, stamina, discipline & courageous execution',
    idealUses: ['Executive desk', 'Workout equipment', 'Kitchen pantry', 'Utility core'],
    avoidUses: ['Water fountains', 'Dark damp clutter'],
    colorPalette: ['Sandstone', 'Muted ochre', 'Warm alabaster'],
    remedyMaterials: ['Warm wood shelving', 'Copper candle holder', 'Brass frame'],
    shastraNote:
      'Guided by Savita and Pusha, SSE channels vitality into consistent daily discipline and physical confidence.',
    scienceNorth:
      'High daylight energy supports daytime vigor; matte wall finishes keep glare comfortable during midday peak.',
    scienceSouth:
      'Lower solar elevation in winter cools this side; warm-toned materials and layered task lighting maintain energizing comfort.',
  },
  {
    code: 'S',
    fullName: 'South',
    sanskritName: 'Dakshina (Yama)',
    deity: 'Yama / Vitatha',
    centerDegree: 180,
    startDegree: 168.75,
    endDegree: 191.25,
    element: 'Fire',
    attributes: 'Relaxation, reputation, deep rest & authority',
    idealUses: ['Bedroom headboard', 'Formal lounge', 'Heavy wardrobe', 'Fame/portfolio display'],
    avoidUses: ['Large open water feature', 'Unshaded floor-to-ceiling glass in hot climates'],
    colorPalette: ['Warm linen', 'Muted walnut', 'Deep sand', 'Soft terracotta accent'],
    remedyMaterials: ['Dense timber headboard', 'Heavy woven drapes', 'Brass table lamp'],
    shastraNote:
      'Vishwakarma Prakash recommends heavier massing and smaller apertures toward the South to anchor domestic stability and restorative rest.',
    scienceNorth:
      'Receives the longest peak midday solar heat; thermal mass walls, recessed windows, and exterior shading maintain effortless indoor comfort.',
    scienceSouth:
      'Away from the equator—cool, low-glare daylight year-round. Ideal for peaceful sleeping quarters, libraries, and artwork protection.',
  },
  {
    code: 'SSW',
    fullName: 'South-South-West',
    sanskritName: 'Nairitya-Dakshina',
    deity: 'Bhringaraj / Mriga',
    centerDegree: 202.5,
    startDegree: 191.25,
    endDegree: 213.75,
    element: 'Earth',
    attributes: 'Release, disposal, pruning & letting go',
    idealUses: ['Toilet / powder room', 'Utility disposal', 'Archive shredding', 'Laundry exit'],
    avoidUses: ['Cash safe', 'Main master bed', 'Key business strategy desk'],
    colorPalette: ['Warm taupe', 'Pale greige', 'Matte limestone'],
    remedyMaterials: ['Terracotta ceramic pot', 'Woven seagrass basket', 'Natural stone tray'],
    shastraNote:
      'Classical zone allocation reserves SSW for expenditure and elimination so other living sectors remain unencumbered.',
    scienceNorth:
      'Afternoon warmth aids rapid moisture drying in wet rooms and bathrooms, preventing mildew without excessive mechanical heating.',
    scienceSouth:
      'Cooler non-equatorial exposure benefits from active exhaust fans and warm matte stone surfaces in utility spaces.',
  },
  {
    code: 'SW',
    fullName: 'South-West',
    sanskritName: 'Nairitya',
    deity: 'Pitri / Nirriti',
    centerDegree: 225,
    startDegree: 213.75,
    endDegree: 236.25,
    element: 'Earth',
    attributes: 'Mastery, stability, lineage, ownership & long-term wealth',
    idealUses: ['Primary bedroom', 'Leadership suite', 'Heavy storage', 'Financial archive'],
    avoidUses: ['Cut/missing corner', 'Open water bore', 'Bright blue-dominated decor'],
    colorPalette: ['Warm sand', 'Ochre linen', 'Smoked oak', 'Soft travertine'],
    remedyMaterials: ['Solid brass weights', 'Ceramic planter', 'Heavy textured rug'],
    shastraNote:
      'Manasara places the heaviest structural load and highest plinth mass in Nairitya to ground the family or organization.',
    scienceNorth:
      'Absorbs intense late-afternoon west-south-west solar gain; thick walls, fewer openings, and insulating wardrobes act as natural thermal buffers.',
    scienceSouth:
      'Cooler and shaded through much of the day—well-suited for grounded sleeping suites, wool rugs, and acoustic insulation.',
  },
  {
    code: 'WSW',
    fullName: 'West-South-West',
    sanskritName: 'Varuna-Nairitya',
    deity: 'Sugriva / Pushpadanta',
    centerDegree: 247.5,
    startDegree: 236.25,
    endDegree: 258.75,
    element: 'Space',
    attributes: 'Education, savings, deep study & skill retention',
    idealUses: ['Study desk', 'Bookshelf library', 'Financial safe', 'Quiet focus room'],
    avoidUses: ['Uncontained clutter', 'Kitchen trash'],
    colorPalette: ['Warm alabaster', 'Antique parchment', 'Muted bronze'],
    remedyMaterials: ['Solid wood bookcase', 'Brass reading lamp', 'White marble paperweight'],
    shastraNote:
      'Pushpadanta governs disciplined scholarship and accumulated savings; keeping study materials ordered here strengthens recall.',
    scienceNorth:
      'Warm evening light softens after peak heat; matte glare-free task lighting prevents eye strain during late-afternoon reading.',
    scienceSouth:
      'Gentle late-day illumination creates an enclosed, acoustically calm retreat ideal for deep cognitive work.',
  },
  {
    code: 'W',
    fullName: 'West',
    sanskritName: 'Paschima (Varuna)',
    deity: 'Varuna',
    centerDegree: 270,
    startDegree: 258.75,
    endDegree: 281.25,
    element: 'Space',
    attributes: 'Gains, manifestation, fulfillment & harvest',
    idealUses: ['Dining room', 'Bedroom', 'Contract signing table', 'Gallery display'],
    avoidUses: ['Overly chaotic utility piles', 'Harsh unshielded sunset glare'],
    colorPalette: ['Chalk white', 'Soft pewter', 'Brushed brass', 'Stone grey'],
    remedyMaterials: ['Metal framed artwork', 'Iron/brass accents', 'Blackout sheer shades'],
    shastraNote:
      'Varuna presides over realization of effort—transforming intent cultivated in the East into tangible outcomes.',
    scienceNorth:
      'Low-angle sunset rays carry amber warmth that cues melatonin onset; filtered blinds prevent summer overheating.',
    scienceSouth:
      'Direct late-afternoon sun warms the room across both hemispheres—great for evening dining once shaded against horizontal glare.',
  },
  {
    code: 'WNW',
    fullName: 'West-North-West',
    sanskritName: 'Vayu-Paschima',
    deity: 'Shosha / Papayakshma',
    centerDegree: 292.5,
    startDegree: 281.25,
    endDegree: 303.75,
    element: 'Space',
    attributes: 'Detoxification, emotional release & mental reset',
    idealUses: ['Bath / shower', 'Guest stay (short-term)', 'Laundry', 'Decompression nook'],
    avoidUses: ['Permanent study desk', 'Primary heirloom safe'],
    colorPalette: ['Soft chalk', 'Warm pearl', 'Mist linen'],
    remedyMaterials: ['White ceramic bowls', 'Eucalyptus diffuser', 'Brushed nickel fixtures'],
    shastraNote:
      'Recognized in classical MahaVaastu as a zone for shedding fatigue and stagnant mood—never for permanent long-term anchoring.',
    scienceNorth:
      'Transition zone between late sunset warmth and cooler twilight; effective cross-ventilation clears dampness rapidly.',
    scienceSouth:
      'Receives warm dusk light useful for winding down; balance with pale reflective finishes to keep airiness.',
  },
  {
    code: 'NW',
    fullName: 'North-West',
    sanskritName: 'Vayavya',
    deity: 'Vayu (Wind)',
    centerDegree: 315,
    startDegree: 303.75,
    endDegree: 326.25,
    element: 'Space',
    attributes: 'Support, movement, banking, travel & helpful alliances',
    idealUses: ['Guest bedroom', 'Finished goods storage', 'Team collaboration zone', 'Parking'],
    avoidUses: ['Heavy unmovable vault', 'Stagnant locked closet'],
    colorPalette: ['Ivory white', 'Silver birch', 'Soft dove grey'],
    remedyMaterials: ['Silver or pewter accents', 'Wind chimes (soft)', 'Breathable cotton drapes'],
    shastraNote:
      'Samarangana Sutradhara links Vayavya to circulation and impermanence—supporting healthy turnover of guests, inventory, and alliances.',
    scienceNorth:
      'In many Northern regions, cool prevailing winds enter here; operable windows turn NW into an effective passive cooling intake.',
    scienceSouth:
      'Receives afternoon equatorial warmth paired with late breeze shifts; operable louvers regulate thermal flow effortlessly.',
  },
  {
    code: 'NNW',
    fullName: 'North-North-West',
    sanskritName: 'Uttara-Vayavya',
    deity: 'Roga / Nag',
    centerDegree: 337.5,
    startDegree: 326.25,
    endDegree: 348.75,
    element: 'Water',
    attributes: 'Attraction, charm, intimacy & relational warmth',
    idealUses: ['Couple lounge', 'Hospitality bar', 'Design moodboard', 'Wardrobe vanity'],
    avoidUses: ['Open trash bins', 'Harsh fluorescent utility light'],
    colorPalette: ['Warm ivory', 'Blush sandstone', 'Soft graphite'],
    remedyMaterials: ['Warm dimmable lamps', 'Textured silk/linen', 'Pair of brass vases'],
    shastraNote:
      'Bridging Vayu and Kubera, NNW balances magnetic attraction with gentle social grace when kept uncluttered and softly illuminated.',
    scienceNorth:
      'Balanced, diffuse cool-to-neutral light makes skin tones and textiles appear natural—ideal for hospitality and dressing spaces.',
    scienceSouth:
      'Receives flattering mid-to-late-day equatorial daylight; warm-dim lighting softens evenings for relaxed social warmth.',
  },
];

export const SCENARIO_CHIPS: ScenarioChip[] = [
  {
    id: 'l-shaped-wfh',
    label: 'L-shaped SW apartment with NE toilet',
    prompt:
      'L-shaped apartment facing South-West with a North-East toilet and two people working from home. We are renting so no demolition is possible—how do we prioritize fixes for focus and calm?',
    contextPatch: {
      propertyType: 'Apartment',
      primaryGoal: 'Focus & Study',
      constraintLevel: 'Rental (Zero Changes)',
    },
    northDegree: 225,
  },
  {
    id: 'high-rise-balcony',
    label: '24th-floor condo with irregular balcony',
    prompt:
      'High-rise condo on the 24th floor with an irregular angled balcony on the West-North-West side and floor-to-ceiling afternoon glass glare. What matters most vertically and energetically?',
    contextPatch: {
      propertyType: 'Apartment',
      primaryGoal: 'Harmony & Sleep',
      constraintLevel: 'Owned (Light Decor Fixes)',
    },
    northDegree: 292,
  },
  {
    id: 'clinic-wsw',
    label: 'Commercial clinic entrance in WSW',
    prompt:
      'Our wellness and physiotherapy clinic has its main street entrance in the West-South-West zone and a small reception facing North. How can we improve patient trust and steady revenue without structural changes?',
    contextPatch: {
      propertyType: 'Commercial Office',
      primaryGoal: 'Business Growth',
      constraintLevel: 'Owned (Light Decor Fixes)',
    },
    northDegree: 248,
  },
  {
    id: 'southern-hemisphere-villa',
    label: 'Sydney villa with South master bed',
    prompt:
      'We live in Sydney (Southern Hemisphere) and our primary bedroom is in the South-West while our kitchen faces North-East to catch winter sun. How do classical rules reconcile with Southern Hemisphere solar physics?',
    contextPatch: {
      propertyType: 'Villa',
      hemisphere: 'Southern',
      primaryGoal: 'Health & Recovery',
      constraintLevel: 'Owned (Light Decor Fixes)',
    },
    northDegree: 45,
  },
];
