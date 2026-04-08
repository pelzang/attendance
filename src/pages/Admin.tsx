import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  getDocs, 
  orderBy, 
  where,
  Timestamp,
  doc,
  deleteDoc,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { format } from 'date-fns';
import { Download, Search, Filter, Trash2, UserCog, Calendar as CalendarIcon } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

interface AttendanceRecord {
  id: string;
  userId: string;
  teacherName: string;
  date: string;
  signInTime: Timestamp;
  signOutTime?: Timestamp;
  status: 'present' | 'absent' | 'late';
  isLate: boolean;
}

interface TeacherProfile {
  uid: string;
  name: string;
  email: string;
  role: string;
  teacherId?: string;
}

export const Admin: React.FC = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState(format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    fetchData();
  }, [dateFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Attendance Records
      const attQuery = query(
        collection(db, 'attendance'),
        where('date', '==', dateFilter),
        orderBy('signInTime', 'desc')
      );
      const attSnap = await getDocs(attQuery);
      const attData = attSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendanceRecord));
      setRecords(attData);

      // Fetch Teachers
      const teacherSnap = await getDocs(collection(db, 'users'));
      const teacherData = teacherSnap.docs.map(doc => doc.data() as TeacherProfile);
      setTeachers(teacherData);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'attendance');
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const dataToExport = records.map(r => ({
      'Teacher Name': r.teacherName,
      'Date': r.date,
      'Sign In': r.signInTime ? format(r.signInTime.toDate(), 'hh:mm a') : 'N/A',
      'Sign Out': r.signOutTime ? format(r.signOutTime.toDate(), 'hh:mm a') : 'N/A',
      'Status': r.status.toUpperCase(),
      'Late': r.isLate ? 'Yes' : 'No'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    XLSX.writeFile(wb, `Attendance_${dateFilter}.xlsx`);
    toast.success('Exported to Excel');
  };

  const handleDeleteRecord = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await deleteDoc(doc(db, 'attendance', id));
      setRecords(records.filter(r => r.id !== id));
      toast.success('Record deleted');
    } catch (error) {
      toast.error('Failed to delete record');
    }
  };

  const filteredRecords = records.filter(r => 
    r.teacherName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Control Panel</h1>
          <p className="text-slate-500">Manage teachers and monitor attendance records</p>
        </div>
        <Button onClick={exportToExcel} className="bg-indigo-600 hover:bg-indigo-700">
          <Download className="mr-2 h-4 w-4" />
          Export Today
        </Button>
      </header>

      <Tabs defaultValue="attendance" className="w-full">
        <TabsList className="bg-white border border-slate-200 p-1">
          <TabsTrigger value="attendance" className="data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700">
            Attendance Logs
          </TabsTrigger>
          <TabsTrigger value="teachers" className="data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700">
            Teacher Directory
          </TabsTrigger>
        </TabsList>

        <TabsContent value="attendance" className="pt-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                  <Input 
                    placeholder="Search teacher..." 
                    className="pl-10 border-slate-200"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="text-slate-400 h-4 w-4" />
                  <Input 
                    type="date" 
                    className="w-auto border-slate-200"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border border-slate-200 overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead>Teacher</TableHead>
                      <TableHead>Sign In</TableHead>
                      <TableHead>Sign Out</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">Loading records...</TableCell>
                      </TableRow>
                    ) : filteredRecords.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">No records found for this date</TableCell>
                      </TableRow>
                    ) : (
                      filteredRecords.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell className="font-medium">{record.teacherName}</TableCell>
                          <TableCell>{format(record.signInTime.toDate(), 'hh:mm a')}</TableCell>
                          <TableCell>{record.signOutTime ? format(record.signOutTime.toDate(), 'hh:mm a') : '--:--'}</TableCell>
                          <TableCell>
                            <Badge className={record.status === 'late' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-green-100 text-green-700 border-green-200'}>
                              {record.status.toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-slate-400 hover:text-red-600"
                              onClick={() => handleDeleteRecord(record.id)}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="teachers" className="pt-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle>Registered Teachers</CardTitle>
              <CardDescription>Total registered: {teachers.length}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teachers.map((teacher) => (
                  <div key={teacher.uid} className="p-4 rounded-xl border border-slate-200 bg-white flex items-start justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                        <UserCog size={20} />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{teacher.name}</p>
                        <p className="text-xs text-slate-500">{teacher.email}</p>
                        <Badge variant="secondary" className="mt-1 text-[10px] h-4 px-1">{teacher.role.toUpperCase()}</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
