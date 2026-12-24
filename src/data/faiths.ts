export type FaithFamily = 'Christian' | 'Islamic' | 'Dualist & Mazdan' | 'Pagan' | 'Jewish';
export type FaithHostility = 'Righteous' | 'Astray' | 'Hostile' | 'Evil';

export interface FaithDefinition {
  id: string;
  name: string;
  family: FaithFamily;
  color: string;
  headOfFaith: string;
  pluralism: 'Righteous' | 'Pluralist' | 'Fundamentalist';
  clericalMarriage: 'Allowed' | 'Forbidden';
  marriageDoctrine: 'Monogamous' | 'Polygamous';
  tenets: [string, string, string];
  holySites: string[]; // countyIds
  bonusesSummary: string;
  pietyBonus: number;
  learningBonus?: number;
  martialBonus?: number;
  stewardshipBonus?: number;
  description: string;
}

export const FAITH_CATALOG: FaithDefinition[] = [
  {
    id: 'Oriental Orthodox',
    name: 'Oriental Orthodox',
    family: 'Christian',
    color: '#A8327D',
    headOfFaith: 'Coptic Pope of Alexandria & Armenian Catholicos',
    pluralism: 'Righteous',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Monogamous',
    tenets: ['Miaphysite Christology', 'Alexandrian Catechetical School', 'Monastic Asceticism'],
    holySites: ['alexandria', 'armenia', 'antioch', 'cairo', 'jerusalem'],
    bonusesSummary: '+1 Learning · +0.6 Monthly Piety · +10% Church Tax',
    pietyBonus: 0.6,
    learningBonus: 1,
    description:
      'Rooted in the Apostolic Sees of Alexandria, Antioch, and Armenia following the Council of Chalcedon (451 AD), defending the united Miaphysite nature of Christ through ancient desert monasticism.',
  },
  {
    id: 'Nicene Christianity',
    name: 'Nicene Christianity',
    family: 'Christian',
    color: '#B8332A',
    headOfFaith: 'Pentarchy of Rome & Constantinople',
    pluralism: 'Righteous',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Monogamous',
    tenets: ['Chalcedonian Creed', 'Imperial Synod', 'Sacred Monasticism'],
    holySites: ['roma', 'thracia', 'antioch', 'jerusalem', 'alexandria'],
    bonusesSummary: '+1 Diplomacy · +0.5 Monthly Piety',
    pietyBonus: 0.5,
    description:
      'The imperial Nicene-Chalcedonian Church of Late Antiquity uniting the Patriarchates of Rome, Constantinople, and imperial dioceses.',
  },
  {
    id: 'Catholic',
    name: 'Catholic',
    family: 'Christian',
    color: '#C9442E',
    headOfFaith: 'Papacy of Rome',
    pluralism: 'Righteous',
    clericalMarriage: 'Forbidden',
    marriageDoctrine: 'Monogamous',
    tenets: ['Armed Pilgrimages', 'Monasticism', 'Communion of Rome'],
    holySites: ['roma', 'jerusalem', 'galicia', 'cologne', 'kent'],
    bonusesSummary: '+0.6 Monthly Piety · Crusade & Papal Aid Access',
    pietyBonus: 0.6,
    description:
      'Latin Western Christendom obedient to the Apostolic See of Saint Peter in Rome, bound by papal legates, crusading vows, and cathedral chapters.',
  },
  {
    id: 'Orthodox',
    name: 'Orthodox',
    family: 'Christian',
    color: '#732982',
    headOfFaith: 'Ecumenical Patriarchate of Constantinople',
    pluralism: 'Righteous',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Monogamous',
    tenets: ['Pentarchy', 'Hesychasm & Contemplation', 'Caesaropapist Liturgy'],
    holySites: ['thracia', 'antioch', 'jerusalem', 'athens', 'kyiv'],
    bonusesSummary: '+1 Stewardship · +0.5 Monthly Piety',
    pietyBonus: 0.5,
    stewardshipBonus: 1,
    description:
      'Eastern Chalcedonian Orthodoxy radiating from Hagia Sophia across Greece, Anatolia, Georgia, and Kyivan Rus’.',
  },
  {
    id: 'Arian Christianity',
    name: 'Arian Christianity',
    family: 'Christian',
    color: '#3F72A8',
    headOfFaith: 'Gothic & Vandal Synods',
    pluralism: 'Pluralist',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Monogamous',
    tenets: ['Vernacular Scripture', 'Adaptive Law', 'Federate Synod'],
    holySites: ['tunis', 'toulouse', 'toledo', 'romagna', 'hungary'],
    bonusesSummary: '+1 Martial · +8 Opinion with Germanic Vassals',
    pietyBonus: 0.3,
    martialBonus: 1,
    description:
      'The non-trinitarian Christian creed embraced by the Visigothic, Vandal, Ostrogothic, and Burgundian warrior-kingdoms of the Migration Era.',
  },
  {
    id: 'Sunni Islam',
    name: 'Sunni Islam',
    family: 'Islamic',
    color: '#1D7856',
    headOfFaith: 'Abbasid Caliphate of Baghdad',
    pluralism: 'Righteous',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Polygamous',
    tenets: ['Jurisprudence (Fiqh)', 'Struggle & Submission', 'Sacred Hajj Pilgrimage'],
    holySites: ['hejaz', 'medina', 'jerusalem', 'baghdad', 'cordoba'],
    bonusesSummary: '+1 Stewardship · +0.6 Monthly Piety · Jihad Access',
    pietyBonus: 0.6,
    stewardshipBonus: 1,
    description:
      'Orthodox Sunni Islam following the prophetic Sunnah and classical schools of Baghdad, Córdoba, and Khorasan.',
  },
  {
    id: 'Ismaili Shia',
    name: 'Ismaili Shia',
    family: 'Islamic',
    color: '#3AA372',
    headOfFaith: 'Fatimid Imam-Caliphate of Cairo',
    pluralism: 'Righteous',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Polygamous',
    tenets: ['Esoteric Wisdom (Batiniyya)', 'Sacred Lineage of Ali', 'House of Knowledge'],
    holySites: ['hejaz', 'medina', 'cairo', 'jerusalem', 'damascus'],
    bonusesSummary: '+1 Learning · +0.5 Monthly Piety',
    pietyBonus: 0.5,
    learningBonus: 1,
    description:
      'Shia Ismaili Caliphate centered on Al-Azhar in Cairo, blending esoteric philosophy with Mediterranean statecraft.',
  },
  {
    id: 'Zoroastrianism',
    name: 'Zoroastrianism',
    family: 'Dualist & Mazdan',
    color: '#D99824',
    headOfFaith: 'Moabadan-Moabad of Ctesiphon',
    pluralism: 'Righteous',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Polygamous',
    tenets: ['Sacred Fire Temples', 'Cosmic Truth (Asha)', 'Royal Xwedodah'],
    holySites: ['persia_fars', 'azerbaijan', 'baghdad', 'rayy', 'khorasan'],
    bonusesSummary: '+1 Stewardship · +0.5 Monthly Piety',
    pietyBonus: 0.5,
    stewardshipBonus: 1,
    description:
      'Ancient Mazda-worshiping faith of Eranshahr, tended at eternal fire altars from Ctesiphon to Khorasan.',
  },
  {
    id: 'Germanic Paganism',
    name: 'Germanic Paganism',
    family: 'Pagan',
    color: '#706038',
    headOfFaith: 'Unorganized Gothi & Priests',
    pluralism: 'Pluralist',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Polygamous',
    tenets: ['Warmonger Raiding', 'Blót Sacrifices', 'Ancestral Runes'],
    holySites: ['sweden', 'denmark', 'norway', 'saxony', 'holstein'],
    bonusesSummary: '+2 Martial · Unlocks Border Raiding',
    pietyBonus: 0.3,
    martialBonus: 2,
    description:
      'Old Northern and Saxon rites venerating Woden, Thunor, and sacred groves across Germania, Kent, and Scandia.',
  },
  {
    id: 'Celtic Paganism',
    name: 'Celtic Paganism',
    family: 'Pagan',
    color: '#2F8A4E',
    headOfFaith: 'Arch-Druids of Tara & Alba',
    pluralism: 'Pluralist',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Monogamous',
    tenets: ['Druidic Lore', 'Sacred Springs', 'Brehon Oaths'],
    holySites: ['hibernia', 'munster', 'caledonia', 'wales', 'lothian'],
    bonusesSummary: '+1 Learning · +1 Martial · Unlocks Raiding',
    pietyBonus: 0.35,
    learningBonus: 1,
    martialBonus: 1,
    description:
      'Ancient insular traditions guarded by brehons, bards, and druids around the Hill of Tara and Pictish stone forts.',
  },
  {
    id: 'Tengriism',
    name: 'Tengriism',
    family: 'Pagan',
    color: '#7D4F30',
    headOfFaith: 'Sky-Shamans of the Steppe',
    pluralism: 'Pluralist',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Polygamous',
    tenets: ['Eternal Blue Sky', 'Steppe Horse Lords', 'Warmonger Conquest'],
    holySites: ['pontic_steppe', 'wallachia', 'hungary', 'crimea', 'merv'],
    bonusesSummary: '+2 Martial · Unlocks Steppe Raiding',
    pietyBonus: 0.3,
    martialBonus: 2,
    description:
      'Nomadic worship of Eternal Sky Tengri carried across the Danubian plains and Pontic steppe by Hunnic and Kipchak riders.',
  },
  {
    id: 'Arabian Monotheism',
    name: 'Arabian Monotheism',
    family: 'Dualist & Mazdan',
    color: '#238C74',
    headOfFaith: 'Sanctuary Wardens of Himyar & Hejaz',
    pluralism: 'Pluralist',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Polygamous',
    tenets: ['Caravan Hospitality', 'Hanif Monotheism', 'Sacred Sanctuary'],
    holySites: ['hejaz', 'medina', 'petra_arabia', 'al_hirah', 'jerusalem'],
    bonusesSummary: '+1 Stewardship · +0.4 Monthly Piety',
    pietyBonus: 0.4,
    stewardshipBonus: 1,
    description:
      'Pre-Islamic monotheistic and Himyarite-Arabian traditions of Mecca, Yathrib, and the Lakhmid frontier.',
  },
  {
    id: 'Judaism',
    name: 'Judaism',
    family: 'Jewish',
    color: '#356BA6',
    headOfFaith: 'Exilarchate & Rabbinic Academies',
    pluralism: 'Righteous',
    clericalMarriage: 'Allowed',
    marriageDoctrine: 'Monogamous',
    tenets: ['Torah Scholarship', 'Communal Identity', 'Chosen Covenant'],
    holySites: ['jerusalem', 'baghdad', 'alexandria', 'damascus', 'cairo'],
    bonusesSummary: '+2 Learning · +0.5 Monthly Piety',
    pietyBonus: 0.5,
    learningBonus: 2,
    description:
      'Rabbinic Judaism flourishing across Babylonian academies, Mediterranean ports, and royal courts.',
  },
];

export const FAITHS_MAP: Record<string, FaithDefinition> = Object.fromEntries(
  FAITH_CATALOG.map((f) => [f.id, f])
);

export function getFaithDef(faithName: string): FaithDefinition {
  return (
    FAITHS_MAP[faithName] || {
      id: faithName,
      name: faithName,
      family: 'Christian',
      color: '#8E2920',
      headOfFaith: 'Local Priesthood',
      pluralism: 'Righteous',
      clericalMarriage: 'Allowed',
      marriageDoctrine: 'Monogamous',
      tenets: ['Ancestral Rite', 'Sacred Scripture', 'Moral Law'],
      holySites: [],
      bonusesSummary: '+0.3 Monthly Piety',
      pietyBonus: 0.3,
      description: 'An established religious tradition practiced within the medieval world.',
    }
  );
}

export function getFaithHostility(faithA: string, faithB: string): FaithHostility {
  if (faithA === faithB) return 'Righteous';
  const defA = getFaithDef(faithA);
  const defB = getFaithDef(faithB);
  if (defA.family === defB.family) {
    if (
      (faithA === 'Catholic' && faithB === 'Orthodox') ||
      (faithA === 'Orthodox' && faithB === 'Catholic') ||
      (faithA === 'Nicene Christianity' && faithB === 'Oriental Orthodox') ||
      (faithA === 'Oriental Orthodox' && faithB === 'Nicene Christianity') ||
      (faithA === 'Orthodox' && faithB === 'Oriental Orthodox') ||
      (faithA === 'Oriental Orthodox' && faithB === 'Orthodox') ||
      (faithA === 'Catholic' && faithB === 'Oriental Orthodox') ||
      (faithA === 'Oriental Orthodox' && faithB === 'Catholic')
    ) {
      return 'Astray';
    }
    if (defA.family === 'Islamic' || defA.family === 'Christian') {
      return 'Hostile';
    }
    return 'Astray';
  }
  if (defA.pluralism === 'Pluralist' || defB.pluralism === 'Pluralist') {
    return 'Hostile';
  }
  return 'Evil';
}

export function canFaithRaid(faithName: string): boolean {
  return (
    faithName === 'Germanic Paganism' ||
    faithName === 'Celtic Paganism' ||
    faithName === 'Tengriism'
  );
}

export function getLevelOfDevotion(piety: number): { tier: number; title: string; opinionBonus: number } {
  if (piety >= 1200) return { tier: 5, title: 'Religious Icon', opinionBonus: 20 };
  if (piety >= 750) return { tier: 4, title: 'Paragon of Virtue', opinionBonus: 14 };
  if (piety >= 420) return { tier: 3, title: 'Devoted Servant', opinionBonus: 9 };
  if (piety >= 180) return { tier: 2, title: 'Faithful', opinionBonus: 5 };
  if (piety >= 50) return { tier: 1, title: 'Dutiful', opinionBonus: 2 };
  return { tier: 0, title: 'Wayward', opinionBonus: -4 };
}

export function getLevelOfFame(prestige: number): { tier: number; title: string; knightCapBonus: number; opinionBonus: number } {
  if (prestige >= 1500) return { tier: 5, title: 'The Living Legend', knightCapBonus: 4, opinionBonus: 20 };
  if (prestige >= 950) return { tier: 4, title: 'Exalted Among Men', knightCapBonus: 3, opinionBonus: 14 };
  if (prestige >= 550) return { tier: 3, title: 'Illustrious', knightCapBonus: 2, opinionBonus: 9 };
  if (prestige >= 260) return { tier: 2, title: 'Distinguished', knightCapBonus: 1, opinionBonus: 5 };
  if (prestige >= 90) return { tier: 1, title: 'Established', knightCapBonus: 0, opinionBonus: 2 };
  return { tier: 0, title: 'Unknown', knightCapBonus: 0, opinionBonus: 0 };
}
