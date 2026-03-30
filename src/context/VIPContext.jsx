import { createContext, useState, useContext, useEffect, useRef } from 'react';
import { database } from '../utils/firebase';
import { ref, onValue, set, remove } from 'firebase/database';

const VIPContext = createContext();

export const VIPProvider = ({ children }) => {
  const [isVIP, setIsVIP] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [expiryDate, setExpiryDate] = useState(null);
  const [remainingTime, setRemainingTime] = useState('');
  const [notifications, setNotifications] = useState([]);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    // 1. Check local storage for VIP status and Pending status (ONLY ON MOUNT)
    const savedExpiry = localStorage.getItem('vip_expiry');
    const savedPendingId = localStorage.getItem('vip_pending_id');
    
    if (savedPendingId) {
      setIsPending(true);
      listenToTransaction(savedPendingId);
    }
    if (savedExpiry) {
      const expiry = new Date(savedExpiry);
      const now = new Date();
      if (expiry > now) {
        setIsVIP(true);
        setExpiryDate(expiry);
        updateRemainingTime(expiry);
      } else {
        localStorage.removeItem('vip_expiry');
      }
    }
    const savedNotifs = localStorage.getItem('vip_notifications');
    if (savedNotifs) {
      setNotifications(JSON.parse(savedNotifs));
    }
  }, []);

  useEffect(() => {
    // 2. Update remaining time every minute (When expiryDate exists)
    if (!expiryDate) return;

    // Update remaining time every minute
    const interval = setInterval(() => {
      updateRemainingTime(expiryDate);
    }, 60000);

    return () => clearInterval(interval);
  }, [expiryDate]);

  const updateRemainingTime = (expiry) => {
    const now = new Date();
    const diff = expiry - now;
    
    if (diff <= 0) {
      setIsVIP(false);
      setRemainingTime('');
      localStorage.removeItem('vip_expiry');
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    setRemainingTime(`${days} hari ${hours} jam`);
  };

  const listenToTransaction = (transId) => {
    if (unsubscribeRef.current) unsubscribeRef.current();

    const transRef = ref(database, `transactions/${transId}`);
    unsubscribeRef.current = onValue(transRef, (snapshot) => {
      const data = snapshot.val();
      if (data && data.status === 'approved') {
        const msg = { text: `✅ Pembayaran #${transId} (Paket ${data.days} Hari) DISETUJUI. VIP Anda sekarang aktif!`, time: Date.now() };
        activateVIP(data.days);
        addNotification(msg);
        localStorage.removeItem('vip_pending_id');
        remove(transRef); // Cleanup
        if (unsubscribeRef.current) unsubscribeRef.current();
        console.log('VIP STATUS: Pembayaran dikonfirmasi.');
      } else if (data && data.status === 'rejected') {
        const msg = { text: `❌ Pembayaran #${transId} DITOLAK. Sila hubungi Admin.`, time: Date.now() };
        setIsPending(false);
        addNotification(msg);
        localStorage.removeItem('vip_pending_id');
        remove(transRef); // Cleanup
        if (unsubscribeRef.current) unsubscribeRef.current();
        console.log('VIP STATUS: Pembayaran ditolak.');
      }
    });
  };

  const setPendingStatus = (status, transId = null, days = 0) => {
    setIsPending(status);
    if (status && transId) {
      localStorage.setItem('vip_pending_id', transId);
      // Write to Firebase
      set(ref(database, `transactions/${transId}`), {
        status: 'pending',
        days: days,
        timestamp: Date.now()
      });
      listenToTransaction(transId);
    } else {
      localStorage.removeItem('vip_pending_id');
    }
  };

  const activateVIP = (days) => {
    // Clear pending status if any
    setPendingStatus(false);
    
    const now = new Date();
    const newExpiry = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    
    // If already VIP, add to current expiry
    let finalExpiry = newExpiry;
    if (isVIP && expiryDate) {
      finalExpiry = new Date(expiryDate.getTime() + days * 24 * 60 * 60 * 1000);
    }

    setIsVIP(true);
    setExpiryDate(finalExpiry);
    localStorage.setItem('vip_expiry', finalExpiry.toISOString());
    updateRemainingTime(finalExpiry);
  };

  const formatExpiryDate = (date) => {
    if (!date) return '';
    return date.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const addNotification = (msg) => {
    setNotifications(prev => {
      const updated = [msg, ...prev].slice(0, 10);
      localStorage.setItem('vip_notifications', JSON.stringify(updated));
      return updated;
    });
  };

  const clearNotifications = () => {
    setNotifications([]);
    localStorage.removeItem('vip_notifications');
  };

  return (
    <VIPContext.Provider value={{ isVIP, isPending, setPendingStatus, expiryDate, remainingTime, activateVIP, formatExpiryDate, notifications, clearNotifications }}>
      {children}
    </VIPContext.Provider>
  );
};

export const useVIP = () => useContext(VIPContext);
