export type SafetyCategory =
  | 'Personal safety'
  | 'Travel safety'
  | 'Women’s safety'
  | 'Road safety'
  | 'Emergency preparedness'
  | 'Online safety';

export interface SafetyTip {
  id: string;
  category: SafetyCategory;
  title: string;
  summary: string;
  actions: string[];
}

export const SAFETY_CATEGORIES: SafetyCategory[] = [
  'Personal safety',
  'Travel safety',
  'Women’s safety',
  'Road safety',
  'Emergency preparedness',
  'Online safety',
];

export const SAFETY_TIPS: SafetyTip[] = [
  {
    id: 'personal-1',
    category: 'Personal safety',
    title: 'Maintain situational awareness in unfamiliar areas',
    summary:
      'Keep headphones low or off when walking alone at night, scan intersections, and stay in well-lit, populated corridors.',
    actions: [
      'Share your planned arrival time with a trusted contact before departing.',
      'Keep emergency dial (112) on your phone lock screen speed dial.',
      'Trust early instincts and step into an open public venue if you feel followed.',
    ],
  },
  {
    id: 'personal-2',
    category: 'Personal safety',
    title: 'Verify visitors and service personnel',
    summary:
      'Confirm identity badges and booking codes through official portals before opening residential or office doors.',
    actions: [
      'Use peepholes or smart intercoms before unlatching doors.',
      'Never share one-time entry PINs with unverified callers.',
    ],
  },
  {
    id: 'travel-1',
    category: 'Travel safety',
    title: 'Share live trip details before boarding transit',
    summary:
      'Record vehicle registration numbers and send live trip links to your primary emergency contact before starting late-night rides.',
    actions: [
      'Match the driver photo and license plate against your booking before entering.',
      'Sit in the rear seat behind the driver where both doors and exits are accessible.',
      'Keep a compact power bank charged above 50% for long commutes.',
    ],
  },
  {
    id: 'travel-2',
    category: 'Travel safety',
    title: 'Keep offline copies of essential IDs and routes',
    summary:
      'Mobile data can drop in tunnels or rural zones; save offline maps and emergency contact numbers locally.',
    actions: [
      'Download regional offline maps before intercity travel.',
      'Carry a physical card with your blood group, allergies, and ICE contact.',
    ],
  },
  {
    id: 'women-1',
    category: 'Women’s safety',
    title: 'Use verified safe-route check-ins after dark',
    summary:
      'Coordinate scheduled check-in calls or live GPS sharing with a trusted friend or family member during late commutes.',
    actions: [
      'Enable location permissions for rapid coordinate capture when needed.',
      'Identify 24-hour pharmacies, police booths, and transit hubs along your regular route.',
      'Call 112 or the Women Helpline (1091 / 181 in India) directly in any threatening situation.',
    ],
  },
  {
    id: 'women-2',
    category: 'Women’s safety',
    title: 'Document harassment or suspicious behavior safely',
    summary:
      'Prioritize moving to a safe public space first, then note timestamps, vehicle numbers, and witness details.',
    actions: [
      'Avoid confronting aggressive individuals alone in isolated spaces.',
      'Preserve messages, call logs, and timestamps for official reporting.',
    ],
  },
  {
    id: 'road-1',
    category: 'Road safety',
    title: 'Respond safely after a roadside breakdown',
    summary:
      'Move your vehicle onto the shoulder away from active lanes, turn on hazard lights, and exit on the traffic-safe side.',
    actions: [
      'Place reflective warning triangles 45 meters behind the vehicle on highways.',
      'Wait behind guardrails rather than standing in front of or behind the vehicle.',
      'Call 112 or National Highway Helpline 1033 for roadside emergencies.',
    ],
  },
  {
    id: 'road-2',
    category: 'Road safety',
    title: 'Prevent fatigue and distraction behind the wheel',
    summary:
      'Take a 15-minute rest break every 2 hours of highway driving and configure navigation before shifting into drive.',
    actions: [
      'Never read or compose messages while operating a vehicle.',
      'Keep a basic first-aid kit, flashlight, and seat-belt cutter within reach.',
    ],
  },
  {
    id: 'prep-1',
    category: 'Emergency preparedness',
    title: 'Assemble a 72-hour household emergency kit',
    summary:
      'Prepare essentials ahead of severe weather, power outages, or sudden evacuations so you can leave within minutes.',
    actions: [
      'Store drinking water, non-perishable food, flashlight, spare batteries, and prescription medicines.',
      'Keep waterproof copies of identity documents and emergency cash.',
      'Verify your primary emergency contact details in this app every quarter.',
    ],
  },
  {
    id: 'prep-2',
    category: 'Emergency preparedness',
    title: 'Know when to dial 112 immediately',
    summary:
      'In India, 112 is the unified toll-free emergency response number connecting Police, Fire, and Ambulance services.',
    actions: [
      'State your exact landmark, nature of emergency, and active callback number clearly.',
      'Do not rely solely on web apps during life-threatening incidents—always place a voice call to 112.',
    ],
  },
  {
    id: 'online-1',
    category: 'Online safety',
    title: 'Protect accounts with strong passwords and 2FA',
    summary:
      'Use unique passphrases for email and safety accounts, and never share OTPs or password reset links with anyone.',
    actions: [
      'Enable multi-factor authentication on your primary email account.',
      'Review active device sessions periodically and sign out of shared browsers.',
    ],
  },
  {
    id: 'online-2',
    category: 'Online safety',
    title: 'Audit location sharing and public social posts',
    summary:
      'Avoid broadcasting real-time home addresses or travel absences publicly on open social media profiles.',
    actions: [
      'Restrict live location sharing strictly to verified family or emergency contacts.',
      'Verify shortened URLs and unexpected payment/KYC messages before clicking.',
    ],
  },
];
