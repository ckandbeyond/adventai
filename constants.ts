import { DayData, ThemeConfig } from './types';

export const INITIAL_THEME: ThemeConfig = {
  name: 'Default Cozy',
  title: 'Advent Calendar',
  primaryColor: '#e11d48', // Rose-600
  secondaryColor: '#f43f5e', // Rose-500
  textColor: '#ffffff',
  fontFamily: 'serif',
  backgroundImageUrl: 'https://images.unsplash.com/photo-1576919228236-a097c32a5cd4?q=80&w=2787&auto=format&fit=crop',
  backgroundOverlayOpacity: 0.5,
};

export const generateInitialDays = (): DayData[] => {
  return Array.from({ length: 24 }, (_, i) => ({
    id: i + 1,
    isOpen: false,
    contentType: 'free',
    title: '',
    description: '',
    link: '',
    bannerUrl: '',
  }));
};