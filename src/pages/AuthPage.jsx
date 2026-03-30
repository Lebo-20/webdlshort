import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/pages/AuthPage.css';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rePassword, setRePassword] = useState('');
  
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLogin) {
      if (login(email, password)) {
        window.location.href = '/profile';
      }
    } else {
      if (password !== rePassword) {
        alert('Passwords do not match');
        return;
      }
      if (signup(email, password)) {
        window.location.href = '/profile';
      }
    }
  };

  return (
    <div className="auth-page-hitv">
      <div className="auth-card fade-up">
        <button className="back-btn-hitv" onClick={() => navigate(-1)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>

        <div className="auth-logo-hitv">
          <span className="hi">Hi</span><span className="tv">TV</span>
        </div>

        <h2 className="auth-subtitle">{isLogin ? 'Sign In' : 'Sign Up'}</h2>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="input-group-hitv">
            <span className="input-label-hitv">Email :</span>
            <input 
              type="text" 
              className="input-hitv" 
              placeholder="hitv"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group-hitv">
            <span className="input-label-hitv">Password :</span>
            <div className="password-container">
              <input 
                type={showPassword ? 'text' : 'password'} 
                className="input-hitv" 
                placeholder="••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button 
                type="button" 
                className="eye-btn" 
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>

          {!isLogin && (
            <div className="input-group-hitv">
              <span className="input-label-hitv">Re-enter Password</span>
              <input 
                type={showPassword ? 'text' : 'password'} 
                className="input-hitv" 
                placeholder="••••••••••"
                value={rePassword}
                onChange={(e) => setRePassword(e.target.value)}
                required
              />
            </div>
          )}

          {!isLogin && (
            <div className="input-group-hitv">
              <span className="input-label-hitv">Invite Code (optional)</span>
              <input type="text" className="input-hitv" placeholder="" />
            </div>
          )}

          <button type="submit" className={`auth-btn-hitv ${!isLogin ? 'signup' : ''}`}>
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        <div className="auth-footer">
          {isLogin ? (
            <>
              <p><Link to="#" className="link-hitv">Forgot password?</Link></p>
              <p className="link-hitv">New to HiTV? <span className="link-primary-hitv" style={{cursor:'pointer'}} onClick={() => setIsLogin(false)}>Sign up now</span></p>
            </>
          ) : (
            <p className="link-hitv">Already have an account? <span className="link-primary-hitv" style={{cursor:'pointer'}} onClick={() => setIsLogin(true)}>Sign in now</span></p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
