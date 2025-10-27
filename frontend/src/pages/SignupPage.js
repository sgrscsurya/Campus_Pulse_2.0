import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { Sparkles, Mail, Lock, User, Moon, Sun, UserCircle, Users, Shield } from 'lucide-react';

const SignupPage = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student'
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const user = await signup(formData.email, formData.password, formData.name, formData.role);
      
      if (formData.role === 'student') {
        toast.success('Account created successfully!');
        navigate('/student');
      } else {
        toast.success('Request sent! Please wait for admin approval.');
        navigate('/login');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    {
      value: 'student',
      label: 'Student',
      description: 'Browse and register for events',
      icon: <UserCircle className="w-6 h-6" />
    },
    {
      value: 'organizer',
      label: 'Event Organizer',
      description: 'Create and manage campus events',
      icon: <Users className="w-6 h-6" />
    }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 dark:from-purple-950 dark:via-pink-950 dark:to-blue-950"></div>
      
      {/* Theme Toggle */}
      <button
        data-testid="theme-toggle-signup"
        onClick={toggleTheme}
        className="absolute top-6 right-6 p-3 rounded-full glass-card hover:scale-110 transition-transform z-20"
      >
        {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      {/* Signup Card */}
      <div className="glass-card p-8 sm:p-12 rounded-3xl shadow-2xl w-full max-w-md relative z-10 fade-in-up">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Join Campus Pulse</h1>
          <p className="text-gray-600 dark:text-gray-300">Create your account to get started</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-6">
          <div>
            <Label htmlFor="name" className="text-sm font-medium mb-2 block">
              Full Name
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                id="name"
                data-testid="signup-name-input"
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="John Doe"
                className="pl-10 h-12 rounded-xl"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="email" className="text-sm font-medium mb-2 block">
              Email Address
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                id="email"
                data-testid="signup-email-input"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="student@university.edu"
                className="pl-10 h-12 rounded-xl"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="password" className="text-sm font-medium mb-2 block">
              Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                id="password"
                data-testid="signup-password-input"
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Minimum 6 characters"
                className="pl-10 h-12 rounded-xl"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="confirmPassword" className="text-sm font-medium mb-2 block">
              Confirm Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                id="confirmPassword"
                data-testid="signup-confirm-password-input"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                placeholder="Re-enter password"
                className="pl-10 h-12 rounded-xl"
                required
              />
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium mb-3 block">Select Your Role</Label>
            <RadioGroup value={formData.role} onValueChange={(value) => handleChange('role', value)}>
              {roles.map((role) => (
                <div key={role.value} className="mb-3">
                  <div className="flex items-center space-x-2 p-4 rounded-xl border-2 border-gray-200 dark:border-gray-700 hover:border-purple-500 dark:hover:border-purple-500 transition-colors cursor-pointer">
                    <RadioGroupItem value={role.value} id={role.value} data-testid={`role-${role.value}`} />
                    <Label htmlFor={role.value} className="flex-1 cursor-pointer">
                      <div className="flex items-center space-x-3">
                        <div className="text-purple-500">{role.icon}</div>
                        <div>
                          <div className="font-medium">{role.label}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{role.description}</div>
                        </div>
                      </div>
                    </Label>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          {formData.role === 'organizer' && (
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Note:</strong> Event Organizer accounts require admin approval before you can log in.
              </p>
            </div>
          )}

          <Button
            data-testid="signup-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-xl text-lg font-medium btn-primary"
          >
            {loading ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="spinner w-5 h-5 border-2"></div>
                <span>Creating account...</span>
              </div>
            ) : (
              'Create Account'
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600 dark:text-gray-300">
            Already have an account?{' '}
            <Link
              to="/login"
              data-testid="goto-login-link"
              className="text-purple-500 hover:text-purple-600 font-medium"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;