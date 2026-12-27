import { createContext, useContext, useState } from 'react';

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const [slugs, setSlugs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('openshelf_compare') || '[]');
    } catch {
      return [];
    }
  });

  const save = (next) => {
    setSlugs(next);
    localStorage.setItem('openshelf_compare', JSON.stringify(next));
  };

  const toggleCompare = (slug) => {
    if (slugs.includes(slug)) {
      save(slugs.filter((s) => s !== slug));
      return false;
    }
    if (slugs.length >= 4) {
      save([...slugs.slice(1), slug]);
      return true;
    }
    save([...slugs, slug]);
    return true;
  };

  const clearCompare = () => save([]);

  return (
    <CompareContext.Provider value={{ slugs, toggleCompare, clearCompare }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
