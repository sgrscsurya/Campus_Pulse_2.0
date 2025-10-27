import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from '@/components/ui/button';
import { Calendar, Users, Zap, Award, TrendingUp, Shield, Moon, Sun, Sparkles, Ticket, BarChart3, Bell } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const features = [
    {
      icon: <Calendar className="w-8 h-8" />,
      title: "Smart Event Management",
      description: "Create, manage, and track campus events with ease. Seamless approval workflows for organizers."
    },
    {
      icon: <Ticket className="w-8 h-8" />,
      title: "QR Code Tickets",
      description: "Generate unique QR code tickets for each registration. Quick check-ins at event venues."
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Role-Based Access",
      description: "Distinct dashboards for Students, Event Organizers, and Admins with custom features."
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      title: "Advanced Analytics",
      description: "Track registrations, attendance, and feedback. Data-driven insights for better events."
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: "Feedback System",
      description: "Collect ratings and reviews from attendees. Improve future events based on feedback."
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Secure Authentication",
      description: "JWT-based authentication with role-specific access control and data protection."
    }
  ];

  const stats = [
    { number: "500+", label: "Campus Events" },
    { number: "10K+", label: "Active Students" },
    { number: "200+", label: "Event Organizers" },
    { number: "50K+", label: "Registrations" }
  ];

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold gradient-text">Campus Pulse</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                data-testid="theme-toggle-btn"
                onClick={toggleTheme}
                className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <Button
                data-testid="login-btn"
                variant="outline"
                onClick={() => navigate('/login')}
              >
                Login
              </Button>
              <Button
                data-testid="signup-btn"
                onClick={() => navigate('/signup')}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 dark:from-purple-950 dark:via-pink-950 dark:to-blue-950 opacity-50"></div>
        
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center fade-in-up">
            <div className="inline-flex items-center space-x-2 bg-purple-100 dark:bg-purple-900/30 px-4 py-2 rounded-full mb-6">
              <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span className="text-sm font-medium text-purple-600 dark:text-purple-400">Next-Gen Event Management Platform</span>
            </div>
            
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Transform Your
              <br />
              <span className="gradient-text">Campus Experience</span>
            </h1>
            
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-12 max-w-3xl mx-auto">
              The ultimate event management system for colleges. Create, discover, and participate in amazing campus events with QR-based ticketing, real-time analytics, and seamless collaboration.
            </p>
            
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Button
                data-testid="hero-signup-btn"
                size="lg"
                onClick={() => navigate('/signup')}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white text-lg px-8 py-6 rounded-xl shadow-xl hover:shadow-2xl btn-primary"
              >
                Start Free Today
              </Button>
              <Button
                data-testid="learn-more-btn"
                size="lg"
                variant="outline"
                className="text-lg px-8 py-6 rounded-xl"
              >
                Learn More
              </Button>
            </div>
          </div>

          {/* Floating Cards */}
          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card p-6 rounded-2xl float-animation">
              <Calendar className="w-12 h-12 text-purple-500 mb-4" />
              <h3 className="text-xl font-bold mb-2">Easy Event Creation</h3>
              <p className="text-gray-600 dark:text-gray-400">Create and publish events in minutes with our intuitive interface</p>
            </div>
            <div className="glass-card p-6 rounded-2xl float-animation" style={{ animationDelay: '0.2s' }}>
              <Ticket className="w-12 h-12 text-pink-500 mb-4" />
              <h3 className="text-xl font-bold mb-2">QR Code Entry</h3>
              <p className="text-gray-600 dark:text-gray-400">Secure, contactless check-in with unique QR codes for every attendee</p>
            </div>
            <div className="glass-card p-6 rounded-2xl float-animation" style={{ animationDelay: '0.4s' }}>
              <TrendingUp className="w-12 h-12 text-blue-500 mb-4" />
              <h3 className="text-xl font-bold mb-2">Real-Time Insights</h3>
              <p className="text-gray-600 dark:text-gray-400">Track engagement and attendance with comprehensive analytics</p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-purple-500 to-pink-500 dark:from-purple-600 dark:to-pink-600">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
            {stats.map((stat, index) => (
              <div key={index} className="fade-in-up stagger-${index + 1}">
                <div className="text-4xl sm:text-5xl font-bold mb-2 stat-number">{stat.number}</div>
                <div className="text-lg opacity-90">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">Powerful Features</h2>
            <p className="text-xl text-gray-600 dark:text-gray-300">Everything you need to manage campus events efficiently</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                data-testid={`feature-card-${index}`}
                className="card-hover p-8 rounded-2xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-white mb-6">
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-bold mb-3">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24 px-4 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">How It Works</h2>
            <p className="text-xl text-gray-600 dark:text-gray-300">Get started in three simple steps</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 pulse-glow">
                1
              </div>
              <h3 className="text-2xl font-bold mb-4">Sign Up</h3>
              <p className="text-gray-600 dark:text-gray-300">Choose your role: Student, Event Organizer, or Admin. Quick and easy registration process.</p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 pulse-glow" style={{ animationDelay: '0.2s' }}>
                2
              </div>
              <h3 className="text-2xl font-bold mb-4">Create or Discover</h3>
              <p className="text-gray-600 dark:text-gray-300">Organizers create events, students browse and register for exciting campus activities.</p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 pulse-glow" style={{ animationDelay: '0.4s' }}>
                3
              </div>
              <h3 className="text-2xl font-bold mb-4">Engage & Analyze</h3>
              <p className="text-gray-600 dark:text-gray-300">Attend events with QR tickets, leave feedback, and track performance with analytics.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="glass-card p-12 rounded-3xl">
            <h2 className="text-4xl sm:text-5xl font-bold mb-6">Ready to Transform Your Campus?</h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
              Join thousands of students and organizers already using Campus Pulse
            </p>
            <Button
              data-testid="cta-signup-btn"
              size="lg"
              onClick={() => navigate('/signup')}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white text-lg px-12 py-6 rounded-xl shadow-xl hover:shadow-2xl btn-primary"
            >
              Get Started for Free
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-2xl font-bold gradient-text">Campus Pulse</h3>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            © 2025 Campus Pulse. Revolutionizing campus event management.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;