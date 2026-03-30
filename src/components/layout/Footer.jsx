import '../../styles/global.css';

const Footer = () => {
  return (
    <footer style={{ padding: '40px 20px', backgroundColor: 'var(--secondary)', borderTop: '1px solid var(--surface-light)', textAlign: 'center' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          &copy; 2026 ShortDrama Platform. All rights reserved.
        </p>
        <div style={{ marginTop: '15px', display: 'flex', justifyContent: 'center', gap: '20px' }}>
          <a href="#" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Tentang Kami</a>
          <a href="#" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Kebijakan Privasi</a>
          <a href="#" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Syarat & Ketentuan</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
