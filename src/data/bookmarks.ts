import { BookmarkScenario } from '../types/game';

export const BOOKMARK_SCENARIOS: BookmarkScenario[] = [
  // ======================== 452 AD · THE SCOURGE OF GOD & CHALCEDON ========================
  {
    id: 'marcian_ere',
    eraId: '452ad',
    playerId: 'char_marcian_452',
    title: 'Emperor Marcian · Eastern Rome',
    subtitle: 'Augustus of Constantinople · 452 AD',
    year: 452,
    difficulty: 'Recommended',
    summary:
      'Refusing Attila’s gold tribute after the Council of Chalcedon, rule Constantinople with Augusta Pulcheria and Magister Militum Aspar while facing Oriental Orthodox dissent in Egypt and Syria.',
    illustration: 'throne',
  },
  {
    id: 'valentinian_wre',
    eraId: '452ad',
    playerId: 'char_valentinian_452',
    title: 'Emperor Valentinian III · Western Rome',
    subtitle: 'Ravenna & Flavius Aetius · 452 AD',
    year: 452,
    difficulty: 'Hard',
    summary:
      'As Attila’s horsemen burn Aquileia and threaten Rome itself, command Flavius Aetius and Pope Leo I while Visigoths in Gaul, Gaiseric’s Vandals in Carthage, and Saxon warbands tear at the West.',
    illustration: 'battle',
  },
  {
    id: 'attila_huns',
    eraId: '452ad',
    playerId: 'char_attila_452',
    title: 'Khagan Attila · Hunnic Empire',
    subtitle: 'The Scourge of God · 452 AD',
    year: 452,
    difficulty: 'Recommended',
    summary:
      'Lead unmatched steppe horse-archers, Ostrogoths, and Gepids from Pannonia across the Julian Alps into Italia. Plunder Ravenna or bend Constantinople to tribute.',
    illustration: 'battle',
  },
  {
    id: 'dioscorus_alexandria',
    eraId: '452ad',
    playerId: 'char_dioscorus_452',
    title: 'Patriarch Dioscorus · Alexandria',
    subtitle: 'Oriental Orthodox See of Egypt · 452 AD',
    year: 452,
    difficulty: 'Challenging',
    summary:
      'One year after Chalcedon, uphold the Oriental Orthodox faith across the wealthy Nile granaries of Alexandria, Cairo, and Upper Egypt against Constantinople.',
    illustration: 'feast',
  },
  {
    id: 'yazdegerd_sasan',
    eraId: '452ad',
    playerId: 'char_yazdegerd_452',
    title: 'Shahanshah Yazdegerd II · Persia',
    subtitle: 'King of Kings in Ctesiphon · 452 AD',
    year: 452,
    difficulty: 'Recommended',
    summary:
      'Command the Sasanian Empire from the Tigris to Khorasan, confronting Vardan Mamikonian’s Armenian Apostolic defiance and eastern steppe rivals.',
    illustration: 'throne',
  },
  {
    id: 'gaiseric_vandals',
    eraId: '452ad',
    playerId: 'char_gaiseric_452',
    title: 'King Gaiseric · Vandal Carthage',
    subtitle: 'Master of the Western Seas · 452 AD',
    year: 452,
    difficulty: 'Challenging',
    summary:
      'Having seized Roman Carthage and Sicily, command fearless Vandal fleets across North Africa and raid the crumbling western Mediterranean.',
    illustration: 'hunt',
  },

  // ======================== 1066 AD · FATE OF KINGDOMS ========================
  {
    id: 'william_1066',
    eraId: '1066ad',
    playerId: 'char_william_1066',
    title: 'King William I · England',
    subtitle: 'House of Normandie · 25 Dec 1066',
    year: 1066,
    difficulty: 'Recommended',
    summary:
      'Newly crowned King of England at Westminster Abbey, allied with Duke Odo holding Normandy under the French Crown. Pacify restless northern earls and rival claimants from Scotland and Denmark.',
    illustration: 'throne',
  },
  {
    id: 'heinrich_1066',
    eraId: '1066ad',
    playerId: 'char_heinrich_1066',
    title: 'Kaiser Heinrich IV · Holy Roman Empire',
    subtitle: 'Salian Dynasty at Mainz · 1066 AD',
    year: 1066,
    difficulty: 'Recommended',
    summary:
      'Rule Central Europe from the North Sea to Italy at age 15. Keep ambitious German dukes and Italian communes in check until 1453.',
    illustration: 'throne',
  },
  {
    id: 'constantine_1066',
    eraId: '1066ad',
    playerId: 'char_constantine_1066',
    title: 'Basileus Constantine X · Byzantium',
    subtitle: 'Doukas Dynasty · 1066 AD',
    year: 1066,
    difficulty: 'Hard',
    summary:
      'Defend Anatolia from Badshah Alp Arslan’s Seljuk Turks and southern Italy from the Normans while steadying the imperial throne.',
    illustration: 'throne',
  },
  {
    id: 'alp_arslan_1066',
    eraId: '1066ad',
    playerId: 'char_alp_arslan_1066',
    title: 'Badshah Alp Arslan · Seljuk Empire',
    subtitle: 'Heroic Lion of Persia · 1066 AD',
    year: 1066,
    difficulty: 'Recommended',
    summary:
      'Command Persian horse-archers from Khorasan to Baghdad alongside Vizier Nizam al-Mulk, poised to strike Byzantine Armenia and Syria.',
    illustration: 'battle',
  },
  {
    id: 'philippe_1066',
    eraId: '1066ad',
    playerId: 'char_philippe_1066',
    title: 'King Philippe I · France',
    subtitle: 'House of Capet · 1066 AD',
    year: 1066,
    difficulty: 'Challenging',
    summary:
      'Preside over the Capetian royal domain at Paris while powerful dukes in Aquitaine, Burgundy, and Flanders test the French crown.',
    illustration: 'throne',
  },
  {
    id: 'mustansir_1066',
    eraId: '1066ad',
    playerId: 'char_mustansir_1066',
    title: 'Caliph Al-Mustansir · Fatimid Egypt',
    subtitle: 'Cairo & Jerusalem · 1066 AD',
    year: 1066,
    difficulty: 'Challenging',
    summary:
      'Preside over the Nile granaries, Alexandria’s Mediterranean trade, Jerusalem, and the Hejaz while Seljuk and Crusader storms gather.',
    illustration: 'feast',
  },

  // ======================== 298 AC · GAME OF THRONES (WESTEROS) ========================
  {
    id: 'robert_agot',
    eraId: 'agot',
    playerId: 'char_robert_agot',
    title: 'King Robert I Baratheon · Iron Throne',
    subtitle: 'Lord of the Seven Kingdoms · 298 AC',
    year: 298,
    difficulty: 'Recommended',
    summary:
      'Preside over King’s Landing atop the Iron Throne after fifteen years of fragile peace. Debts to Casterly Rock mount, whispers swirl around your heirs, and winter stirs beyond the Wall.',
    illustration: 'iron_throne',
  },
  {
    id: 'eddard_agot',
    eraId: 'agot',
    playerId: 'char_eddard_agot',
    title: 'Lord Eddard Stark · The North',
    subtitle: 'Warden of the North · 298 AC',
    year: 298,
    difficulty: 'Recommended',
    summary:
      'Command Winterfell, the Neck, and proud northern houses from White Harbor to Bear Island. Guard the realm against schemes in the south and ancient dread beyond the Wall.',
    illustration: 'winter_wall',
  },
  {
    id: 'tywin_agot',
    eraId: 'agot',
    playerId: 'char_tywin_agot',
    title: 'Lord Tywin Lannister · Westerlands',
    subtitle: 'Warden of the West · 298 AC',
    year: 298,
    difficulty: 'Recommended',
    summary:
      'Wield the bottomless gold of Casterly Rock and Lannisport. Debt binds the Iron Throne to House Lannister—secure your legacy across all Seven Kingdoms by coin or steel.',
    illustration: 'war_council',
  },
  {
    id: 'stannis_agot',
    eraId: 'agot',
    playerId: 'char_stannis_agot',
    title: 'Lord Stannis Baratheon · Dragonstone',
    subtitle: 'Master of Ships · 298 AC',
    year: 298,
    difficulty: 'Hard',
    summary:
      'Hold the smoking volcanic citadel of Dragonstone and command the narrow sea fleet. Uncover the truth of the royal succession and press an ironclad claim to the Iron Throne.',
    illustration: 'dragon_fire',
  },
  {
    id: 'balon_agot',
    eraId: 'agot',
    playerId: 'char_balon_agot',
    title: 'Lord Balon Greyjoy · Iron Islands',
    subtitle: 'Lord Reaper of Pyke · 298 AC',
    year: 298,
    difficulty: 'Challenging',
    summary:
      'Launch longships from Pyke, Harlaw, and Great Wyk to reave the Sunset Sea. Reclaim the Old Way by paying the iron price along the coasts of the Westerlands and North.',
    illustration: 'storm_fleet',
  },
  {
    id: 'doran_agot',
    eraId: 'agot',
    playerId: 'char_doran_agot',
    title: 'Prince Doran Martell · Dorne',
    subtitle: 'Unbowed, Unbent, Unbroken · 298 AC',
    year: 298,
    difficulty: 'Challenging',
    summary:
      'Rule Sunspear and the Red Mountains with cold patience. Outmaneuver rival Lannisters, guard the Boneway, and bide your hour for Dorne’s revenge.',
    illustration: 'throne',
  },
];

