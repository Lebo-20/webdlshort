import { useNavigate } from 'react-router-dom';
import Header from '../components/layout/Header';
import Button from '../components/common/Button';
import '../styles/global.css';

const NotFoundPage = () => {
  const navigate = useNavigate();
  return (
    <div className="not-found-page">
      <Header />
      <main className="content" style={{ paddingTop: '150px', textAlign: 'center', maxWidth: '600px', margin: '0 auto', paddingLeft: '20px', paddingRight: '20px' }}>
        <h1 style={{ fontSize: '5rem', color: 'var(--primary)', fontWeight: '900', marginBottom: '10px' }}>404</h1>
        <h2 style={{ fontSize: '2rem', marginBottom: '20px' }}>Halaman Tidak Ditemukan</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '30px', fontSize: '1.1rem' }}>
          Maaf, halaman yang Anda cari tidak ada atau telah dipindahkan.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button onClick={() => navigate('/')}>
            Kembali ke Beranda
          </Button>
        </div>
      </main>
    </div>
  );
};

export default NotFoundPage;
