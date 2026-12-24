import { createAtlasProjection } from './mapGeometry';
import { TerrainType } from '../types/game';

export interface GeoProvinceTemplate {
  id: string;
  duchyId: string;
  duchyName: string;
  deJureKingdomId: string;
  deJureKingdom: string;
  deJureEmpireId: string;
  deJureEmpireName: string;
  terrain: TerrainType;
  isCoastal: boolean;
  lonLatPolygon: [number, number][];
  capitalLonLat: [number, number];
  neighbors: string[];
  defaultName: string;
  parentSeedId?: string;
}

interface RawCountySeed {
  id: string;
  name: string;
  terrain: TerrainType;
  coastal: boolean;
  lonLat: [number, number];
  parentSeedId?: string;
}

interface DuchySeedGroup {
  duchyId: string;
  duchyName: string;
  deJureKingdomId: string;
  deJureKingdom: string;
  deJureEmpireId: string;
  deJureEmpireName: string;
  counties: RawCountySeed[];
}

const DUCHY_GROUPS: DuchySeedGroup[] = [
  // ======================== BRITISH ISLES & IRELAND ========================
  {
    duchyId: 'duchy_ireland',
    duchyName: 'Duchy of Meath & Ulster',
    deJureKingdomId: 'king_ireland',
    deJureKingdom: 'Kingdom of Ireland',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'hibernia', name: 'Tara (Meath)', terrain: 'plains', coastal: true, lonLat: [-6.58, 53.58] },
      { id: 'ulster', name: 'Armagh (Ulster)', terrain: 'hills', coastal: true, lonLat: [-6.65, 54.48], parentSeedId: 'hibernia' },
    ],
  },
  {
    duchyId: 'duchy_munster',
    duchyName: 'Duchy of Munster & Connacht',
    deJureKingdomId: 'king_ireland',
    deJureKingdom: 'Kingdom of Ireland',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'munster', name: 'Cashel (Munster)', terrain: 'hills', coastal: true, lonLat: [-8.18, 52.32] },
      { id: 'connacht', name: 'Galway (Connacht)', terrain: 'hills', coastal: true, lonLat: [-9.05, 53.45], parentSeedId: 'munster' },
    ],
  },
  {
    duchyId: 'duchy_alba',
    duchyName: 'Duchy of Alba & Moray',
    deJureKingdomId: 'king_scotland',
    deJureKingdom: 'Kingdom of Scotland',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'caledonia', name: 'Scone (Alba)', terrain: 'hills', coastal: true, lonLat: [-3.43, 56.65] },
      { id: 'moray', name: 'Inverness (Moray)', terrain: 'mountains', coastal: true, lonLat: [-4.45, 57.62], parentSeedId: 'caledonia' },
    ],
  },
  {
    duchyId: 'duchy_lothian',
    duchyName: 'Duchy of Lothian & Strathclyde',
    deJureKingdomId: 'king_scotland',
    deJureKingdom: 'Kingdom of Scotland',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'lothian', name: 'Edinburgh (Lothian)', terrain: 'hills', coastal: true, lonLat: [-3.12, 55.82] },
      { id: 'strathclyde', name: 'Glasgow (Strathclyde)', terrain: 'hills', coastal: true, lonLat: [-4.52, 55.72], parentSeedId: 'lothian' },
    ],
  },
  {
    duchyId: 'duchy_northumbria',
    duchyName: 'Duchy of Northumbria & Mercia',
    deJureKingdomId: 'king_england',
    deJureKingdom: 'Kingdom of England',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'northumbria', name: 'York (Eboracum)', terrain: 'hills', coastal: true, lonLat: [-1.08, 53.96] },
      { id: 'mercia_lancaster', name: 'Chester (Mercia)', terrain: 'plains', coastal: true, lonLat: [-2.78, 53.25] },
      { id: 'durham', name: 'Durham (Bamburgh)', terrain: 'hills', coastal: true, lonLat: [-1.58, 54.82], parentSeedId: 'northumbria' },
      { id: 'cumbria', name: 'Carlisle (Cumbria)', terrain: 'hills', coastal: true, lonLat: [-2.94, 54.68], parentSeedId: 'northumbria' },
      { id: 'lincoln', name: 'Lincoln (Lindsey)', terrain: 'plains', coastal: true, lonLat: [-0.54, 53.23], parentSeedId: 'mercia_lancaster' },
      { id: 'hereford', name: 'Hereford (Mercian Marches)', terrain: 'plains', coastal: false, lonLat: [-2.45, 52.12], parentSeedId: 'mercia_lancaster' },
    ],
  },
  {
    duchyId: 'duchy_gwynedd',
    duchyName: 'Duchy of Gwynedd & Powys',
    deJureKingdomId: 'king_wales',
    deJureKingdom: 'Kingdom of Wales',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'wales', name: 'Gwynedd (North Wales)', terrain: 'mountains', coastal: true, lonLat: [-4.12, 52.95] },
      { id: 'powys', name: 'Powys (Welshpool)', terrain: 'hills', coastal: false, lonLat: [-3.22, 52.52], parentSeedId: 'wales' },
    ],
  },
  {
    duchyId: 'duchy_deheubarth',
    duchyName: 'Duchy of Deheubarth & Dyfed',
    deJureKingdomId: 'king_wales',
    deJureKingdom: 'Kingdom of Wales',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'deheubarth', name: 'Deheubarth (Cardiff)', terrain: 'hills', coastal: true, lonLat: [-3.45, 51.62] },
      { id: 'dyfed', name: 'Pembroke (Dyfed)', terrain: 'coast', coastal: true, lonLat: [-4.85, 51.85], parentSeedId: 'deheubarth' },
    ],
  },
  {
    duchyId: 'duchy_wessex',
    duchyName: 'Duchy of Wessex & Cornwall',
    deJureKingdomId: 'king_england',
    deJureKingdom: 'Kingdom of England',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'wessex_london', name: 'London (Westminster)', terrain: 'plains', coastal: true, lonLat: [-0.12, 51.52] },
      { id: 'winchester', name: 'Winchester (Wessex)', terrain: 'plains', coastal: true, lonLat: [-1.45, 51.05] },
      { id: 'exeter', name: 'Exeter (Devon & Cornwall)', terrain: 'hills', coastal: true, lonLat: [-3.85, 50.72], parentSeedId: 'winchester' },
    ],
  },
  {
    duchyId: 'duchy_east_anglia',
    duchyName: 'Duchy of East Anglia & Kent',
    deJureKingdomId: 'king_england',
    deJureKingdom: 'Kingdom of England',
    deJureEmpireId: 'emp_britannia',
    deJureEmpireName: 'Empire of Britannia',
    counties: [
      { id: 'east_anglia', name: 'Norwich (East Anglia)', terrain: 'plains', coastal: true, lonLat: [1.05, 52.62] },
      { id: 'kent', name: 'Canterbury (Kent)', terrain: 'plains', coastal: true, lonLat: [0.95, 51.24], parentSeedId: 'wessex_london' },
    ],
  },

  // ======================== IBERIAN PENINSULA ========================
  {
    duchyId: 'duchy_leon',
    duchyName: 'Duchy of León & Asturias',
    deJureKingdomId: 'king_leon',
    deJureKingdom: 'Kingdom of León',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'gallaecia_leon', name: 'León', terrain: 'hills', coastal: false, lonLat: [-5.65, 42.55] },
      { id: 'asturias', name: 'Oviedo (Asturias)', terrain: 'mountains', coastal: true, lonLat: [-5.85, 43.38], parentSeedId: 'gallaecia_leon' },
    ],
  },
  {
    duchyId: 'duchy_galicia',
    duchyName: 'Duchy of Galicia & Salamanca',
    deJureKingdomId: 'king_leon',
    deJureKingdom: 'Kingdom of León',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'galicia', name: 'Santiago (Galicia)', terrain: 'hills', coastal: true, lonLat: [-8.45, 42.88], parentSeedId: 'gallaecia_leon' },
      { id: 'salamanca', name: 'Salamanca (Valladolid)', terrain: 'plains', coastal: false, lonLat: [-5.55, 40.96], parentSeedId: 'gallaecia_leon' },
    ],
  },
  {
    duchyId: 'duchy_portugal',
    duchyName: 'Duchy of Portucale',
    deJureKingdomId: 'king_leon',
    deJureKingdom: 'Kingdom of León',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'porto', name: 'Porto (Portucale)', terrain: 'hills', coastal: true, lonLat: [-8.42, 40.95] },
      { id: 'coimbra', name: 'Coimbra (Beira)', terrain: 'hills', coastal: true, lonLat: [-8.12, 40.12], parentSeedId: 'porto' },
    ],
  },
  {
    duchyId: 'duchy_castile',
    duchyName: 'Duchy of Castile & Burgos',
    deJureKingdomId: 'king_castile',
    deJureKingdom: 'Kingdom of Castile',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'castile', name: 'Burgos (Castile)', terrain: 'hills', coastal: false, lonLat: [-3.65, 42.25] },
      { id: 'soria', name: 'Soria (La Rioja)', terrain: 'hills', coastal: false, lonLat: [-2.55, 41.55], parentSeedId: 'castile' },
    ],
  },
  {
    duchyId: 'duchy_navarre',
    duchyName: 'Duchy of Navarre & Cantabria',
    deJureKingdomId: 'king_castile',
    deJureKingdom: 'Kingdom of Castile',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'navarre', name: 'Pamplona (Navarre)', terrain: 'mountains', coastal: false, lonLat: [-1.64, 42.82], parentSeedId: 'castile' },
      { id: 'bizkaia', name: 'Bilbao (Viscaya)', terrain: 'hills', coastal: true, lonLat: [-2.95, 43.25], parentSeedId: 'castile' },
    ],
  },
  {
    duchyId: 'duchy_aragon',
    duchyName: 'Duchy of Aragon & Zaragoza',
    deJureKingdomId: 'king_aragon',
    deJureKingdom: 'Kingdom of Aragon',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'zaragoza', name: 'Zaragoza (Aragon)', terrain: 'hills', coastal: false, lonLat: [-0.88, 41.35] },
      { id: 'huesca', name: 'Huesca (Sobrarbe)', terrain: 'mountains', coastal: false, lonLat: [-0.25, 42.25], parentSeedId: 'zaragoza' },
    ],
  },
  {
    duchyId: 'duchy_barcelona',
    duchyName: 'Duchy of Barcelona & Valencia',
    deJureKingdomId: 'king_aragon',
    deJureKingdom: 'Kingdom of Aragon',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'aragon_barcelona', name: 'Barcelona (Tarraco)', terrain: 'mountains', coastal: true, lonLat: [2.15, 41.55] },
      { id: 'valencia', name: 'Valencia (Balansiya)', terrain: 'plains', coastal: true, lonLat: [-0.45, 39.55], parentSeedId: 'aragon_barcelona' },
    ],
  },
  {
    duchyId: 'duchy_toledo',
    duchyName: 'Duchy of Toledo & La Mancha',
    deJureKingdomId: 'king_andalusia',
    deJureKingdom: 'Kingdom of Andalusia',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'toledo', name: 'Toledo', terrain: 'hills', coastal: false, lonLat: [-3.95, 39.86] },
      { id: 'cuenca', name: 'Cuenca (La Mancha)', terrain: 'hills', coastal: false, lonLat: [-2.14, 40.07], parentSeedId: 'toledo' },
    ],
  },
  {
    duchyId: 'duchy_algarve',
    duchyName: 'Duchy of Lisbon & Badajoz',
    deJureKingdomId: 'king_andalusia',
    deJureKingdom: 'Kingdom of Andalusia',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'badajoz', name: 'Badajoz (Extremadura)', terrain: 'plains', coastal: false, lonLat: [-6.65, 38.92] },
      { id: 'lusitania', name: 'Lisbon (Lisboa)', terrain: 'plains', coastal: true, lonLat: [-8.95, 38.85] },
      { id: 'algarve', name: 'Faro (Silves & Algarve)', terrain: 'coast', coastal: true, lonLat: [-8.15, 37.25], parentSeedId: 'lusitania' },
    ],
  },
  {
    duchyId: 'duchy_andalusia',
    duchyName: 'Duchy of Córdoba & Seville',
    deJureKingdomId: 'king_andalusia',
    deJureKingdom: 'Kingdom of Andalusia',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'cordoba', name: 'Córdoba', terrain: 'plains', coastal: false, lonLat: [-4.77, 37.88] },
      { id: 'sevilla', name: 'Seville (Ishbiliya)', terrain: 'plains', coastal: true, lonLat: [-5.98, 37.38], parentSeedId: 'cordoba' },
    ],
  },
  {
    duchyId: 'duchy_granada',
    duchyName: 'Duchy of Granada & Murcia',
    deJureKingdomId: 'king_andalusia',
    deJureKingdom: 'Kingdom of Andalusia',
    deJureEmpireId: 'emp_hispania',
    deJureEmpireName: 'Empire of Hispania',
    counties: [
      { id: 'granada', name: 'Granada (Elvira)', terrain: 'mountains', coastal: true, lonLat: [-3.58, 37.18] },
      { id: 'murcia', name: 'Murcia (Cartagena)', terrain: 'hills', coastal: true, lonLat: [-1.15, 37.98], parentSeedId: 'granada' },
    ],
  },

  // ======================== GAUL / FRANCE ========================
  {
    duchyId: 'duchy_brittany',
    duchyName: 'Duchy of Brittany',
    deJureKingdomId: 'king_france',
    deJureKingdom: 'Kingdom of France',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'brittany', name: 'Rennes (Brittany)', terrain: 'forest', coastal: true, lonLat: [-2.85, 48.25] },
      { id: 'nantes', name: 'Nantes (Penthièvre)', terrain: 'coast', coastal: true, lonLat: [-1.75, 47.28], parentSeedId: 'brittany' },
    ],
  },
  {
    duchyId: 'duchy_anjou',
    duchyName: 'Duchy of Anjou',
    deJureKingdomId: 'king_france',
    deJureKingdom: 'Kingdom of France',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'anjou', name: 'Angers (Anjou)', terrain: 'plains', coastal: false, lonLat: [-0.62, 47.48] },
      { id: 'tours', name: 'Tours (Maine & Touraine)', terrain: 'plains', coastal: false, lonLat: [0.68, 47.38], parentSeedId: 'anjou' },
    ],
  },
  {
    duchyId: 'duchy_normandy',
    duchyName: 'Duchy of Normandy',
    deJureKingdomId: 'king_france',
    deJureKingdom: 'Kingdom of France',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'caen', name: 'Caen (Bayeux)', terrain: 'plains', coastal: true, lonLat: [-0.36, 49.18] },
      { id: 'normandy', name: 'Rouen (Upper Normandy)', terrain: 'plains', coastal: true, lonLat: [1.09, 49.44] },
      { id: 'avranches', name: 'Avranches (Cotentin)', terrain: 'coast', coastal: true, lonLat: [-1.42, 48.88], parentSeedId: 'caen' },
      { id: 'evreux', name: 'Évreux (Alençon)', terrain: 'forest', coastal: false, lonLat: [0.85, 48.62], parentSeedId: 'normandy' },
    ],
  },
  {
    duchyId: 'duchy_francia',
    duchyName: 'Duchy of Île-de-France & Orléanais',
    deJureKingdomId: 'king_france',
    deJureKingdom: 'Kingdom of France',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'francia_paris', name: 'Paris (Île-de-France)', terrain: 'plains', coastal: false, lonLat: [2.35, 48.85] },
      { id: 'orleans', name: 'Orléans (Chartres)', terrain: 'plains', coastal: false, lonLat: [1.91, 47.92], parentSeedId: 'francia_paris' },
    ],
  },
  {
    duchyId: 'duchy_champagne',
    duchyName: 'Duchy of Champagne & Vermandois',
    deJureKingdomId: 'king_france',
    deJureKingdom: 'Kingdom of France',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'champagne', name: 'Reims (Champagne)', terrain: 'plains', coastal: false, lonLat: [4.03, 49.25] },
      { id: 'amiens', name: 'Amiens (Vermandois)', terrain: 'plains', coastal: true, lonLat: [2.32, 49.89], parentSeedId: 'francia_paris' },
      { id: 'troyes', name: 'Troyes (Sens)', terrain: 'plains', coastal: false, lonLat: [4.08, 48.29], parentSeedId: 'champagne' },
    ],
  },
  {
    duchyId: 'duchy_flanders',
    duchyName: 'Duchy of Flanders',
    deJureKingdomId: 'king_france',
    deJureKingdom: 'Kingdom of France',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'flanders', name: 'Bruges (Flanders)', terrain: 'plains', coastal: true, lonLat: [3.12, 51.12] },
      { id: 'artois', name: 'Boulogne & Artois', terrain: 'plains', coastal: true, lonLat: [2.52, 50.48], parentSeedId: 'flanders' },
    ],
  },
  {
    duchyId: 'duchy_burgundy',
    duchyName: 'Duchy of Burgundy',
    deJureKingdomId: 'king_france',
    deJureKingdom: 'Kingdom of France',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'burgundy', name: 'Dijon (Burgundy)', terrain: 'forest', coastal: false, lonLat: [4.95, 47.22] },
      { id: 'nevers', name: 'Nevers (Auxerre)', terrain: 'plains', coastal: false, lonLat: [3.16, 46.99], parentSeedId: 'burgundy' },
    ],
  },
  {
    duchyId: 'duchy_aquitaine',
    duchyName: 'Duchy of Aquitaine & Gascony',
    deJureKingdomId: 'king_aquitaine',
    deJureKingdom: 'Kingdom of Aquitaine',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'aquitania', name: 'Bordeaux (Aquitaine)', terrain: 'plains', coastal: true, lonLat: [-0.58, 44.84] },
      { id: 'poitou', name: 'Poitiers (Poitou)', terrain: 'plains', coastal: true, lonLat: [0.34, 46.42], parentSeedId: 'aquitania' },
      { id: 'gascony', name: 'Bayonne (Gascony)', terrain: 'hills', coastal: true, lonLat: [-1.15, 43.65], parentSeedId: 'aquitania' },
    ],
  },
  {
    duchyId: 'duchy_toulouse',
    duchyName: 'Duchy of Toulouse & Auvergne',
    deJureKingdomId: 'king_aquitaine',
    deJureKingdom: 'Kingdom of Aquitaine',
    deJureEmpireId: 'emp_francia',
    deJureEmpireName: 'Empire of Francia',
    counties: [
      { id: 'toulouse', name: 'Toulouse (Languedoc)', terrain: 'plains', coastal: true, lonLat: [1.55, 43.62] },
      { id: 'auvergne', name: 'Clermont (Auvergne)', terrain: 'mountains', coastal: false, lonLat: [2.95, 45.65], parentSeedId: 'toulouse' },
    ],
  },

  // ======================== ITALIAN PENINSULA ========================
  {
    duchyId: 'duchy_lombardy',
    duchyName: 'Duchy of Lombardy & Piedmont',
    deJureKingdomId: 'king_italy',
    deJureKingdom: 'Kingdom of Italy',
    deJureEmpireId: 'emp_italia',
    deJureEmpireName: 'Empire of Italia',
    counties: [
      { id: 'lombardy', name: 'Milan (Lombardy)', terrain: 'plains', coastal: false, lonLat: [9.25, 45.48] },
      { id: 'genoa', name: 'Genoa (Liguria)', terrain: 'mountains', coastal: true, lonLat: [8.85, 44.42], parentSeedId: 'lombardy' },
      { id: 'piedmont', name: 'Turin (Piedmont)', terrain: 'mountains', coastal: false, lonLat: [7.68, 45.07], parentSeedId: 'lombardy' },
    ],
  },
  {
    duchyId: 'duchy_tuscany',
    duchyName: 'Duchy of Tuscany',
    deJureKingdomId: 'king_italy',
    deJureKingdom: 'Kingdom of Italy',
    deJureEmpireId: 'emp_italia',
    deJureEmpireName: 'Empire of Italia',
    counties: [
      { id: 'tuscany', name: 'Florence (Tuscany)', terrain: 'hills', coastal: true, lonLat: [11.15, 43.77] },
      { id: 'siena', name: 'Siena (Orvieto)', terrain: 'hills', coastal: true, lonLat: [11.45, 42.85], parentSeedId: 'tuscany' },
    ],
  },
  {
    duchyId: 'duchy_venice',
    duchyName: 'Duchy of Venice & Friuli',
    deJureKingdomId: 'king_italy',
    deJureKingdom: 'Kingdom of Italy',
    deJureEmpireId: 'emp_italia',
    deJureEmpireName: 'Empire of Italia',
    counties: [
      { id: 'venice', name: 'Venice (Serene Republic)', terrain: 'coast', coastal: true, lonLat: [12.33, 45.44] },
      { id: 'friuli', name: 'Aquileia (Friuli)', terrain: 'hills', coastal: true, lonLat: [13.38, 46.02], parentSeedId: 'venice' },
    ],
  },
  {
    duchyId: 'duchy_romagna',
    duchyName: 'Duchy of Romagna',
    deJureKingdomId: 'king_romagna',
    deJureKingdom: 'Kingdom of Romagna',
    deJureEmpireId: 'emp_italia',
    deJureEmpireName: 'Empire of Italia',
    counties: [
      { id: 'romagna', name: 'Ravenna (Romagna)', terrain: 'plains', coastal: true, lonLat: [12.18, 44.41] },
      { id: 'bologna', name: 'Bologna (Modena)', terrain: 'plains', coastal: false, lonLat: [11.02, 44.52], parentSeedId: 'romagna' },
    ],
  },
  {
    duchyId: 'duchy_latium',
    duchyName: 'Duchy of Latium & Spoleto',
    deJureKingdomId: 'king_romagna',
    deJureKingdom: 'Kingdom of Romagna',
    deJureEmpireId: 'emp_italia',
    deJureEmpireName: 'Empire of Italia',
    counties: [
      { id: 'roma', name: 'Roma (Latium)', terrain: 'plains', coastal: true, lonLat: [12.48, 41.89] },
      { id: 'spoleto', name: 'Spoleto (Umbria)', terrain: 'mountains', coastal: true, lonLat: [13.45, 42.65] },
      { id: 'ancona', name: 'Ancona (The March)', terrain: 'hills', coastal: true, lonLat: [13.52, 43.58], parentSeedId: 'spoleto' },
    ],
  },
  {
    duchyId: 'duchy_apulia',
    duchyName: 'Duchy of Apulia & Campania',
    deJureKingdomId: 'king_sicily',
    deJureKingdom: 'Kingdom of Sicily',
    deJureEmpireId: 'emp_italia',
    deJureEmpireName: 'Empire of Italia',
    counties: [
      { id: 'apulia', name: 'Bari (Apulia)', terrain: 'hills', coastal: true, lonLat: [16.55, 41.02] },
      { id: 'naples', name: 'Naples (Capua)', terrain: 'hills', coastal: true, lonLat: [14.35, 40.85], parentSeedId: 'apulia' },
      { id: 'calabria', name: 'Reggio (Calabria)', terrain: 'mountains', coastal: true, lonLat: [16.15, 38.85], parentSeedId: 'apulia' },
    ],
  },
  {
    duchyId: 'duchy_sicily',
    duchyName: 'Duchy of Sicily & Sardinia',
    deJureKingdomId: 'king_sicily',
    deJureKingdom: 'Kingdom of Sicily',
    deJureEmpireId: 'emp_italia',
    deJureEmpireName: 'Empire of Italia',
    counties: [
      { id: 'sicilia', name: 'Palermo (Sicily)', terrain: 'hills', coastal: true, lonLat: [13.36, 37.98] },
      { id: 'syracuse', name: 'Syracuse (Catania)', terrain: 'hills', coastal: true, lonLat: [14.95, 37.35], parentSeedId: 'sicilia' },
      { id: 'sardinia', name: 'Cagliari (Sardinia)', terrain: 'hills', coastal: true, lonLat: [9.12, 39.85], parentSeedId: 'sicilia' },
    ],
  },

  // ======================== GERMANY / CENTRAL EUROPE / HRE ========================
  {
    duchyId: 'duchy_brabant',
    duchyName: 'Duchy of Brabant & Holland',
    deJureKingdomId: 'king_lotharingia',
    deJureKingdom: 'Kingdom of Lotharingia',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'brabant', name: 'Brussels (Brabant)', terrain: 'plains', coastal: false, lonLat: [4.45, 50.85] },
      { id: 'holland', name: 'Utrecht & Holland', terrain: 'coast', coastal: true, lonLat: [4.95, 52.18], parentSeedId: 'brabant' },
    ],
  },
  {
    duchyId: 'duchy_lorraine',
    duchyName: 'Duchy of Lorraine & Cologne',
    deJureKingdomId: 'king_lotharingia',
    deJureKingdom: 'Kingdom of Lotharingia',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'lorraine', name: 'Aachen (Lower Lorraine)', terrain: 'forest', coastal: false, lonLat: [6.08, 50.55] },
      { id: 'cologne', name: 'Cologne (Rhenish Palatinate)', terrain: 'plains', coastal: false, lonLat: [6.96, 51.05], parentSeedId: 'lorraine' },
      { id: 'trier', name: 'Trier (Upper Lorraine)', terrain: 'forest', coastal: false, lonLat: [6.42, 49.35], parentSeedId: 'lorraine' },
    ],
  },
  {
    duchyId: 'duchy_provence',
    duchyName: 'Duchy of Provence & Savoy',
    deJureKingdomId: 'king_burgundy',
    deJureKingdom: 'Kingdom of Burgundy',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'provence', name: 'Arles (Provence)', terrain: 'hills', coastal: true, lonLat: [4.85, 43.82] },
      { id: 'savoy', name: 'Chambéry (Savoy)', terrain: 'mountains', coastal: false, lonLat: [6.05, 45.45], parentSeedId: 'provence' },
    ],
  },
  {
    duchyId: 'duchy_transjurania',
    duchyName: 'Duchy of Transjurania & Lyon',
    deJureKingdomId: 'king_burgundy',
    deJureKingdom: 'Kingdom of Burgundy',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'zurich', name: 'Zurich (Transjurania)', terrain: 'mountains', coastal: false, lonLat: [8.54, 47.25] },
      { id: 'basel', name: 'Basel & Alsace', terrain: 'hills', coastal: false, lonLat: [7.52, 47.82], parentSeedId: 'zurich' },
      { id: 'lyon', name: 'Lyon (Viennois)', terrain: 'hills', coastal: false, lonLat: [4.83, 45.76], parentSeedId: 'burgundy' },
    ],
  },
  {
    duchyId: 'duchy_franconia',
    duchyName: 'Duchy of Franconia',
    deJureKingdomId: 'king_germany',
    deJureKingdom: 'Kingdom of East Francia',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'franconia', name: 'Mainz (Franconia)', terrain: 'forest', coastal: false, lonLat: [8.48, 50.05] },
      { id: 'wurzburg', name: 'Würzburg (East Franconia)', terrain: 'hills', coastal: false, lonLat: [9.95, 49.82], parentSeedId: 'franconia' },
    ],
  },
  {
    duchyId: 'duchy_swabia',
    duchyName: 'Duchy of Swabia & Württemberg',
    deJureKingdomId: 'king_germany',
    deJureKingdom: 'Kingdom of East Francia',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'swabia', name: 'Augsburg (Swabia)', terrain: 'forest', coastal: false, lonLat: [10.45, 48.35] },
      { id: 'wurttemberg', name: 'Ulm (Württemberg)', terrain: 'forest', coastal: false, lonLat: [9.25, 48.65], parentSeedId: 'swabia' },
    ],
  },
  {
    duchyId: 'duchy_saxony',
    duchyName: 'Duchy of Saxony & Holstein',
    deJureKingdomId: 'king_germany',
    deJureKingdom: 'Kingdom of East Francia',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'holstein', name: 'Hamburg (Holstein)', terrain: 'plains', coastal: true, lonLat: [9.98, 53.65] },
      { id: 'saxony', name: 'Magdeburg (Saxony)', terrain: 'forest', coastal: false, lonLat: [11.62, 52.12] },
      { id: 'bremen', name: 'Bremen (Westphalia)', terrain: 'plains', coastal: true, lonLat: [8.25, 52.85], parentSeedId: 'holstein' },
      { id: 'brunswick', name: 'Brunswick (Meissen)', terrain: 'forest', coastal: false, lonLat: [12.35, 51.25], parentSeedId: 'saxony' },
      { id: 'brandenburg', name: 'Brandenburg (Lübeck)', terrain: 'forest', coastal: true, lonLat: [12.85, 53.15], parentSeedId: 'saxony' },
    ],
  },
  {
    duchyId: 'duchy_bavaria',
    duchyName: 'Duchy of Bavaria & Tyrol',
    deJureKingdomId: 'king_bavaria',
    deJureKingdom: 'Kingdom of Bavaria',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'bavaria', name: 'Regensburg (Bavaria)', terrain: 'forest', coastal: false, lonLat: [12.08, 49.02] },
      { id: 'munich', name: 'Munich (Tyrol)', terrain: 'mountains', coastal: false, lonLat: [11.58, 47.75], parentSeedId: 'bavaria' },
    ],
  },
  {
    duchyId: 'duchy_austria',
    duchyName: 'Duchy of Austria & Salzburg',
    deJureKingdomId: 'king_bavaria',
    deJureKingdom: 'Kingdom of Bavaria',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'austria', name: 'Vienna (Ostmark)', terrain: 'hills', coastal: false, lonLat: [15.95, 48.15] },
      { id: 'salzburg', name: 'Salzburg (Carinthia)', terrain: 'mountains', coastal: false, lonLat: [13.55, 47.25], parentSeedId: 'austria' },
    ],
  },
  {
    duchyId: 'duchy_bohemia',
    duchyName: 'Duchy of Bohemia',
    deJureKingdomId: 'king_bohemia',
    deJureKingdom: 'Kingdom of Bohemia',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'bohemia', name: 'Prague (Bohemia)', terrain: 'forest', coastal: false, lonLat: [14.42, 50.08] },
      { id: 'pilsen', name: 'Pilsen (Budweis)', terrain: 'forest', coastal: false, lonLat: [13.45, 49.55], parentSeedId: 'bohemia' },
    ],
  },
  {
    duchyId: 'duchy_moravia',
    duchyName: 'Duchy of Moravia',
    deJureKingdomId: 'king_bohemia',
    deJureKingdom: 'Kingdom of Bohemia',
    deJureEmpireId: 'emp_hre',
    deJureEmpireName: 'Holy Roman Empire',
    counties: [
      { id: 'moravia', name: 'Brno (Moravia)', terrain: 'hills', coastal: false, lonLat: [16.58, 49.22] },
      { id: 'olomouc', name: 'Olomouc (Opava)', terrain: 'hills', coastal: false, lonLat: [17.25, 49.65], parentSeedId: 'moravia' },
    ],
  },

  // ======================== WENDISH EMPIRE (POLAND & POMERANIA) ========================
  {
    duchyId: 'duchy_polonia',
    duchyName: 'Duchy of Polonia',
    deJureKingdomId: 'king_poland',
    deJureKingdom: 'Kingdom of Poland',
    deJureEmpireId: 'emp_wendish',
    deJureEmpireName: 'Wendish Empire',
    counties: [
      { id: 'poland', name: 'Kraków (Lesser Poland)', terrain: 'plains', coastal: false, lonLat: [20.15, 50.06] },
      { id: 'poznan', name: 'Poznań (Greater Poland)', terrain: 'plains', coastal: false, lonLat: [17.15, 52.55], parentSeedId: 'poland' },
    ],
  },
  {
    duchyId: 'duchy_silesia',
    duchyName: 'Duchy of Silesia',
    deJureKingdomId: 'king_poland',
    deJureKingdom: 'Kingdom of Poland',
    deJureEmpireId: 'emp_wendish',
    deJureEmpireName: 'Wendish Empire',
    counties: [
      { id: 'silesia', name: 'Wrocław (Silesia)', terrain: 'plains', coastal: false, lonLat: [16.65, 51.25] },
      { id: 'opole', name: 'Opole (Upper Silesia)', terrain: 'plains', coastal: false, lonLat: [18.35, 50.65], parentSeedId: 'silesia' },
    ],
  },
  {
    duchyId: 'duchy_pomerelia',
    duchyName: 'Duchy of Pomerania & Gdańsk',
    deJureKingdomId: 'king_pomerania',
    deJureKingdom: 'Kingdom of Pomerania',
    deJureEmpireId: 'emp_wendish',
    deJureEmpireName: 'Wendish Empire',
    counties: [
      { id: 'pomerelia', name: 'Gdańsk (Pomerelia)', terrain: 'forest', coastal: true, lonLat: [18.35, 54.25], parentSeedId: 'silesia' },
      { id: 'szczecin', name: 'Szczecin (Pomerania)', terrain: 'forest', coastal: true, lonLat: [14.85, 53.55], parentSeedId: 'poland' },
    ],
  },
  {
    duchyId: 'duchy_mazovia',
    duchyName: 'Duchy of Mazovia & Chełmno',
    deJureKingdomId: 'king_pomerania',
    deJureKingdom: 'Kingdom of Pomerania',
    deJureEmpireId: 'emp_wendish',
    deJureEmpireName: 'Wendish Empire',
    counties: [
      { id: 'mazovia', name: 'Płock (Mazovia)', terrain: 'forest', coastal: false, lonLat: [20.85, 52.35], parentSeedId: 'poland' },
      { id: 'kulm', name: 'Chełmno (Prussia)', terrain: 'forest', coastal: true, lonLat: [20.55, 53.95], parentSeedId: 'poland' },
    ],
  },

  // ======================== SCANDINAVIA ========================
  {
    duchyId: 'duchy_denmark',
    duchyName: 'Duchy of Sjaelland & Skåne',
    deJureKingdomId: 'king_denmark',
    deJureKingdom: 'Kingdom of Denmark',
    deJureEmpireId: 'emp_scandinavia',
    deJureEmpireName: 'Empire of Scandinavia',
    counties: [
      { id: 'denmark', name: 'Roskilde (Sjaelland)', terrain: 'plains', coastal: true, lonLat: [11.85, 55.65] },
      { id: 'skane', name: 'Lund (Skåne)', terrain: 'plains', coastal: true, lonLat: [13.55, 55.95], parentSeedId: 'denmark' },
    ],
  },
  {
    duchyId: 'duchy_jutland',
    duchyName: 'Duchy of Jutland',
    deJureKingdomId: 'king_denmark',
    deJureKingdom: 'Kingdom of Denmark',
    deJureEmpireId: 'emp_scandinavia',
    deJureEmpireName: 'Empire of Scandinavia',
    counties: [
      { id: 'jutland', name: 'Ribe (South Jutland)', terrain: 'plains', coastal: true, lonLat: [9.15, 55.55], parentSeedId: 'denmark' },
      { id: 'aalborg', name: 'Aalborg (North Jutland)', terrain: 'coast', coastal: true, lonLat: [9.95, 57.15], parentSeedId: 'denmark' },
    ],
  },
  {
    duchyId: 'duchy_viken',
    duchyName: 'Duchy of Viken & Oppland',
    deJureKingdomId: 'king_norway',
    deJureKingdom: 'Kingdom of Norway',
    deJureEmpireId: 'emp_scandinavia',
    deJureEmpireName: 'Empire of Scandinavia',
    counties: [
      { id: 'norway', name: 'Oslo (Viken)', terrain: 'mountains', coastal: true, lonLat: [10.65, 59.55] },
      { id: 'oppland', name: 'Hamar (Oppland)', terrain: 'mountains', coastal: false, lonLat: [11.15, 61.35], parentSeedId: 'norway' },
    ],
  },
  {
    duchyId: 'duchy_vestlandet',
    duchyName: 'Duchy of Vestlandet & Nidaros',
    deJureKingdomId: 'king_norway',
    deJureKingdom: 'Kingdom of Norway',
    deJureEmpireId: 'emp_scandinavia',
    deJureEmpireName: 'Empire of Scandinavia',
    counties: [
      { id: 'bergen', name: 'Bergen (Vestlandet)', terrain: 'mountains', coastal: true, lonLat: [6.45, 60.25], parentSeedId: 'norway' },
      { id: 'nidaros', name: 'Trondheim (Nidaros)', terrain: 'mountains', coastal: true, lonLat: [10.35, 63.35], parentSeedId: 'norway' },
    ],
  },
  {
    duchyId: 'duchy_uppland',
    duchyName: 'Duchy of Uppland & Dalarna',
    deJureKingdomId: 'king_sweden',
    deJureKingdom: 'Kingdom of Sweden',
    deJureEmpireId: 'emp_scandinavia',
    deJureEmpireName: 'Empire of Scandinavia',
    counties: [
      { id: 'sweden', name: 'Uppsala (Svealand)', terrain: 'forest', coastal: true, lonLat: [17.85, 59.95] },
      { id: 'dalarna', name: 'Västerås (Dalarna)', terrain: 'forest', coastal: false, lonLat: [14.75, 60.45], parentSeedId: 'sweden' },
    ],
  },
  {
    duchyId: 'duchy_gotaland',
    duchyName: 'Duchy of Götaland & Gotland',
    deJureKingdomId: 'king_sweden',
    deJureKingdom: 'Kingdom of Sweden',
    deJureEmpireId: 'emp_scandinavia',
    deJureEmpireName: 'Empire of Scandinavia',
    counties: [
      { id: 'gotaland', name: 'Kalmar (Götaland)', terrain: 'forest', coastal: true, lonLat: [15.45, 57.65] },
      { id: 'gotland', name: 'Visby (Gotland)', terrain: 'coast', coastal: true, lonLat: [18.45, 57.75], parentSeedId: 'gotaland' },
    ],
  },

  // ======================== CARPATHIA, RUS’ & STEPPE ========================
  {
    duchyId: 'duchy_pannonia',
    duchyName: 'Duchy of Pannonia',
    deJureKingdomId: 'king_hungary',
    deJureKingdom: 'Kingdom of Hungary',
    deJureEmpireId: 'emp_carpathia',
    deJureEmpireName: 'Empire of Carpathia',
    counties: [
      { id: 'hungary', name: 'Esztergom (Pannonia)', terrain: 'plains', coastal: false, lonLat: [19.45, 47.45] },
      { id: 'gyor', name: 'Győr (Transdanubia)', terrain: 'plains', coastal: false, lonLat: [17.55, 47.35], parentSeedId: 'hungary' },
    ],
  },
  {
    duchyId: 'duchy_transylvania',
    duchyName: 'Duchy of Transylvania & Bihar',
    deJureKingdomId: 'king_hungary',
    deJureKingdom: 'Kingdom of Hungary',
    deJureEmpireId: 'emp_carpathia',
    deJureEmpireName: 'Empire of Carpathia',
    counties: [
      { id: 'transylvania', name: 'Alba Iulia (Transylvania)', terrain: 'mountains', coastal: false, lonLat: [23.85, 46.55], parentSeedId: 'hungary' },
      { id: 'bihar', name: 'Oradea (Bihar)', terrain: 'plains', coastal: false, lonLat: [21.95, 47.35], parentSeedId: 'hungary' },
    ],
  },
  {
    duchyId: 'duchy_wallachia',
    duchyName: 'Duchy of Wallachia',
    deJureKingdomId: 'king_dacia',
    deJureKingdom: 'Kingdom of Dacia',
    deJureEmpireId: 'emp_carpathia',
    deJureEmpireName: 'Empire of Carpathia',
    counties: [
      { id: 'wallachia', name: 'Târgoviște (Wallachia)', terrain: 'plains', coastal: false, lonLat: [25.65, 44.85] },
      { id: 'oltenia', name: 'Craiova (Oltenia)', terrain: 'plains', coastal: false, lonLat: [23.45, 44.55], parentSeedId: 'wallachia' },
    ],
  },
  {
    duchyId: 'duchy_moldavia',
    duchyName: 'Duchy of Moldavia & Bessarabia',
    deJureKingdomId: 'king_dacia',
    deJureKingdom: 'Kingdom of Dacia',
    deJureEmpireId: 'emp_carpathia',
    deJureEmpireName: 'Empire of Carpathia',
    counties: [
      { id: 'moldavia', name: 'Suceava (Moldavia)', terrain: 'forest', coastal: false, lonLat: [26.85, 47.45], parentSeedId: 'wallachia' },
      { id: 'bessarabia', name: 'Chișinău (Bessarabia)', terrain: 'plains', coastal: true, lonLat: [28.95, 46.65], parentSeedId: 'wallachia' },
    ],
  },
  {
    duchyId: 'duchy_ruthenia',
    duchyName: 'Duchy of Kyiv & Turov',
    deJureKingdomId: 'king_rus',
    deJureKingdom: 'Kingdom of Ruthenia',
    deJureEmpireId: 'emp_russia',
    deJureEmpireName: 'Empire of Rus’',
    counties: [
      { id: 'kyiv', name: 'Kyiv (Rus’)', terrain: 'plains', coastal: false, lonLat: [30.52, 50.15] },
      { id: 'halych', name: 'Halych (Volhynia)', terrain: 'plains', coastal: false, lonLat: [24.85, 49.55], parentSeedId: 'kyiv' },
      { id: 'turov', name: 'Turov (Pripyat)', terrain: 'forest', coastal: false, lonLat: [27.55, 52.05], parentSeedId: 'kyiv' },
    ],
  },
  {
    duchyId: 'duchy_chernigov',
    duchyName: 'Duchy of Chernigov & Kursk',
    deJureKingdomId: 'king_rus',
    deJureKingdom: 'Kingdom of Ruthenia',
    deJureEmpireId: 'emp_russia',
    deJureEmpireName: 'Empire of Rus’',
    counties: [
      { id: 'chernigov', name: 'Chernigov (Pereyaslavl)', terrain: 'plains', coastal: false, lonLat: [32.85, 51.65], parentSeedId: 'kyiv' },
      { id: 'pereyaslavl', name: 'Kursk (Severia)', terrain: 'plains', coastal: false, lonLat: [36.45, 51.65], parentSeedId: 'kyiv' },
    ],
  },
  {
    duchyId: 'duchy_novgorod',
    duchyName: 'Duchy of Novgorod & Pskov',
    deJureKingdomId: 'king_novgorod',
    deJureKingdom: 'Kingdom of Novgorod',
    deJureEmpireId: 'emp_russia',
    deJureEmpireName: 'Empire of Rus’',
    counties: [
      { id: 'novgorod', name: 'Novgorod', terrain: 'forest', coastal: false, lonLat: [31.27, 58.35] },
      { id: 'pskov', name: 'Pskov (Ingria)', terrain: 'forest', coastal: true, lonLat: [27.85, 57.65], parentSeedId: 'novgorod' },
      { id: 'ladoga', name: 'Ladoga (Beloozero)', terrain: 'forest', coastal: true, lonLat: [34.85, 59.45], parentSeedId: 'novgorod' },
    ],
  },
  {
    duchyId: 'duchy_smolensk',
    duchyName: 'Duchy of Smolensk & Rostov',
    deJureKingdomId: 'king_novgorod',
    deJureKingdom: 'Kingdom of Novgorod',
    deJureEmpireId: 'emp_russia',
    deJureEmpireName: 'Empire of Rus’',
    counties: [
      { id: 'smolensk', name: 'Smolensk', terrain: 'forest', coastal: false, lonLat: [31.85, 54.65], parentSeedId: 'novgorod' },
      { id: 'polotsk', name: 'Polotsk (Minsk)', terrain: 'forest', coastal: false, lonLat: [27.55, 54.55], parentSeedId: 'novgorod' },
      { id: 'rostov', name: 'Rostov (Suzdal)', terrain: 'forest', coastal: false, lonLat: [36.95, 55.65], parentSeedId: 'novgorod' },
    ],
  },
  {
    duchyId: 'duchy_steppe',
    duchyName: 'Duchy of Crimea & Yedisan',
    deJureKingdomId: 'king_khazaria',
    deJureKingdom: 'Kingdom of Taurica',
    deJureEmpireId: 'emp_tartaria',
    deJureEmpireName: 'Pontic Khaganate',
    counties: [
      { id: 'crimea', name: 'Chersonesus (Crimea)', terrain: 'hills', coastal: true, lonLat: [33.85, 45.25] },
      { id: 'yedisan', name: 'Olbia (Dniester Steppe)', terrain: 'plains', coastal: true, lonLat: [31.45, 47.05], parentSeedId: 'crimea' },
    ],
  },
  {
    duchyId: 'duchy_azov',
    duchyName: 'Duchy of Azov & Taman',
    deJureKingdomId: 'king_khazaria',
    deJureKingdom: 'Kingdom of Taurica',
    deJureEmpireId: 'emp_tartaria',
    deJureEmpireName: 'Pontic Khaganate',
    counties: [
      { id: 'azov', name: 'Tana (Sea of Azov)', terrain: 'plains', coastal: true, lonLat: [38.25, 47.25], parentSeedId: 'crimea' },
      { id: 'taman', name: 'Tmutarakan (Taman)', terrain: 'coast', coastal: true, lonLat: [37.15, 45.15], parentSeedId: 'crimea' },
    ],
  },
  {
    duchyId: 'duchy_don',
    duchyName: 'Duchy of Sarkel & Donets',
    deJureKingdomId: 'king_cumania',
    deJureKingdom: 'Kingdom of Cumania',
    deJureEmpireId: 'emp_tartaria',
    deJureEmpireName: 'Pontic Khaganate',
    counties: [
      { id: 'pontic_steppe', name: 'Sarkel (Don Steppe)', terrain: 'plains', coastal: false, lonLat: [41.25, 47.55] },
      { id: 'donets', name: 'Donets (Sharukan)', terrain: 'plains', coastal: false, lonLat: [36.85, 49.45], parentSeedId: 'pontic_steppe' },
    ],
  },
  {
    duchyId: 'duchy_itil',
    duchyName: 'Duchy of Lower Volga & Itil',
    deJureKingdomId: 'king_cumania',
    deJureKingdom: 'Kingdom of Cumania',
    deJureEmpireId: 'emp_tartaria',
    deJureEmpireName: 'Pontic Khaganate',
    counties: [
      { id: 'sarkel_east', name: 'Tsaritsyn (Volga Bend)', terrain: 'plains', coastal: false, lonLat: [44.65, 48.95], parentSeedId: 'pontic_steppe' },
      { id: 'astrakhan', name: 'Itil (Astrakhan)', terrain: 'plains', coastal: true, lonLat: [47.85, 46.35], parentSeedId: 'pontic_steppe' },
    ],
  },

  // ======================== BALKANS & GREECE ========================
  {
    duchyId: 'duchy_illyria',
    duchyName: 'Duchy of Croatia & Dalmatia',
    deJureKingdomId: 'king_croatia',
    deJureKingdom: 'Kingdom of Croatia & Serbia',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'croatia', name: 'Zadar (Croatia)', terrain: 'hills', coastal: true, lonLat: [15.85, 44.35] },
      { id: 'ragusa', name: 'Ragusa (Dalmatia)', terrain: 'coast', coastal: true, lonLat: [18.12, 42.65], parentSeedId: 'croatia' },
    ],
  },
  {
    duchyId: 'duchy_serbia',
    duchyName: 'Duchy of Serbia & Bosnia',
    deJureKingdomId: 'king_croatia',
    deJureKingdom: 'Kingdom of Croatia & Serbia',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'serbia', name: 'Rashka (Serbia)', terrain: 'mountains', coastal: false, lonLat: [20.65, 43.35] },
      { id: 'bosna', name: 'Bosna (Vrhbosna)', terrain: 'mountains', coastal: false, lonLat: [18.38, 44.05], parentSeedId: 'serbia' },
    ],
  },
  {
    duchyId: 'duchy_thrace',
    duchyName: 'Duchy of Thrace',
    deJureKingdomId: 'king_thrace',
    deJureKingdom: 'Kingdom of Thrace & Bulgaria',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'thracia', name: 'Constantinople', terrain: 'plains', coastal: true, lonLat: [28.75, 41.05] },
      { id: 'adrianople', name: 'Adrianople (Philippopolis)', terrain: 'plains', coastal: false, lonLat: [26.35, 41.72], parentSeedId: 'thracia' },
    ],
  },
  {
    duchyId: 'duchy_bulgaria',
    duchyName: 'Duchy of Moesia & Tarnovo',
    deJureKingdomId: 'king_thrace',
    deJureKingdom: 'Kingdom of Thrace & Bulgaria',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'bulgaria', name: 'Tarnovo (Moesia)', terrain: 'hills', coastal: false, lonLat: [25.63, 43.08] },
      { id: 'varna', name: 'Varna (Dobruja)', terrain: 'coast', coastal: true, lonLat: [27.92, 43.22], parentSeedId: 'bulgaria' },
    ],
  },
  {
    duchyId: 'duchy_macedonia',
    duchyName: 'Duchy of Macedonia & Epirus',
    deJureKingdomId: 'king_greece',
    deJureKingdom: 'Kingdom of Hellas',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'thessalonica', name: 'Thessalonica', terrain: 'hills', coastal: true, lonLat: [22.95, 40.64] },
      { id: 'epirus', name: 'Ioannina (Epirus)', terrain: 'mountains', coastal: true, lonLat: [20.65, 39.75], parentSeedId: 'thessalonica' },
    ],
  },
  {
    duchyId: 'duchy_achaea',
    duchyName: 'Duchy of Athens & Morea',
    deJureKingdomId: 'king_greece',
    deJureKingdom: 'Kingdom of Hellas',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'athens', name: 'Athens (Hellas)', terrain: 'hills', coastal: true, lonLat: [23.45, 38.25] },
      { id: 'corinth', name: 'Corinth (Morea)', terrain: 'mountains', coastal: true, lonLat: [22.15, 37.35], parentSeedId: 'athens' },
      { id: 'crete', name: 'Candia (Crete)', terrain: 'mountains', coastal: true, lonLat: [25.13, 35.32], parentSeedId: 'athens' },
    ],
  },

  // ======================== NORTH AFRICA ========================
  {
    duchyId: 'duchy_maghreb',
    duchyName: 'Duchy of Fez & Marrakech',
    deJureKingdomId: 'king_maghreb',
    deJureKingdom: 'Kingdom of Maghreb',
    deJureEmpireId: 'emp_maghreb',
    deJureEmpireName: 'Empire of the Maghreb',
    counties: [
      { id: 'mauretania', name: 'Fez (Maghreb)', terrain: 'hills', coastal: false, lonLat: [-4.95, 34.05] },
      { id: 'marrakech', name: 'Marrakech (Sous)', terrain: 'mountains', coastal: true, lonLat: [-7.98, 31.65], parentSeedId: 'mauretania' },
      { id: 'sijilmasa', name: 'Sijilmasa (Tafilalt)', terrain: 'hills', coastal: false, lonLat: [-3.95, 31.25], parentSeedId: 'mauretania' },
    ],
  },
  {
    duchyId: 'duchy_tlemcen',
    duchyName: 'Duchy of Tlemcen & Tangier',
    deJureKingdomId: 'king_maghreb',
    deJureKingdom: 'Kingdom of Maghreb',
    deJureEmpireId: 'emp_maghreb',
    deJureEmpireName: 'Empire of the Maghreb',
    counties: [
      { id: 'tlemcen', name: 'Tlemcen (Oran)', terrain: 'hills', coastal: true, lonLat: [-1.15, 35.12], parentSeedId: 'mauretania' },
      { id: 'tangier', name: 'Tangier (Ceuta)', terrain: 'coast', coastal: true, lonLat: [-5.85, 35.75], parentSeedId: 'mauretania' },
    ],
  },
  {
    duchyId: 'duchy_ifriqiya',
    duchyName: 'Duchy of Carthage & Kairouan',
    deJureKingdomId: 'king_africa',
    deJureKingdom: 'Kingdom of Africa (Ifriqiya)',
    deJureEmpireId: 'emp_maghreb',
    deJureEmpireName: 'Empire of the Maghreb',
    counties: [
      { id: 'tunis', name: 'Tunis (Carthage)', terrain: 'plains', coastal: true, lonLat: [10.05, 36.65] },
      { id: 'kairouan', name: 'Kairouan (Mahdia)', terrain: 'plains', coastal: true, lonLat: [9.95, 35.25], parentSeedId: 'tunis' },
    ],
  },
  {
    duchyId: 'duchy_kabylia',
    duchyName: 'Duchy of Algiers & Kabylia',
    deJureKingdomId: 'king_africa',
    deJureKingdom: 'Kingdom of Africa (Ifriqiya)',
    deJureEmpireId: 'emp_maghreb',
    deJureEmpireName: 'Empire of the Maghreb',
    counties: [
      { id: 'algiers', name: 'Algiers (Mitidja)', terrain: 'hills', coastal: true, lonLat: [3.05, 36.45] },
      { id: 'bejaia', name: 'Béjaïa (Constantine)', terrain: 'hills', coastal: true, lonLat: [6.55, 36.45], parentSeedId: 'algiers' },
    ],
  },
  {
    duchyId: 'duchy_tripolitania',
    duchyName: 'Duchy of Tripolitania & Gabès',
    deJureKingdomId: 'king_africa',
    deJureKingdom: 'Kingdom of Africa (Ifriqiya)',
    deJureEmpireId: 'emp_maghreb',
    deJureEmpireName: 'Empire of the Maghreb',
    counties: [
      { id: 'tripolitania', name: 'Tripoli (Leptis)', terrain: 'plains', coastal: true, lonLat: [13.25, 32.55] },
      { id: 'gabes', name: 'Gabès (Djerba)', terrain: 'coast', coastal: true, lonLat: [10.15, 33.65], parentSeedId: 'tripolitania' },
      { id: 'sirte', name: 'Sirte (Misrata)', terrain: 'plains', coastal: true, lonLat: [16.95, 31.35], parentSeedId: 'tripolitania' },
    ],
  },

  // ======================== EGYPT, LEVANT & ANATOLIA ========================
  {
    duchyId: 'duchy_delta',
    duchyName: 'Duchy of Alexandria & Delta',
    deJureKingdomId: 'king_egypt',
    deJureKingdom: 'Kingdom of Egypt',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'alexandria', name: 'Alexandria', terrain: 'plains', coastal: true, lonLat: [29.65, 30.92] },
      { id: 'damietta', name: 'Damietta (Pelusium)', terrain: 'coast', coastal: true, lonLat: [31.85, 31.12], parentSeedId: 'alexandria' },
    ],
  },
  {
    duchyId: 'duchy_egypt',
    duchyName: 'Duchy of Cairo & Upper Egypt',
    deJureKingdomId: 'king_egypt',
    deJureKingdom: 'Kingdom of Egypt',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'cairo', name: 'Cairo (Memphis)', terrain: 'plains', coastal: false, lonLat: [31.25, 29.85] },
      { id: 'thebes_aswan', name: 'Asyut & Thebes', terrain: 'plains', coastal: false, lonLat: [31.65, 26.55], parentSeedId: 'cairo' },
    ],
  },
  {
    duchyId: 'duchy_cyrenaica',
    duchyName: 'Duchy of Cyrenaica (Pentapolis)',
    deJureKingdomId: 'king_egypt',
    deJureKingdom: 'Kingdom of Egypt',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'cyrenaica', name: 'Barqa (Cyrenaica)', terrain: 'hills', coastal: true, lonLat: [20.65, 32.15] },
      { id: 'tobruk', name: 'Darnah (Tobruk)', terrain: 'coast', coastal: true, lonLat: [24.25, 31.85], parentSeedId: 'cyrenaica' },
    ],
  },
  {
    duchyId: 'duchy_palestine',
    duchyName: 'Duchy of Palestine',
    deJureKingdomId: 'king_jerusalem',
    deJureKingdom: 'Kingdom of Jerusalem',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'jerusalem', name: 'Jerusalem', terrain: 'hills', coastal: false, lonLat: [35.35, 31.65] },
      { id: 'ascalon', name: 'Gaza (Ascalon)', terrain: 'plains', coastal: true, lonLat: [34.28, 31.32], parentSeedId: 'jerusalem' },
    ],
  },
  {
    duchyId: 'duchy_galilee',
    duchyName: 'Duchy of Galilee & Samaria',
    deJureKingdomId: 'king_jerusalem',
    deJureKingdom: 'Kingdom of Jerusalem',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'acre', name: 'Acre (Galilee)', terrain: 'coast', coastal: true, lonLat: [35.15, 33.15], parentSeedId: 'jerusalem' },
      { id: 'nablus', name: 'Nablus (Samaria)', terrain: 'hills', coastal: false, lonLat: [35.35, 32.35], parentSeedId: 'jerusalem' },
    ],
  },
  {
    duchyId: 'duchy_oultrejourdain',
    duchyName: 'Duchy of Oultrejourdain',
    deJureKingdomId: 'king_jerusalem',
    deJureKingdom: 'Kingdom of Jerusalem',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'petra_arabia', name: 'Karak (Petra)', terrain: 'hills', coastal: false, lonLat: [35.95, 30.85] },
      { id: 'aqaba', name: 'Ayla (Aqaba)', terrain: 'coast', coastal: true, lonLat: [35.05, 29.45], parentSeedId: 'petra_arabia' },
    ],
  },
  {
    duchyId: 'duchy_syria',
    duchyName: 'Duchy of Damascus',
    deJureKingdomId: 'king_syria',
    deJureKingdom: 'Kingdom of Syria',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'damascus', name: 'Damascus', terrain: 'plains', coastal: false, lonLat: [36.32, 33.52] },
      { id: 'aleppo', name: 'Aleppo (Hama)', terrain: 'plains', coastal: false, lonLat: [37.16, 36.18], parentSeedId: 'antioch' },
    ],
  },
  {
    duchyId: 'duchy_antioch',
    duchyName: 'Duchy of Antioch & Edessa',
    deJureKingdomId: 'king_syria',
    deJureKingdom: 'Kingdom of Syria',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'antioch', name: 'Antioch', terrain: 'hills', coastal: true, lonLat: [36.16, 36.22] },
      { id: 'edessa', name: 'Edessa (Cilicia)', terrain: 'hills', coastal: false, lonLat: [38.78, 37.15], parentSeedId: 'antioch' },
    ],
  },
  {
    duchyId: 'duchy_western_anatolia',
    duchyName: 'Duchy of Nicaea & Ionia',
    deJureKingdomId: 'king_anatolia',
    deJureKingdom: 'Kingdom of Anatolia',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'nicaea', name: 'Nicaea (Bithynia)', terrain: 'hills', coastal: true, lonLat: [29.72, 40.38] },
      { id: 'ionia', name: 'Smyrna (Ionia)', terrain: 'hills', coastal: true, lonLat: [27.35, 38.42] },
      { id: 'attaleia', name: 'Attaleia (Pamphylia)', terrain: 'mountains', coastal: true, lonLat: [30.72, 36.92], parentSeedId: 'ionia' },
      { id: 'rhodes', name: 'Rhodes (Dodecanese)', terrain: 'coast', coastal: true, lonLat: [28.15, 36.35], parentSeedId: 'ionia' },
    ],
  },
  {
    duchyId: 'duchy_anatolikon',
    duchyName: 'Duchy of Iconium & Trebizond',
    deJureKingdomId: 'king_anatolia',
    deJureKingdom: 'Kingdom of Anatolia',
    deJureEmpireId: 'emp_byzantium',
    deJureEmpireName: 'Eastern Roman Empire',
    counties: [
      { id: 'anatolia_ancyra', name: 'Iconium & Ancyra', terrain: 'hills', coastal: false, lonLat: [32.85, 39.25] },
      { id: 'trebizond', name: 'Trebizond (Chaldia)', terrain: 'mountains', coastal: true, lonLat: [39.72, 40.85] },
      { id: 'caesarea', name: 'Caesarea (Cappadocia)', terrain: 'hills', coastal: false, lonLat: [35.48, 38.72], parentSeedId: 'anatolia_ancyra' },
      { id: 'sinope', name: 'Sinope (Paphlagonia)', terrain: 'hills', coastal: true, lonLat: [35.15, 41.75], parentSeedId: 'trebizond' },
    ],
  },

  // ======================== CAUCASUS, ARABIA, MESOPOTAMIA & PERSIA ========================
  {
    duchyId: 'duchy_georgia',
    duchyName: 'Duchy of Kartli & Kakheti',
    deJureKingdomId: 'king_georgia',
    deJureKingdom: 'Kingdom of Georgia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'georgia', name: 'Tbilisi (Georgia)', terrain: 'mountains', coastal: false, lonLat: [44.82, 41.72] },
      { id: 'kartli', name: 'Telavi (Kakheti)', terrain: 'mountains', coastal: false, lonLat: [46.05, 42.15], parentSeedId: 'georgia' },
    ],
  },
  {
    duchyId: 'duchy_abkhazia',
    duchyName: 'Duchy of Abkhazia & Tao',
    deJureKingdomId: 'king_georgia',
    deJureKingdom: 'Kingdom of Georgia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'abkhazia', name: 'Kutaisi (Abkhazia)', terrain: 'mountains', coastal: true, lonLat: [42.15, 42.45], parentSeedId: 'georgia' },
      { id: 'batumi', name: 'Batumi (Tao)', terrain: 'mountains', coastal: true, lonLat: [41.75, 41.45], parentSeedId: 'georgia' },
    ],
  },
  {
    duchyId: 'duchy_caucasus',
    duchyName: 'Duchy of Armenia & Vaspurakan',
    deJureKingdomId: 'king_armenia',
    deJureKingdom: 'Kingdom of Armenia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'armenia', name: 'Ani (Armenia)', terrain: 'mountains', coastal: false, lonLat: [43.58, 40.15] },
      { id: 'vaspurakan', name: 'Van (Vaspurakan)', terrain: 'mountains', coastal: false, lonLat: [43.45, 38.45], parentSeedId: 'armenia' },
    ],
  },
  {
    duchyId: 'duchy_shirvan',
    duchyName: 'Duchy of Shirvan & Arran',
    deJureKingdomId: 'king_armenia',
    deJureKingdom: 'Kingdom of Armenia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'shirvan', name: 'Derbent (Shirvan)', terrain: 'hills', coastal: true, lonLat: [48.25, 41.25], parentSeedId: 'armenia' },
      { id: 'ganja', name: 'Ganja (Arran)', terrain: 'hills', coastal: false, lonLat: [46.35, 40.55], parentSeedId: 'armenia' },
    ],
  },
  {
    duchyId: 'duchy_hejaz',
    duchyName: 'Duchy of Mecca & Jeddah',
    deJureKingdomId: 'king_arabia',
    deJureKingdom: 'Kingdom of Hejaz',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'hejaz', name: 'Mecca (Hejaz)', terrain: 'hills', coastal: true, lonLat: [39.82, 21.42] },
      { id: 'jeddah', name: 'Ta’if (Jeddah)', terrain: 'hills', coastal: true, lonLat: [40.85, 21.15], parentSeedId: 'hejaz' },
    ],
  },
  {
    duchyId: 'duchy_medina',
    duchyName: 'Duchy of Medina & Tabuk',
    deJureKingdomId: 'king_arabia',
    deJureKingdom: 'Kingdom of Hejaz',
    deJureEmpireId: 'emp_arabia',
    deJureEmpireName: 'Empire of Egypt & Levant',
    counties: [
      { id: 'medina', name: 'Medina (Yathrib)', terrain: 'plains', coastal: false, lonLat: [39.61, 24.46] },
      { id: 'tabuk', name: 'Tabuk (Yanbu)', terrain: 'hills', coastal: true, lonLat: [37.45, 27.65], parentSeedId: 'medina' },
    ],
  },
  {
    duchyId: 'duchy_baghdad',
    duchyName: 'Duchy of Baghdad & Samarra',
    deJureKingdomId: 'king_mesopotamia',
    deJureKingdom: 'Kingdom of Mesopotamia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'baghdad', name: 'Baghdad (Ctesiphon)', terrain: 'plains', coastal: false, lonLat: [44.36, 33.32] },
      { id: 'tikrit', name: 'Samarra (Tikrit)', terrain: 'plains', coastal: false, lonLat: [43.75, 34.55], parentSeedId: 'baghdad' },
    ],
  },
  {
    duchyId: 'duchy_mosul',
    duchyName: 'Duchy of Mosul & Al-Hirah',
    deJureKingdomId: 'king_mesopotamia',
    deJureKingdom: 'Kingdom of Mesopotamia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'mosul', name: 'Mosul (Assyria)', terrain: 'hills', coastal: false, lonLat: [43.14, 36.34], parentSeedId: 'baghdad' },
      { id: 'al_hirah', name: 'Basra & Kufa', terrain: 'plains', coastal: true, lonLat: [46.45, 30.85] },
    ],
  },
  {
    duchyId: 'duchy_pars',
    duchyName: 'Duchy of Isfahan & Shiraz',
    deJureKingdomId: 'king_persia',
    deJureKingdom: 'Kingdom of Persia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'persia_fars', name: 'Isfahan (Media)', terrain: 'hills', coastal: false, lonLat: [51.67, 32.65] },
      { id: 'shiraz', name: 'Shiraz (Persepolis)', terrain: 'hills', coastal: true, lonLat: [52.53, 29.62], parentSeedId: 'persia_fars' },
    ],
  },
  {
    duchyId: 'duchy_azerbaijan',
    duchyName: 'Duchy of Azerbaijan & Rayy',
    deJureKingdomId: 'king_persia',
    deJureKingdom: 'Kingdom of Persia',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'azerbaijan', name: 'Tabriz (Azerbaijan)', terrain: 'mountains', coastal: false, lonLat: [46.45, 37.95] },
      { id: 'rayy', name: 'Rayy (Hamadan)', terrain: 'mountains', coastal: false, lonLat: [50.45, 35.45], parentSeedId: 'azerbaijan' },
    ],
  },
  {
    duchyId: 'duchy_khorasan',
    duchyName: 'Duchy of Khorasan & Tabaristan',
    deJureKingdomId: 'king_khorasan',
    deJureKingdom: 'Kingdom of Khorasan',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'khorasan', name: 'Nishapur (Tus)', terrain: 'hills', coastal: false, lonLat: [58.35, 36.22] },
      { id: 'balkh', name: 'Damghan (Tabaristan)', terrain: 'mountains', coastal: true, lonLat: [54.35, 36.45], parentSeedId: 'khorasan' },
    ],
  },
  {
    duchyId: 'duchy_merv',
    duchyName: 'Duchy of Merv & Herat',
    deJureKingdomId: 'king_khorasan',
    deJureKingdom: 'Kingdom of Khorasan',
    deJureEmpireId: 'emp_persia',
    deJureEmpireName: 'Empire of Persia',
    counties: [
      { id: 'merv', name: 'Merv (Margiana)', terrain: 'plains', coastal: false, lonLat: [61.85, 37.55] },
      { id: 'herat', name: 'Herat (Aria)', terrain: 'hills', coastal: false, lonLat: [61.25, 34.35], parentSeedId: 'merv' },
    ],
  },
];

// Explicit Maritime Straits & Mountain Pass Links connecting islands/straits cleanly
const MARITIME_STRAIT_LINKS: [string, string][] = [
  // British Isles <-> Continent & Ireland <-> Scotland/Wales
  ['hibernia', 'wales'],
  ['ulster', 'strathclyde'],
  ['ulster', 'caledonia'],
  ['munster', 'deheubarth'],
  ['exeter', 'brittany'],
  ['winchester', 'caen'],
  ['winchester', 'avranches'],
  ['kent', 'normandy'],
  ['kent', 'artois'],
  ['wessex_london', 'flanders'],
  ['east_anglia', 'holland'],
  ['east_anglia', 'flanders'],
  ['northumbria', 'denmark'],
  ['northumbria', 'jutland'],
  ['caledonia', 'bergen'],
  ['moray', 'bergen'],
  // Scandinavia & Baltic
  ['denmark', 'skane'],
  ['denmark', 'holstein'],
  ['denmark', 'norway'],
  ['norway', 'skane'],
  ['gotland', 'pomerelia'],
  ['gotland', 'gotaland'],
  ['gotland', 'sweden'],
  // Mediterranean & Aegean Crossings
  ['granada', 'tlemcen'],
  ['sevilla', 'mauretania'],
  ['valencia', 'aragon_barcelona'],
  ['sardinia', 'roma'],
  ['sardinia', 'genoa'],
  ['sardinia', 'tunis'],
  ['sicilia', 'tunis'],
  ['sicilia', 'calabria'],
  ['apulia', 'croatia'],
  ['apulia', 'thessalonica'],
  ['apulia', 'corinth'],
  ['thracia', 'nicaea'],
  ['athens', 'ionia'],
  ['corinth', 'crete'],
  ['crete', 'rhodes'],
  ['crete', 'alexandria'],
  ['rhodes', 'attaleia'],
  ['rhodes', 'ionia'],
  ['attaleia', 'antioch'],
  ['crimea', 'trebizond'],
  ['crimea', 'sinope'],
  // Desert & Mountain Oasis Corridors
  ['tripolitania', 'cyrenaica'],
  ['cyrenaica', 'alexandria'],
  ['thebes_aswan', 'hejaz'],
  ['tabuk', 'petra_arabia'],
  ['shiraz', 'al_hirah'],
  ['balkh', 'merv'],
];

// Same projection as RealmMap so Voronoi neighbor inference matches visual borders 1:1
const mapProj = createAtlasProjection();

interface Vec2 {
  x: number;
  y: number;
}

function clipHalfPlane(poly: Vec2[], a: Vec2, b: Vec2): Vec2[] {
  // Keep points p where (p - mid) . (b - a) <= 0
  const mx = (a.x + b.x) * 0.5;
  const my = (a.y + b.y) * 0.5;
  const nx = b.x - a.x;
  const ny = b.y - a.y;
  const out: Vec2[] = [];
  if (poly.length === 0) return out;

  const evalFn = (p: Vec2) => (p.x - mx) * nx + (p.y - my) * ny;
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const nxt = poly[(i + 1) % poly.length];
    const dc = evalFn(cur);
    const dn = evalFn(nxt);
    if (dc <= 0) {
      out.push(cur);
      if (dn > 0) {
        const t = dc / (dc - dn);
        out.push({ x: cur.x + t * (nxt.x - cur.x), y: cur.y + t * (nxt.y - cur.y) });
      }
    } else if (dn <= 0) {
      const t = dc / (dc - dn);
      out.push({ x: cur.x + t * (nxt.x - cur.x), y: cur.y + t * (nxt.y - cur.y) });
    }
  }
  return out;
}

function computeAllTemplates(): GeoProvinceTemplate[] {
  const flat: GeoProvinceTemplate[] = [];
  const seeds: Record<string, Vec2> = {};
  const duchyById: Record<string, string> = {};

  for (const g of DUCHY_GROUPS) {
    for (const c of g.counties) {
      const projected = mapProj(c.lonLat) || [485, 310];
      seeds[c.id] = { x: projected[0], y: projected[1] };
      duchyById[c.id] = g.duchyId;
      const [lon, lat] = c.lonLat;
      flat.push({
        id: c.id,
        duchyId: g.duchyId,
        duchyName: g.duchyName,
        deJureKingdomId: g.deJureKingdomId,
        deJureKingdom: g.deJureKingdom,
        deJureEmpireId: g.deJureEmpireId,
        deJureEmpireName: g.deJureEmpireName,
        terrain: c.terrain,
        isCoastal: c.coastal,
        // Compact bounding fallback polygon; RealmMap uses full organic Voronoi tessellation
        lonLatPolygon: [
          [lon - 1.2, lat - 0.9],
          [lon + 1.2, lat - 0.9],
          [lon + 1.2, lat + 0.9],
          [lon - 1.2, lat + 0.9],
        ],
        capitalLonLat: c.lonLat,
        neighbors: [],
        defaultName: c.name,
        parentSeedId: c.parentSeedId,
      });
    }
  }

  const neighborSets: Record<string, Set<string>> = {};
  for (const p of flat) neighborSets[p.id] = new Set<string>();

  // Infer exact neighboring land provinces from bounded Voronoi adjacency (excluding wide sea stretches)
  for (let i = 0; i < flat.length; i++) {
    const a = flat[i];
    const sa = seeds[a.id];
    const radius = 125;
    let poly: Vec2[] = [];
    for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2;
      poly.push({ x: sa.x + Math.cos(ang) * radius, y: sa.y + Math.sin(ang) * radius });
    }

    const candidates: { id: string; dist: number }[] = [];
    for (let j = 0; j < flat.length; j++) {
      if (i === j) continue;
      const b = flat[j];
      const sb = seeds[b.id];
      const dist = Math.hypot(sb.x - sa.x, sb.y - sa.y);
      if (dist < radius * 2.1) candidates.push({ id: b.id, dist });
    }
    candidates.sort((x, y) => x.dist - y.dist);

    for (const cand of candidates) {
      poly = clipHalfPlane(poly, sa, seeds[cand.id]);
    }

    // Any candidate seed whose bisector forms a non-trivial edge of A's cell is adjacent
    for (const cand of candidates) {
      if (cand.dist > 135) continue;
      const sb = seeds[cand.id];
      const mx = (sa.x + sb.x) * 0.5;
      const my = (sa.y + sb.y) * 0.5;
      const nx = sb.x - sa.x;
      const ny = sb.y - sa.y;
      let sharedCount = 0;
      for (const pt of poly) {
        const d = Math.abs((pt.x - mx) * nx + (pt.y - my) * ny) / Math.hypot(nx, ny);
        if (d < 0.8) sharedCount++;
      }
      if (sharedCount >= 2) {
        const sameDuchyOrNearby = duchyById[cand.id] === a.duchyId || cand.dist < 76;
        if (sameDuchyOrNearby) {
          neighborSets[a.id].add(cand.id);
          neighborSets[cand.id].add(a.id);
        }
      }
    }
  }

  // Merge explicit maritime straits & mountain passes
  for (const [u, v] of MARITIME_STRAIT_LINKS) {
    if (neighborSets[u] && neighborSets[v]) {
      neighborSets[u].add(v);
      neighborSets[v].add(u);
    }
  }

  for (const p of flat) {
    p.neighbors = Array.from(neighborSets[p.id]);
  }
  return flat;
}

export const GEO_PROVINCES: GeoProvinceTemplate[] = computeAllTemplates();
