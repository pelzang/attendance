import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp, 
  Timestamp,
  getDocs,
  limit
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { format, isAfter, setHours, setMinutes } from 'date-fns';

export interface AttendanceRecord {
  id: string;
  userId: string;
  teacherName: string;
  date: string;
  signInTime: Timestamp;
  signOutTime?: Timestamp;
  status: 'present' | 'absent' | 'late';
  location?: { lat: number; lng: number };
  isLate: boolean;
}

export const useAttendance = () => {
  const { user, profile } = useAuth();
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    if (!user) {
      setTodayRecord(null);
      setHistory([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'attendance'),
      where('userId', '==', user.uid),
      where('date', '==', todayStr)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        setTodayRecord({ id: doc.id, ...doc.data() } as AttendanceRecord);
      } else {
        setTodayRecord(null);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'attendance');
    });

    return () => unsubscribe();
  }, [user, todayStr]);

  const signIn = async (location?: { lat: number; lng: number }) => {
    if (!user || !profile) return;
    if (todayRecord) throw new Error('Already signed in today');

    const now = new Date();
    const lateThreshold = setMinutes(setHours(new Date(), 9), 15); // 9:15 AM
    const isLate = isAfter(now, lateThreshold);

    const newRecord = {
      userId: user.uid,
      teacherName: profile.name,
      date: todayStr,
      signInTime: serverTimestamp(),
      status: isLate ? 'late' : 'present',
      isLate,
      location: location || null,
    };

    try {
      await addDoc(collection(db, 'attendance'), newRecord);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'attendance');
    }
  };

  const signOut = async () => {
    if (!todayRecord) throw new Error('No sign-in record found for today');
    if (todayRecord.signOutTime) throw new Error('Already signed out today');

    try {
      const docRef = doc(db, 'attendance', todayRecord.id);
      await updateDoc(docRef, {
        signOutTime: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `attendance/${todayRecord.id}`);
    }
  };

  return { todayRecord, loading, signIn, signOut };
};
