// Crop catalogue for Verdant Hollow: every crop's economy, seasons and look.
// All names, colours and shapes are original to this game.
export const CROPS = {
  dewmint: {
    id: 'dewmint', name: 'Dewmint', days: 1, seedCost: 2, baseValue: 4,
    favoured: ['spring', 'summer', 'autumn', 'winter'], hardy: true,
    blurb: '1 day · any season',
    leaf: '#2e8b6a', stem: '#3f7a4a', fruit: '#7fe0b2', fruitShape: 'leaf',
    seedColour: '#7fe0b2',
  },
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', days: 2, seedCost: 4, baseValue: 9,
    favoured: ['spring', 'summer'], hardy: false,
    blurb: '2 days · sun lover',
    leaf: '#4c8a3f', stem: '#3f7a4a', fruit: '#ffd94d', fruitShape: 'flower',
    seedColour: '#ffd94d',
  },
  embercarrot: {
    id: 'embercarrot', name: 'Ember Carrot', days: 3, seedCost: 6, baseValue: 15,
    favoured: ['autumn'], hardy: true,
    blurb: '3 days · autumn star',
    leaf: '#5d9b4a', stem: '#3f7a4a', fruit: '#ff7a2e', fruitShape: 'root',
    seedColour: '#ff9a4d',
  },
  starberry: {
    id: 'starberry', name: 'Starberry', days: 3, seedCost: 8, baseValue: 20,
    favoured: ['summer'], hardy: false,
    blurb: '3 days · summer star',
    leaf: '#3f7a4a', stem: '#2f6b3a', fruit: '#ff4d6d', fruitShape: 'berry',
    seedColour: '#ff8fa3',
  },
  moonmelon: {
    id: 'moonmelon', name: 'Moonmelon', days: 4, seedCost: 10, baseValue: 28,
    favoured: ['summer'], hardy: false,
    blurb: '4 days · summer star',
    leaf: '#2f7a5a', stem: '#2f6b3a', fruit: '#bfe8c9', fruitShape: 'melon',
    seedColour: '#cfeeda',
  },
  glowpumpkin: {
    id: 'glowpumpkin', name: 'Glowpumpkin', days: 5, seedCost: 12, baseValue: 40,
    favoured: ['autumn'], hardy: false,
    blurb: '5 days · autumn star',
    leaf: '#3f7a3f', stem: '#2f6b3a', fruit: '#ff8c1a', fruitShape: 'pumpkin',
    seedColour: '#ffb347',
  },
};

export const CROP_IDS = Object.keys(CROPS);

/** The four seasons, in order, with their calendar look. */
export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌸', sky: '#bfe3a8', soil: '#7a5230' },
  { id: 'summer', name: 'Summer', icon: '☀️', sky: '#a8d97a', soil: '#6e4a28' },
  { id: 'autumn', name: 'Autumn', icon: '🍂', sky: '#d9b06a', soil: '#5f3d22' },
  { id: 'winter', name: 'Winter', icon: '❄️', sky: '#cfe0e8', soil: '#6b4a33' },
];

/** Weather kinds: what they do to the garden overnight and how they look. */
export const WEATHER = {
  sunny:    { icon: '☀️', label: 'Sunny',    rain: false, dry: false },
  cloudy:   { icon: '☁️', label: 'Cloudy',   rain: false, dry: false },
  rainy:    { icon: '🌧️', label: 'Rainy',    rain: true,  dry: false },
  heatwave: { icon: '🥵', label: 'Heatwave', rain: false, dry: true  },
};

/** Growth stage names, shown in the plot tooltip text. */
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Blooming', 'Ready to harvest'];

/** A crop can be planted in a season when it is hardy or the season is not winter. */
export function canPlantInSeason(crop, seasonId) {
  if (seasonId === 'winter') return crop.hardy;
  return true;
}

/** A crop is favoured when the current season is in its favoured list. */
export function isFavoured(crop, seasonId) {
  return crop.favoured.includes(seasonId);
}
