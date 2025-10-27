import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Calendar, Ticket, TrendingUp, Users, ArrowRight, Star } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user, getAuthHeaders } = useAuth();
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [eventsRes, regsRes] = await Promise.all([
        axios.get(`${API}/events`, { params: { approved_only: true } }),
        axios.get(`${API}/registrations/my-registrations`, getAuthHeaders())
      ]);
      
      setEvents(eventsRes.data.slice(0, 6));
      setRegistrations(regsRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const upcomingEvents = events.filter(event => {
    const eventDate = new Date(event.date);
    return eventDate >= new Date();
  });

  const stats = [
    {
      icon: <Ticket className="w-6 h-6" />,
      label: 'My Registrations',
      value: registrations.length,
      color: 'from-purple-500 to-pink-500'
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      label: 'Upcoming Events',
      value: upcomingEvents.length,
      color: 'from-blue-500 to-cyan-500'
    },
    {
      icon: <Users className="w-6 h-6" />,
      label: 'Total Events',
      value: events.length,
      color: 'from-green-500 to-emerald-500'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Welcome back, {user?.name}!</h1>
          <p className="text-gray-600 dark:text-gray-300">Here's what's happening on campus</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index} className="p-6 card-hover" data-testid={`stat-card-${index}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center text-white`}>
                  {stat.icon}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Upcoming Events */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Upcoming Events</h2>
            <Button onClick={() => navigate('/events')} data-testid="view-all-events-btn">
              View All <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.slice(0, 6).map((event) => (
              <Card
                key={event.id}
                className="overflow-hidden cursor-pointer card-hover"
                onClick={() => navigate(`/events/${event.id}`)}
                data-testid={`event-card-${event.id}`}
              >
                {event.image_url && (
                  <img src={event.image_url} alt={event.title} className="w-full h-48 object-cover" />
                )}
                <div className="p-6">
                  <div className="text-sm text-purple-500 mb-2">{event.category}</div>
                  <h3 className="text-xl font-bold mb-2">{event.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
                    {event.description}
                  </p>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>{event.date}</span>
                    <span>{event.registered_count}/{event.capacity} registered</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {upcomingEvents.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No upcoming events at the moment</p>
            </div>
          )}
        </div>

        {/* My Registrations */}
        {registrations.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">My Registrations</h2>
              <Button onClick={() => navigate('/my-registrations')} data-testid="view-all-registrations-btn">
                View All <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {registrations.slice(0, 4).map((reg) => (
                <Card key={reg.id} className="p-6" data-testid={`registration-card-${reg.id}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold mb-1">{reg.event_id}</h3>
                      <p className="text-sm text-gray-500">Registered on {new Date(reg.registered_at).toLocaleDateString()}</p>
                    </div>
                    <Ticket className="w-6 h-6 text-purple-500" />
                  </div>
                  <Button 
                    onClick={() => navigate('/my-registrations')} 
                    className="w-full"
                    data-testid={`view-ticket-${reg.id}`}
                  >
                    View Ticket
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
