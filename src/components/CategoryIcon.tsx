import React from 'react';
import {
  Utensils,
  Car,
  ShoppingBag,
  Film,
  Zap,
  HeartPulse,
  ShoppingCart,
  Repeat,
  GraduationCap,
  Sparkles,
  Plane,
  Home,
  Coffee,
  Smartphone,
  Gift,
  HelpCircle
} from 'lucide-react';

interface Props {
  iconName: string;
  className?: string;
  size?: number;
  color?: string;
}

export const CategoryIcon: React.FC<Props> = ({ iconName, className = '', size = 18, color }) => {
  const normalized = iconName?.toLowerCase() || '';

  const getIcon = () => {
    switch (normalized) {
      case 'utensils':
      case 'fast-food':
      case 'food':
      case 'food & dining':
        return <Utensils size={size} color={color} className={className} />;
      case 'car':
      case 'transport':
      case 'auto':
        return <Car size={size} color={color} className={className} />;
      case 'shoppingbag':
      case 'bag':
      case 'shopping':
        return <ShoppingBag size={size} color={color} className={className} />;
      case 'film':
      case 'movie':
      case 'entertainment':
        return <Film size={size} color={color} className={className} />;
      case 'zap':
      case 'bulb':
      case 'utilities':
      case 'bills':
        return <Zap size={size} color={color} className={className} />;
      case 'heartpulse':
      case 'fitness':
      case 'health':
      case 'medical':
        return <HeartPulse size={size} color={color} className={className} />;
      case 'shoppingcart':
      case 'cart':
      case 'groceries':
        return <ShoppingCart size={size} color={color} className={className} />;
      case 'repeat':
      case 'subscriptions':
        return <Repeat size={size} color={color} className={className} />;
      case 'graduationcap':
      case 'school':
      case 'education':
        return <GraduationCap size={size} color={color} className={className} />;
      case 'sparkles':
      case 'star':
      case 'personal':
        return <Sparkles size={size} color={color} className={className} />;
      case 'plane':
      case 'travel':
        return <Plane size={size} color={color} className={className} />;
      case 'home':
      case 'rent':
        return <Home size={size} color={color} className={className} />;
      case 'coffee':
      case 'cafe':
        return <Coffee size={size} color={color} className={className} />;
      case 'smartphone':
      case 'phone':
      case 'recharge':
        return <Smartphone size={size} color={color} className={className} />;
      case 'gift':
        return <Gift size={size} color={color} className={className} />;
      default:
        return <HelpCircle size={size} color={color} className={className} />;
    }
  };

  return <>{getIcon()}</>;
};

export const AVAILABLE_ICONS = [
  'Utensils',
  'Car',
  'ShoppingBag',
  'Film',
  'Zap',
  'HeartPulse',
  'ShoppingCart',
  'Repeat',
  'GraduationCap',
  'Sparkles',
  'Plane',
  'Home',
  'Coffee',
  'Smartphone',
  'Gift'
];
