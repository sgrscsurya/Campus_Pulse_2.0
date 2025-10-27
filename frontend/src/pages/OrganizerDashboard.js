import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Calendar, Users, TrendingUp, Plus, Edit, Trash2, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const OrganizerDashboard = () => {
  const navigate = useNavigate();
  const { getAuthHeaders } = useAuth();
  const [events, setEvents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [eventsRes, analyticsRes] = await Promise.all([
        axios.get(`${API}/events/organizer/my-events`, getAuthHeaders()),
        axios.get(`${API}/analytics/organizer`, getAuthHeaders())
      ]);
      
      setEvents(eventsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    
    try {
      await axios.delete(`${API}/events/${eventId}`, getAuthHeaders());
      toast.success('Event deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete event');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  const stats = [
    { label: 'Total Events', value: analytics?.total_events || 0, icon: <Calendar className="w-6 h-6" /> },
    { label: 'Approved Events', value: analytics?.approved_events || 0, icon: <TrendingUp className="w-6 h-6" /> },
    { label: 'Total Registrations', value: analytics?.total_registrations || 0, icon: <Users className="w-6 h-6" /> },
    { label: 'Check-ins', value: analytics?.total_checkins || 0, icon: <BarChart3 className="w-6 h-6" /> }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Organizer Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-300">Manage your events and track performance</p>
          </div>
          <Button 
            onClick={() => navigate('/organizer/create-event')}
            className="bg-gradient-to-r from-purple-500 to-pink-500"
            data-testid="create-event-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Event
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index} className="p-6" data-testid={`organizer-stat-${index}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</p>
                <div className="text-purple-500">{stat.icon}</div>
              </div>
              <p className="text-3xl font-bold">{stat.value}</p>
            </Card>
          ))}
        </div>

        {analytics?.event_stats && analytics.event_stats.length > 0 && (
          <Card className="p-6 mb-8">
            <h2 className="text-2xl font-bold mb-6">Event Performance</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.event_stats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="event_title" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="registrations" fill="#8b5cf6" />
                <Bar dataKey="check_ins" fill="#ec4899" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-bold">My Events</h2>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {events.map((event) => (
            <Card key={event.id} className="p-6" data-testid={`organizer-event-${event.id}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-xl font-bold">{event.title}</h3>
                    {event.approved ? (
                      <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-xs font-medium rounded-full">
                        Approved
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 text-xs font-medium rounded-full">
                        Pending Approval
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">{event.description}</p>
                  <div className="flex items-center space-x-6 text-sm text-gray-500">
                    <span>📅 {event.date} at {event.time}</span>
                    <span>📍 {event.location}</span>
                    <span>👥 {event.registered_count}/{event.capacity}</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/organizer/edit-event/${event.id}`)}
                    data-testid={`edit-event-${event.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteEvent(event.id)}
                    data-testid={`delete-event-${event.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {events.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="mb-4">You haven't created any events yet</p>
            <Button onClick={() => navigate('/organizer/create-event')} data-testid="create-first-event-btn">
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Event
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrganizerDashboard;
