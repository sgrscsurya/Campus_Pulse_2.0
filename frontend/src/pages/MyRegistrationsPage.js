import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Ticket, Calendar, MapPin, Clock } from 'lucide-react';
import QRCode from 'qrcode.react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MyRegistrationsPage = () => {
  const { getAuthHeaders } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const fetchRegistrations = async () => {
    try {
      const res = await axios.get(`${API}/registrations/my-registrations`, getAuthHeaders());
      setRegistrations(res.data);

      const eventIds = [...new Set(res.data.map(r => r.event_id))];
      const eventPromises = eventIds.map(id => axios.get(`${API}/events/${id}`));
      const eventResults = await Promise.all(eventPromises);
      
      const eventsMap = {};
      eventResults.forEach(result => {
        eventsMap[result.data.id] = result.data;
      });
      setEvents(eventsMap);
    } catch (error) {
      toast.error('Failed to load registrations');
    } finally {
      setLoading(false);
    }
  };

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
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold mb-8">My Event Tickets</h1>

        {registrations.length === 0 ? (
          <div className="text-center py-12">
            <Ticket className="w-16 h-16 mx-auto mb-4 opacity-50 text-gray-500" />
            <p className="text-gray-500">You haven't registered for any events yet</p>
          </div>
        ) : (
          <div className="space-y-6">
            {registrations.map((reg) => {
              const event = events[reg.event_id];
              if (!event) return null;

              return (
                <Card key={reg.id} className="p-8" data-testid={`ticket-${reg.id}`}>
                  <div className="flex flex-col md:flex-row gap-8">
                    <div className="flex-1">
                      <div className="inline-block px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-xs font-medium rounded-full mb-3">
                        {event.category}
                      </div>
                      <h2 className="text-2xl font-bold mb-4">{event.title}</h2>
                      
                      <div className="space-y-3 text-gray-600 dark:text-gray-300">
                        <div className="flex items-center">
                          <Calendar className="w-5 h-5 mr-3" />
                          <span>{event.date}</span>
                        </div>
                        <div className="flex items-center">
                          <Clock className="w-5 h-5 mr-3" />
                          <span>{event.time}</span>
                        </div>
                        <div className="flex items-center">
                          <MapPin className="w-5 h-5 mr-3" />
                          <span>{event.location}</span>
                        </div>
                      </div>

                      <Separator className="my-6" />

                      <div>
                        <p className="text-sm text-gray-500 mb-1">Ticket Holder</p>
                        <p className="font-medium">{reg.user_name}</p>
                      </div>
                      
                      <div className="mt-4">
                        <p className="text-sm text-gray-500 mb-1">Registration ID</p>
                        <p className="font-mono text-xs">{reg.id}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
                        <img src={reg.qr_code} alt="QR Code" className="w-48 h-48" data-testid={`qr-code-${reg.id}`} />
                      </div>
                      <p className="text-sm text-gray-500 mt-4 text-center">Show this QR code at the event</p>
                      {reg.checked_in && (
                        <div className="mt-4 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full text-sm font-medium">
                          Checked In
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRegistrationsPage;
