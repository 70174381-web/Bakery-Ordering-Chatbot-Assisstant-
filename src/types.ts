export type MenuCategory = 'cupcakes' | 'cookies' | 'brownies' | 'cakes' | 'tiramisu cups' | 'specialty items';

export interface OrderItemCustomization {
  frosting?: string;
  filling?: string;
  toppings?: string;
  generalNotes?: string;
}

export interface OrderItem {
  itemName: MenuCategory | string;
  quantity: number;
  customizations?: string[];
  customizationDetails?: OrderItemCustomization;
}

export interface SpecialtyItemDetail {
  itemName: string;
  quantity: number;
  flavor?: string;
  size?: string;
  decorations?: string;
  designRequests?: string;
}

export interface OrderData {
  customerName: string | null;
  contactInfo: string | null;
  pickupDate: string | null;
  items: OrderItem[];
  specialtyItems?: SpecialtyItemDetail[];
}

export interface BotResponsePayload {
  friendlyReply: string;
  orderData: OrderData;
  isOrderComplete: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  isError?: boolean;
  orderSnapshot?: OrderData;
  isOrderComplete?: boolean;
}

export interface MenuItemInfo {
  id: MenuCategory | string;
  name: string;
  category: MenuCategory | string;
  price: number;
  unit: string;
  description: string;
  popularFlavors: string[];
  image: string;
  badge?: string;
  icon: string;
}

export interface DailySpecialInfo {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  description: string;
  badge: string;
  image: string;
  flavor: string;
}

export interface PastOrder {
  id: string;
  createdAt: string;
  orderData: OrderData;
  totalAmount: number;
  status: 'Pending Pickup' | 'Completed' | 'Preparing';
}

