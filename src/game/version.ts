export interface GameVersionConfig {
  updateName: string;
  version: string;
  buildNumber: string;
  buildDate: string;
  releaseNotes: string[];
}

export const GAME_VERSION: GameVersionConfig = {
  updateName: 'Desert Dreams & Living World',
  version: '0.8.5',
  buildNumber: '#085',
  buildDate: 'December 14, 2026',
  releaseNotes: [
    'Added Shelter 04 Recreation Room with arcade games, radio, and survivor social gatherings.',
    'Added Chapter 2 Desert Civilization fishing, gardening, and community oasis features.',
    'Redesigned main menu with centralized build badge and clickable release notes panel.',
    'Unified inventory, crafting, building, and centralized resource management.',
    'Fully independent Chapter 1 and Chapter 2 save file persistence.',
  ],
};
