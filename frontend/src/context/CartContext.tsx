import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

interface CartTier {
  id: string;
  name: string;
  price: number;
  creatorName: string;
  creatorId: string;
}

interface CartContextType {
  items: CartTier[];
  addToCart: (tier: CartTier) => void;
  removeFromCart: (tierId: string) => void;
  clearCart: () => void;
  isInCart: (tierId: string) => boolean;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_KEY = "craftfund_cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartTier[]>(() => {
    try {
      const stored = localStorage.getItem(CART_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addToCart = (tier: CartTier) => {
    setItems((prev) => {
      if (prev.find((t) => t.id === tier.id)) return prev;
      return [...prev, tier];
    });
  };

  const removeFromCart = (tierId: string) => {
    setItems((prev) => prev.filter((t) => t.id !== tierId));
  };

  const clearCart = () => setItems([]);

  const isInCart = (tierId: string) => items.some((t) => t.id === tierId);

  const total = items.reduce((sum, t) => sum + t.price, 0);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, clearCart, isInCart, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}