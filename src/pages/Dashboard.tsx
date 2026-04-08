import React, { useState } from 'react';
import { useAttendance } from '../hooks/useAttendance';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { MapPin, Clock, CheckCircle2, AlertCircle, LogIn, LogOut } from 'lucide-react';
import { motion } from 'motion/react';

export const Dashboard: React.FC = () => {
  const { profile } = useAuth();
  const { todayRecord, loading, signIn, signOut } = useAttendance();
  const [actionLoading, setActionLoading] = useState(false);

  const handleSignIn = async () => {
    setActionLoading(true);
    try {
      let location = undefined;
      
      // Try to get geolocation
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
        });
        location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
      } catch (err) {
        console.warn('Geolocation failed or denied', err);
        toast.info('Continuing without location data');
      }

      await signIn(location);
      toast.success('Signed in successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to sign in');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSignOut = async () => {
    setActionLoading(true);
    try {
      await signOut();
      toast.success('Signed out successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to sign out');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const statusColors = {
    present: 'bg-green-100 text-green-700 border-green-200',
    late: 'bg-amber-100 text-amber-700 border-amber-200',
    absent: 'bg-red-100 text-red-700 border-red-200',
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Welcome back, {profile?.name}</h1>
        <p className="text-slate-500">{format(new Date(), 'EEEE, MMMM do, yyyy')}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Status Card */}
        <Card className="md:col-span-2 border-slate-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Today's Attendance</CardTitle>
                <CardDescription>Mark your entry and exit for today</CardDescription>
              </div>
              {todayRecord ? (
                <Badge className={statusColors[todayRecord.status]}>
                  {todayRecord.status.toUpperCase()}
                </Badge>
              ) : (
                <Badge variant="outline">NOT MARKED</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="flex flex-col sm:flex-row items-center justify-around gap-8">
              {/* Sign In Section */}
              <div className="flex flex-col items-center gap-4 text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${todayRecord ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400'}`}>
                  <LogIn size={32} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Sign In Time</p>
                  <p className="text-xl font-bold text-slate-900">
                    {todayRecord?.signInTime ? format(todayRecord.signInTime.toDate(), 'hh:mm a') : '--:--'}
                  </p>
                </div>
                {!todayRecord && (
                  <Button 
                    onClick={handleSignIn} 
                    disabled={actionLoading}
                    className="bg-indigo-600 hover:bg-indigo-700 px-8"
                  >
                    Sign In
                  </Button>
                )}
              </div>

              <div className="hidden sm:block h-24 w-px bg-slate-200" />

              {/* Sign Out Section */}
              <div className="flex flex-col items-center gap-4 text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${todayRecord?.signOutTime ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                  <LogOut size={32} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Sign Out Time</p>
                  <p className="text-xl font-bold text-slate-900">
                    {todayRecord?.signOutTime ? format(todayRecord.signOutTime.toDate(), 'hh:mm a') : '--:--'}
                  </p>
                </div>
                {todayRecord && !todayRecord.signOutTime && (
                  <Button 
                    onClick={handleSignOut} 
                    disabled={actionLoading}
                    variant="outline"
                    className="border-indigo-600 text-indigo-600 hover:bg-indigo-50 px-8"
                  >
                    Sign Out
                  </Button>
                )}
              </div>
            </div>

            {todayRecord?.location && (
              <div className="mt-8 p-4 bg-slate-50 rounded-lg flex items-center gap-3 text-sm text-slate-600 border border-slate-200">
                <MapPin size={18} className="text-indigo-600" />
                <span>Location verified: {todayRecord.location.lat.toFixed(4)}, {todayRecord.location.lng.toFixed(4)}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats Card */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center text-green-600">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Status</p>
                <p className="text-sm font-medium text-slate-900">
                  {todayRecord ? (todayRecord.signOutTime ? 'Day Completed' : 'Currently Working') : 'Not Started'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                <Clock size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Punctuality</p>
                <p className="text-sm font-medium text-slate-900">
                  {todayRecord ? (todayRecord.isLate ? 'Late Entry' : 'On Time') : 'N/A'}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <div className="bg-indigo-50 p-4 rounded-xl">
                <div className="flex items-center gap-2 text-indigo-700 mb-1">
                  <AlertCircle size={16} />
                  <span className="text-xs font-bold uppercase">Reminder</span>
                </div>
                <p className="text-xs text-indigo-600 leading-relaxed">
                  Remember to sign out before leaving the premises to ensure your hours are recorded accurately.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
