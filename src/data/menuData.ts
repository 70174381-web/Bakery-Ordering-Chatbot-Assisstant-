import { MenuItemInfo, DailySpecialInfo } from '../types';

export const CURRENT_DAILY_SPECIAL: DailySpecialInfo = {
  id: 'daily-special-peach-pistachio',
  name: 'Pistachio Blossom & Peach Tiramisu Cup',
  category: 'tiramisu cups',
  price: 7.50,
  unit: 'cup',
  description: 'Fresh Sicilian roasted pistachio mascarpone mousse, white peach compote, and espresso ladyfingers.',
  badge: '★ Today\'s Daily Special',
  image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80',
  flavor: 'Pistachio Mascarpone & White Peach Compote',
};

export const MENU_ITEMS: MenuItemInfo[] = [
  {
    id: 'cupcakes',
    name: 'Gourmet Cupcakes',
    category: 'cupcakes',
    price: 4.00,
    unit: 'each ($22 for 6)',
    description: 'Soft, moist sponge topped with light whipped buttercream frosting.',
    popularFlavors: ['Vanilla Bean', 'Triple Chocolate', 'Red Velvet', 'Salted Caramel'],
    image: 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=600&q=80',
    badge: 'Best Seller 🧁',
    icon: '🧁'
  },
  {
    id: 'cookies',
    name: 'Artisanal Cookies',
    category: 'cookies',
    price: 3.00,
    unit: 'each ($16 for 6)',
    description: 'Thick, chewy cookies baked fresh daily with premium European butter.',
    popularFlavors: ['Choc Chip', 'Snickerdoodle', 'Nutella Stuffed', 'White Choc Macadamia'],
    image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=600&q=80',
    badge: 'Fresh Baked 🍪',
    icon: '🍪'
  },
  {
    id: 'brownies',
    name: 'Fudge Brownies',
    category: 'brownies',
    price: 3.50,
    unit: 'each',
    description: 'Rich, dense, crackly top fudge brownies made with 70% dark chocolate.',
    popularFlavors: ['Fudge Dark Choc', 'Espresso Walnut', 'Salted Caramel Blondie'],
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80',
    badge: 'Decadent 🍫',
    icon: '🍫'
  },
  {
    id: 'cakes',
    name: 'Celebration Cakes',
    category: 'cakes',
    price: 35.00,
    unit: 'starts at (Mini 6")',
    description: 'Handcrafted custom birthday & celebration layer cakes with exquisite design.',
    popularFlavors: ['Signature Vanilla Strawberry', 'Triple Choc Ganache', 'Matcha Pistachio'],
    image: 'https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&w=600&q=80',
    badge: 'Special Events 🍰',
    icon: '🍰'
  },
  {
    id: 'tiramisu cups',
    name: 'Signature Tiramisu Cups',
    category: 'tiramisu cups',
    price: 6.50,
    unit: 'cup',
    description: 'Velvety Italian mascarpone cream layered with espresso-soaked savoiardi biscuits.',
    popularFlavors: ['Classic Espresso', 'Matchamisu', 'Raspberry Cocoa'],
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80',
    badge: 'Customer Favorite ☕',
    icon: '☕'
  },
  {
    id: 'specialty items',
    name: 'Specialty & Custom Creations',
    category: 'specialty items',
    price: 45.00,
    unit: 'custom quote',
    description: 'Bespoke tiered wedding cakes, seasonal tarts, and custom designer bakes tailored to your vision.',
    popularFlavors: ['Custom Tiered Cake', 'Seasonal Fruit Tart', 'Macaron Tower'],
    image: 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=600&q=80',
    badge: 'Custom Order 🎨',
    icon: '🎨'
  }
];

export const CATEGORY_PRICE_MAP: Record<string, number> = {
  'cupcakes': 4.00,
  'cookies': 3.00,
  'brownies': 3.50,
  'cakes': 35.00,
  'tiramisu cups': 6.50,
  'specialty items': 45.00,
  'specialty': 45.00
};

