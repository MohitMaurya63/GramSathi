import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../../api/axios';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { loginStart, loginSuccess, loginFailure } from '../../redux/authSlice';
import { getRoleHomeRoute } from '../../utils/roleRoutes';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

const Login = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [loginMode, setLoginMode] = useState('otp'); // 'otp' or 'password'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email) {
      setError(isHi ? 'ईमेल पता आवश्यक है' : 'Email address is required');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await api.post('/auth/send-otp', { email });
      toast.success(isHi ? 'OTP सफलतापूर्वक भेजा गया!' : 'OTP sent successfully!');
      navigate('/verify-otp', { state: { email } });
    } catch (err) {
      setError(err.response?.data?.message || (isHi ? 'OTP भेजने में विफल। कृपया अपना ईमेल जांचें।' : 'Failed to send OTP. Please check your email.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError(isHi ? 'ईमेल और पासवर्ड दोनों आवश्यक हैं' : 'Both email and password are required');
      return;
    }

    try {
      setLoading(true);
      setError('');
      dispatch(loginStart());
      
      const response = await api.post('/auth/login-password', { email, password });
      const userData = response.data.user;
      
      dispatch(loginSuccess(response.data));
      toast.success(isHi ? 'सफलतापूर्वक लॉग इन हो गया!' : 'Logged in successfully!');
      
      if (!userData?.profileCompleted) {
        toast.success(isHi ? 'स्वागत है! आगे बढ़ने के लिए कृपया अपनी प्रोफ़ाइल पूरी करें।' : 'Welcome! Please complete your profile to continue.');
        navigate('/profile', { replace: true, state: { forceComplete: true } });
      } else {
        navigate(getRoleHomeRoute(userData?.role), { replace: true });
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || (isHi ? 'अमान्य ईमेल या पासवर्ड' : 'Invalid email or password');
      setError(errorMsg);
      dispatch(loginFailure(errorMsg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-slate-50 p-4">
      <article className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-100 transition-all duration-300">
        <header className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
            {isHi ? 'ग्रामसाथी लॉगिन' : 'GramSathi Authentication'}
          </h1>
          <p className="text-sm text-slate-500">
            {loginMode === 'otp' 
              ? (isHi ? 'OTP के साथ आसानी से खाता बनाएं या लॉगिन करें' : 'Create account or login seamlessly with OTP')
              : (isHi ? 'अपने पासवर्ड से सुरक्षित रूप से लॉगिन करें' : 'Login securely with your password')}
          </p>
        </header>

        {/* Mode Selector Toggle */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setLoginMode('otp');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
              loginMode === 'otp'
                ? 'bg-white text-sky-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {isHi ? 'OTP लॉगिन / साइनअप' : 'OTP Login / Signup'}
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMode('password');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
              loginMode === 'password'
                ? 'bg-white text-sky-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {isHi ? 'पासवर्ड लॉगिन' : 'Password Login'}
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600 animate-in fade-in slide-in-from-top-1 duration-200">
            {error}
          </div>
        )}

        {loginMode === 'otp' ? (
          <form onSubmit={handleSendOtp} className="space-y-6">
            <Input
              label={isHi ? 'ईमेल पता' : 'Email Address'}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              placeholder={isHi ? 'aap@example.com' : 'you@example.com'}
              required
            />
            
            <Button
              type="submit"
              className="w-full py-6 text-base"
              isLoading={loading}
            >
              {loading ? (isHi ? 'OTP भेजा जा रहा है...' : 'Sending OTP...') : (isHi ? 'OTP भेजें' : 'Send OTP')}
            </Button>
          </form>
        ) : (
          <form onSubmit={handlePasswordLogin} className="space-y-6">
            <Input
              label={isHi ? 'ईमेल पता' : 'Email Address'}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              placeholder={isHi ? 'aap@example.com' : 'you@example.com'}
              required
            />

            <Input
              label={isHi ? 'पासवर्ड' : 'Password'}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              placeholder="••••••••"
              required
            />
            
            <Button
              type="submit"
              className="w-full py-6 text-base"
              isLoading={loading}
            >
              {loading ? (isHi ? 'लॉगिन हो रहा है...' : 'Logging in...') : (isHi ? 'पासवर्ड से लॉगिन करें' : 'Login with Password')}
            </Button>
          </form>
        )}
      </article>
    </div>
  );
};

export default Login;
