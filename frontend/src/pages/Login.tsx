import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Alert from '../components/Alert';

export default function Login() {
  const { login, error: authError } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [localError, setLocalError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setIsLoading(true);

    try {
      // Login now returns the User object
      const user = await login(formData.username, formData.password);
      
      // Redirect based on role
      if (user.role === 'farmer') {
        navigate('/farmer/dashboard');
      } else if (user.role === 'buyer') {
        navigate('/buyer/dashboard');
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        // Fallback for any other role or if role is missing
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Display either local errors or errors from AuthContext
  const displayError = localError || authError;

  return (
    <div className="page-container max-w-md mx-auto">
      <div className="card">
        <h1 className="section-title text-center">{t('login')}</h1>
        
        {displayError && (
          <Alert 
            type="error" 
            message={displayError} 
            onClose={() => {
              setLocalError('');
            }} 
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
              {t('username')}
            </label>
            <input
              type="text"
              id="username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="input-field"
              required
              autoComplete="username"
              disabled={isLoading}
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              {t('password')}
            </label>
            <input
              type="password"
              id="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="input-field"
              required
              autoComplete="current-password"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full"
          >
            {isLoading ? t('loading') : t('login')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          {t('signup')}?{' '}
          <Link to="/signup" className="text-primary font-semibold hover:underline">
            {t('signup')}
          </Link>
        </p>
      </div>
    </div>
  );
}