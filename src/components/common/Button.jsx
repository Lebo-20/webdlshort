import '../../styles/global.css';

const Button = ({ children, variant = 'primary', onClick, icon, fullWidth = false, disabled = false }) => {
  const buttonStyle = {
    padding: '12px 24px',
    borderRadius: '8px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    justifyContent: 'center',
    transition: 'var(--transition)',
    width: fullWidth ? '100%' : 'auto',
    backgroundColor: variant === 'primary' ? 'var(--primary)' : 'var(--surface-light)',
    color: '#FFFFFF',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    border: 'none',
  };

  return (
    <button 
      style={buttonStyle} 
      onClick={onClick} 
      disabled={disabled}
      className="clickable"
    >
      {icon && <span className="btn-icon">{icon}</span>}
      {children}
    </button>
  );
};

export default Button;
