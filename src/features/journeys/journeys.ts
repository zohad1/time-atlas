export interface Stop {
  year: number;
  title: string;
  text: string;
  center: [lng: number, lat: number];
  zoom: number;
  /** Polity id to highlight. Checked against the dataset in the tests. */
  state?: string;
}

export interface Journey {
  id: string;
  title: string;
  stops: Stop[];
}

export const JOURNEYS: Journey[] = [
  {
    id: 'indus',
    title: 'Masters of the Indus',
    stops: [
      {
        year: -2200,
        title: 'Cities without known kings',
        text: 'Mohenjo-daro and Harappa have straight streets and covered drains. Nobody has read their script, and no building has been proven to be a palace.',
        center: [71, 28],
        zoom: 3.6,
        state: 'indus-valley-civilization',
      },
      {
        year: -480,
        title: 'Persia reaches the river',
        text: 'Under Darius I the Indus valley became a province of an empire that also touched the Aegean Sea.',
        center: [55, 32],
        zoom: 2.7,
        state: 'achaemenid-empire',
      },
      {
        year: -250,
        title: 'Ashoka’s words in stone',
        text: 'Ashoka had messages about right conduct carved on rocks and pillars across the subcontinent. Many can still be read today.',
        center: [78, 24],
        zoom: 3,
        state: 'maurya-empire',
      },
      {
        year: 150,
        title: 'The Kushan crossroads',
        text: 'The Kushans held the passes between India and Central Asia. In Gandhara, sculptors carved the Buddha in a style that borrows from Greece and Rome.',
        center: [72, 33],
        zoom: 3.3,
        state: 'kushan-empire',
      },
      {
        year: 1700,
        title: 'The Mughal peak',
        text: 'Under Aurangzeb the Mughal Empire covered nearly the whole subcontinent. It began to break apart soon after his death in 1707.',
        center: [77, 24],
        zoom: 3.1,
        state: 'mughal-empire',
      },
      {
        year: 1835,
        title: 'Ranjit Singh’s Lahore',
        text: 'The Sikh Empire ruled Punjab from Lahore. Ten years after Ranjit Singh died in 1839, the East India Company had annexed it.',
        center: [73, 32],
        zoom: 4,
        state: 'sikh-empire',
      },
      {
        year: 1948,
        title: 'Two new countries',
        text: 'Partition in August 1947 divided British India. Millions of people crossed the new borders in both directions.',
        center: [76, 26],
        zoom: 3,
        state: 'islamic-republic-of-pakistan',
      },
    ],
  },
  {
    id: 'rome',
    title: 'Rome, from city to memory',
    stops: [
      {
        year: -300,
        title: 'One power among many',
        text: 'Rome was still fighting its neighbours in Italy. Carthage was the great power of the western Mediterranean.',
        center: [12, 41],
        zoom: 4,
        state: 'roman-republic',
      },
      {
        year: -100,
        title: 'Masters of the sea',
        text: 'Rome destroyed Carthage and Corinth in the same year, 146 BCE. A republic built for one city now ran provinces overseas.',
        center: [14, 40],
        zoom: 3.2,
        state: 'roman-republic',
      },
      {
        year: 117,
        title: 'As large as it gets',
        text: 'At the death of Trajan the empire ran from Britain to Mesopotamia. His successor Hadrian gave up part of the east almost at once.',
        center: [20, 40],
        zoom: 2.7,
        state: 'roman-empire',
      },
      {
        year: 400,
        title: 'Two courts',
        text: 'After 395 the empire was never again ruled by one person. The richer eastern half was run from Constantinople.',
        center: [20, 40],
        zoom: 2.7,
      },
      {
        year: 1000,
        title: 'The Romans of the east',
        text: 'We call them Byzantines. They called themselves Romans, and their empire outlived the western one by almost a thousand years.',
        center: [30, 40],
        zoom: 3.3,
        state: 'byzantine-empire',
      },
      {
        year: 1453,
        title: 'The last day',
        text: 'Ottoman cannon broke the walls of Constantinople on 29 May 1453. Mehmed II took the title Caesar of Rome.',
        center: [30, 40],
        zoom: 3.5,
        state: 'ottoman-empire',
      },
    ],
  },
  {
    id: 'mongols',
    title: 'The Mongol century',
    stops: [
      {
        year: 1200,
        title: 'Before the storm',
        text: 'The steppe north of China was divided between rival peoples. In 1206 one leader united them and was named Genghis Khan.',
        center: [100, 42],
        zoom: 2.6,
      },
      {
        year: 1227,
        title: 'One lifetime',
        text: 'When Genghis Khan died, his armies had already reached the Caspian Sea.',
        center: [90, 43],
        zoom: 2.4,
        state: 'mongol-empire',
      },
      {
        year: 1279,
        title: 'From Korea to Hungary’s edge',
        text: 'Kublai Khan completed the conquest of Song China in 1279. By then the empire’s four parts already followed their own rulers.',
        center: [85, 45],
        zoom: 1.8,
        state: 'mongol-empire',
      },
      {
        year: 1330,
        title: 'Four heirs',
        text: 'The Yuan in China, the Golden Horde in the north, the Chagatai in Central Asia and the Ilkhanate in Persia traded, married and fought.',
        center: [85, 45],
        zoom: 1.8,
      },
      {
        year: 1405,
        title: 'Timur’s echo',
        text: 'Timur claimed the Mongol legacy and built Samarkand with the craftsmen he captured. He died in 1405 on the way to invade China.',
        center: [62, 36],
        zoom: 2.8,
        state: 'timurid-empire',
      },
    ],
  },
  {
    id: 'colonies',
    title: 'The world divided',
    stops: [
      {
        year: 1500,
        title: 'First landfalls',
        text: 'Columbus had crossed the Atlantic eight years earlier. The Aztec and Inca empires had not yet met the Spanish.',
        center: [-65, 10],
        zoom: 1.7,
      },
      {
        year: 1650,
        title: 'Silver and sugar',
        text: 'Spain and Portugal ruled much of the Americas. Mines and plantations ran on forced Indigenous labour and on enslaved Africans.',
        center: [-60, 0],
        zoom: 1.7,
        state: 'spanish-empire',
      },
      {
        year: 1830,
        title: 'Colonies break away',
        text: 'Within about twenty years, almost all of mainland Latin America became independent.',
        center: [-65, 0],
        zoom: 1.7,
      },
      {
        year: 1880,
        title: 'Before the scramble',
        text: 'Most of Africa was still ruled by Africans. In 1884 European powers met in Berlin to agree on rules for claiming it.',
        center: [18, 5],
        zoom: 2,
      },
      {
        year: 1914,
        title: 'After the scramble',
        text: 'Thirty years later only Ethiopia and Liberia were widely recognised as independent.',
        center: [18, 5],
        zoom: 2,
        state: 'british-empire',
      },
      {
        year: 1970,
        title: 'New flags',
        text: 'Seventeen African countries became independent in 1960 alone. Many kept borders that colonial officials had drawn.',
        center: [18, 5],
        zoom: 2,
      },
    ],
  },
];
