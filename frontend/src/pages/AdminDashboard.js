import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Calendar, TrendingUp, Check, X, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminDashboard = () => {
  const { getAuthHeaders } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [pendingOrganizers, setPendingOrganizers] = useState([]);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [analyticsRes, organizersRes, eventsRes] = await Promise.all([
        axios.get(`${API}/analytics/admin`, getAuthHeaders()),
        axios.get(`${API}/admin/pending-organizers`, getAuthHeaders()),
        axios.get(`${API}/admin/pending-events`, getAuthHeaders())
      ]);
      
      setAnalytics(analyticsRes.data);
      setPendingOrganizers(organizersRes.data);
      setPendingEvents(eventsRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveOrganizer = async (userId, approved) => {
    try {
      await axios.put(`${API}/admin/approve-organizer/${userId}`, { approved }, getAuthHeaders());
      toast.success(approved ? 'Organizer approved' : 'Organizer rejected');
      fetchData();
    } catch (error) {
      toast.error('Failed to update organizer status');
    }
  };

  const handleApproveEvent = async (eventId, approved) => {
    try {
      await axios.put(`${API}/admin/approve-event/${eventId}`, { approved }, getAuthHeaders());
      toast.success(approved ? 'Event approved' : 'Event rejected');
      fetchData();
    } catch (error) {
      toast.error('Failed to update event status');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  const COLORS = ['#8b5cf6', '#ec4899', '#06b6d4', '#10b981'];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold mb-8">Admin Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6" data-testid="admin-stat-users">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Users</p>
              <Users className="w-5 h-5 text-purple-500" />
            </div>
            <p className="text-3xl font-bold">{analytics?.users?.total || 0}</p>
          </Card>
          <Card className="p-6" data-testid="admin-stat-events">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Events</p>
              <Calendar className="w-5 h-5 text-pink-500" />
            </div>
            <p className="text-3xl font-bold">{analytics?.events?.total || 0}</p>
          </Card>
          <Card className="p-6" data-testid="admin-stat-registrations">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Registrations</p>
              <TrendingUp className="w-5 h-5 text-blue-500" />
            </div>
            <p className="text-3xl font-bold">{analytics?.registrations?.total || 0}</p>
          </Card>
          <Card className="p-6" data-testid="admin-stat-pending">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">Pending Approvals</p>
              <BarChart3 className="w-5 h-5 text-green-500" />
            </div>
            <p className="text-3xl font-bold">
              {(analytics?.users?.pending_organizers || 0) + (analytics?.events?.pending || 0)}
            </p>
          </Card>
        </div>

        {analytics?.category_stats && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <Card className="p-6">
              <h2 className="text-xl font-bold mb-6">Events by Category</h2>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analytics.category_stats}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label
                  >
                    {analytics.category_stats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card className="p-6">
              <h2 className="text-xl font-bold mb-6">User Distribution</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={[
                  { name: 'Students', value: analytics?.users?.students || 0 },
                  { name: 'Organizers', value: analytics?.users?.organizers || 0 }
                ]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
        )}

        <Tabs defaultValue="organizers" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="organizers" data-testid="tab-organizers">
              Pending Organizers ({pendingOrganizers.length})
            </TabsTrigger>
            <TabsTrigger value="events" data-testid="tab-events">
              Pending Events ({pendingEvents.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="organizers" className="mt-6">
            <div className="space-y-4">
              {pendingOrganizers.map((org) => (
                <Card key={org.id} className="p-6" data-testid={`pending-org-${org.id}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold">{org.name}</h3>
                      <p className="text-gray-600 dark:text-gray-400">{org.email}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Registered: {new Date(org.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        onClick={() => handleApproveOrganizer(org.id, true)}
                        className="bg-green-500 hover:bg-green-600"
                        data-testid={`approve-org-${org.id}`}
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleApproveOrganizer(org.id, false)}
                        variant="destructive"
                        data-testid={`reject-org-${org.id}`}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
              {pendingOrganizers.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>No pending organizer requests</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="events" className="mt-6">
            <div className="space-y-4">
              {pendingEvents.map((event) => (
                <Card key={event.id} className="p-6" data-testid={`pending-event-${event.id}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold mb-2">{event.title}</h3>
                      <p className="text-gray-600 dark:text-gray-300 mb-4">{event.description}</p>
                      <div className="flex items-center space-x-6 text-sm text-gray-500">
                        <span>📅 {event.date} at {event.time}</span>
                        <span>📍 {event.location}</span>
                        <span>👤 By {event.organizer_name}</span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        onClick={() => handleApproveEvent(event.id, true)}
                        className="bg-green-500 hover:bg-green-600"
                        data-testid={`approve-event-${event.id}`}
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleApproveEvent(event.id, false)}
                        variant="destructive"
                        data-testid={`reject-event-${event.id}`}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
              {pendingEvents.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>No pending event requests</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
