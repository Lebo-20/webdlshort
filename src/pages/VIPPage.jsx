import { useState } from 'react';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import { useVIP } from '../context/VIPContext';
import { useAuth } from '../context/AuthContext';
import { sendTelegramNotification } from '../utils/telegram';
import '../styles/pages/VIPPage.css';

const packages = [
  { id: 1, days: 7, price: 'Rp 7,000' },
  { id: 2, days: 14, price: 'Rp 14,000' },
  { id: 3, days: 30, price: 'Rp 30,000' },
  { id: 4, days: 60, price: 'Rp 60,000' },
  { id: 5, days: 90, price: 'Rp 90,000' },
];

const VIPPage = () => {
  const { isVIP, isPending, setPendingStatus, expiryDate, remainingTime, activateVIP, formatExpiryDate } = useVIP();
  const { user } = useAuth();
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [transactionId, setTransactionId] = useState(null);

  const handlePackageSelect = (pkg) => {
    setSelectedPackage(pkg);
    setShowPayment(true);
  };

  const handleConfirmPayment = async () => {
    if (selectedPackage) {
      // Create a mock transaction ID
      const newTransactionId = Math.floor(Math.random() * 100) + 1;
      setTransactionId(newTransactionId);
      
      // Prepare message as requested by user
      const message = `💳 <b>PEMBAYARAN QRIS BARU #${newTransactionId}</b>\n` +
                      `User: ${user?.name || 'Tamu'}\n` +
                      `Username: @None\n` +
                      `ID: ${user?.id || '0'}\n` +
                      `Paket: ${selectedPackage.days} Hari\n` +
                      `Total: ${selectedPackage.price}\n\n` +
                      `<i>Kelola pembayaran melalui tombol di bawah:</i>`;

      // Inline keyboard markup
      const replyMarkup = {
        inline_keyboard: [
          [
            { text: "✅ TERIMA (ACC)", callback_data: `acc_${newTransactionId}_${selectedPackage.days}` },
            { text: "❌ TOLAK", callback_data: `reject_${newTransactionId}` }
          ]
        ]
      };

      // Send to telegram
      await sendTelegramNotification(message, replyMarkup);

      setPendingStatus(true, newTransactionId, selectedPackage.days);
      setShowPayment(false);
      setSelectedPackage(null);
      alert('Pembayaran Sedang Diverifikasi! Mohon tunggu konfirmasi admin.');
    }
  };

  return (
    <div className="main-content-hitv">
      <Header />
      
      <main className="vip-page-hitv">
        <div className="vip-container fade-up">
          <section className="vip-status-card">
            <h2 className="status-title">💎 Status VIP Anda</h2>
            {isPending ? (
              <div className="pending-section fade-in">
                <div className="status-badge pending">⏳ SEDANG DIVERIFIKASI</div>
                <p className="expiry-info">
                  Pembayaran Anda sedang kami proses. Status VIP akan aktif setelah dikonfirmasi oleh Admin melalui Telegram.
                </p>
                <div className="dev-test-note">
                  <small><i>Client Info: #${transactionId || '24'} ${user?.name || '@None'} (ID: ${user?.id || '5888747846'})</i></small>
                </div>
              </div>
            ) : (
              <>
                <div className={`status-badge ${isVIP ? 'active' : 'inactive'}`}>
                  {isVIP ? '✅ AKTIF' : '❌ TIDAK AKTIF'}
                </div>
                
                {isVIP && (
                  <div className="expiry-info">
                    <p>Berlaku sampai: <strong>{formatExpiryDate(expiryDate)}</strong></p>
                    <p>Sisa: <strong>{remainingTime}</strong></p>
                  </div>
                )}
                
                {!isVIP && (
                  <div className="expiry-info">
                    <p>Nikmati akses tanpa batas ke semua drama premium.</p>
                  </div>
                )}
              </>
            )}
          </section>

          <section className="vip-packages-section">
            <h3 className="section-title">💎 Pilih Paket VIP</h3>
            <p className="price-note">Harga: Rp 1,000/hari. Pilih durasi keanggotaan:</p>
            
            <div className="package-grid">
              {packages.map((pkg) => (
                <button 
                  key={pkg.id} 
                  className="package-item"
                  onClick={() => handlePackageSelect(pkg)}
                >
                  <span className="pkg-days">{pkg.days} Hari</span>
                  <span className="pkg-price">{pkg.price}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>

      {showPayment && (
        <div className="payment-modal-overlay">
          <div className="payment-modal fade-up">
            <button className="close-modal-btn" onClick={() => setShowPayment(false)}>✕</button>
            <h3 className="modal-title">QRIS Pembayaran</h3>
            
            <div className="qris-image-container">
              <img src="/qris_user.png" alt="QRIS" className="qris-image qris-clean" />
            </div>
            
            <div className="payment-instructions">
              <p className="payment-amount">{selectedPackage.price}</p>
              <p>Scan kode di atas menggunakan GoPay, OVO, Dana, atau Mobile Banking.</p>
              <p className="small-text">Pembayaran akan otomatis diverifikasi.</p>
            </div>
            
            <button className="confirm-payment-btn" onClick={handleConfirmPayment}>
              Saya Sudah Membayar
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default VIPPage;
