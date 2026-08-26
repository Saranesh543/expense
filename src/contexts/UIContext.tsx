import React, { createContext, useContext, useState } from 'react';

interface UIContextValue {
  isQuickAddVisible: boolean;
  setQuickAddVisible: (visible: boolean) => void;
}

const UIContext = createContext<UIContextValue>({
  isQuickAddVisible: false,
  setQuickAddVisible: () => {},
});

export const useUI = () => useContext(UIContext);

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isQuickAddVisible, setQuickAddVisible] = useState(false);

  return (
    <UIContext.Provider value={{ isQuickAddVisible, setQuickAddVisible }}>
      {children}
    </UIContext.Provider>
  );
};