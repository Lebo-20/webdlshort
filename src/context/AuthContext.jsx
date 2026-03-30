import { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [myList, setMyList] = useState([]);

  useEffect(() => {
    // Check local storage for saved user
    const savedUser = localStorage.getItem('hitv_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    // Check history and my list
    const savedHistory = localStorage.getItem('hitv_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    const savedMyList = localStorage.getItem('hitv_mylist');
    if (savedMyList) setMyList(JSON.parse(savedMyList));

    setLoading(false);
  }, []);

  const login = (email, password) => {
    const randomSuffix = Math.floor(10000000 + Math.random() * 90000000);
    const randomId = Math.floor(1000000000 + Math.random() * 9000000000);
    const userData = {
      email,
      name: `My_${randomSuffix}`,
      id: randomId.toString(),
      avatar: null,
      hiCoin: 0
    };
    setUser(userData);
    localStorage.setItem('hitv_user', JSON.stringify(userData));
    return true;
  };

  const signup = (email, password) => {
    const randomSuffix = Math.floor(10000000 + Math.random() * 90000000);
    const randomId = Math.floor(1000000000 + Math.random() * 9000000000);
    const userData = {
      email,
      name: `My_${randomSuffix}`,
      id: randomId.toString(),
      avatar: null,
      hiCoin: 0
    };
    setUser(userData);
    localStorage.setItem('hitv_user', JSON.stringify(userData));
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('hitv_user');
  };

  const addToHistory = (drama) => {
    if (!drama) return;
    setHistory(prev => {
      // Create a simplified item to save (avoid saving massive objects)
      const item = {
        id: drama.id || drama.dcup || drama.bookId,
        title: drama.name || drama.nseri || drama.title || drama.bookName,
        poster: drama.cover || drama.pday || drama.poster,
        episodes: drama.episode || drama.ewood || drama.chaptersCount,
        platform: drama._platform || 'velolo',
        timestamp: new Date().toISOString()
      };
      
      const filtered = prev.filter(h => (h.id || h.dcup) !== item.id);
      const updated = [item, ...filtered].slice(0, 50);
      localStorage.setItem('hitv_history', JSON.stringify(updated));
      return updated;
    });
  };

  const toggleMyList = (drama) => {
    if (!drama) return;
    setMyList(prev => {
      const dramaId = drama.id || drama.dcup || drama.bookId;
      const exists = prev.find(item => (item.id || item.dcup) === dramaId);
      
      let updated;
      if (exists) {
        updated = prev.filter(item => (item.id || item.dcup) !== dramaId);
      } else {
        const item = {
          id: dramaId,
          title: drama.name || drama.nseri || drama.title || drama.bookName,
          poster: drama.cover || drama.pday || drama.poster,
          episodes: drama.episode || drama.ewood || drama.chaptersCount,
          platform: drama._platform || 'velolo'
        };
        updated = [item, ...prev];
      }
      localStorage.setItem('hitv_mylist', JSON.stringify(updated));
      return updated;
    });
  };

  const isInMyList = (dramaId) => {
    return myList.some(item => (item.id || item.dcup) === dramaId);
  };

  return (
    <AuthContext.Provider value={{ 
      user, login, signup, logout, loading, 
      history, addToHistory, 
      myList, toggleMyList, isInMyList 
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
