import '../../styles/global.css';

const Navbar = () => {
  return (
    <nav className="bottom-navbar glass" style={{ position: 'fixed', bottom: 0, left: 0, width: '100%', height: '60px', display: 'flex', justifyContent: 'space-around', alignItems: 'center', zIndex: 100, borderTop: '1px solid var(--glass-border)' }}>
      <div className="nav-item-mobile clickable" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '20px', height: '20px' }}><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
        <span style={{ fontSize: '0.7rem', fontWeight: '600' }}>Home</span>
      </div>
      <div className="nav-item-mobile clickable" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', opacity: 0.6 }}>
        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '20px', height: '20px' }}><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
        <span style={{ fontSize: '0.7rem', fontWeight: '600' }}>Search</span>
      </div>
      <div className="nav-item-mobile clickable" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', opacity: 0.6 }}>
        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '20px', height: '20px' }}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        <span style={{ fontSize: '0.7rem', fontWeight: '600' }}>Library</span>
      </div>
      <div className="nav-item-mobile clickable" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', opacity: 0.6 }}>
        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '20px', height: '20px' }}><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
        <span style={{ fontSize: '0.7rem', fontWeight: '600' }}>Profile</span>
      </div>
    </nav>
  );
};

export default Navbar;
