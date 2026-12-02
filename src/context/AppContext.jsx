
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect
} from 'react';

import {
  collection,
  doc,
  onSnapshot,
  runTransaction
} from 'firebase/firestore';

import { db } from '../firebase';
import { generateId } from '../utils/format';

const AppContext = createContext(null);

// Generate sequential IDs safely using Firestore transactions.
const createRecord = async (collectionName, counterName, prefix, data) => {
  const recordRef = doc(collection(db, collectionName));
  const counterRef = doc(db, 'system_counters', counterName);

  let record;

  await runTransaction(db, async (transaction) => {
    const counterSnap = await transaction.get(counterRef);

    const nextNumber = counterSnap.exists()
      ? (counterSnap.data().lastNumber || 0) + 1
      : 1;

    const generatedId = `${prefix}-${String(nextNumber).padStart(3, '0')}`;

    record = {
      ...data,
      id: recordRef.id,
      [counterName]: generatedId,
      createdAt: new Date().toISOString().split('T')[0]
    };

    transaction.set(counterRef, { lastNumber: nextNumber });
    transaction.set(recordRef, record);
  });

  return record;
};

export const AppProvider = ({ children }) => {
  const [clients, setClients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [sales, setSales] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [databaseError, setDatabaseError] = useState('');

  // Toast notifications
  const showToast = useCallback((msg, type = 'success') => {
    const id = generateId();

    setToasts(prev => [...prev, { id, msg, type }]);

    setTimeout(() => {
      setToasts(prev => prev.filter(x => x.id !== id));
    }, 3500);
  }, []);

  // FIRESTORE REAL-TIME DATA LISTENERS
  useEffect(() => {
    let completed = 0;
    const finishInitialLoad = () => {
      completed += 1;
      if (completed === 3) setLoading(false);
    };

    const handleError = (error) => {
      console.error('Firestore error:', error.code, error.message);
      setDatabaseError(error.message);
      finishInitialLoad();
    };

    const unsubscribeClients = onSnapshot(
      collection(db, 'clients'),
      snapshot => {
        setClients(snapshot.docs.map(d => ({
          ...d.data(),
          id: d.id
        })));
        finishInitialLoad();
      },
      handleError
    );

    const unsubscribeAppointments = onSnapshot(
      collection(db, 'appointments'),
      snapshot => {
        setAppointments(snapshot.docs.map(d => ({
          ...d.data(),
          id: d.id
        })));
        finishInitialLoad();
      },
      handleError
    );

    const unsubscribeSales = onSnapshot(
      collection(db, 'sales'),
      snapshot => {
        setSales(snapshot.docs.map(d => ({
          ...d.data(),
          id: d.id
        })));
        finishInitialLoad();
      },
      handleError
    );

    return () => {
      unsubscribeClients();
      unsubscribeAppointments();
      unsubscribeSales();
    };
  }, []);

  // CLIENTS
  const addClient = async (data) => {
    try {
      const record = await createRecord(
        'clients',
        'clientId',
        'PP',
        data
      );

      showToast('Client registered successfully!');
      return record;
    } catch (error) {
      console.error('Add client error:', error);
      showToast('Unable to register client.', 'error');
      throw error;
    }
  };

  const updateClient = async (id, data) => {
    try {
      const ref = doc(db, 'clients', id);

      await runTransaction(db, async transaction => {
        const snap = await transaction.get(ref);

        if (!snap.exists()) throw new Error('Client not found');

        transaction.update(ref, data);
      });

      showToast('Client updated!');
    } catch (error) {
      console.error('Update client error:', error);
      showToast('Unable to update client.', 'error');
      throw error;
    }
  };

  const deleteClient = async (id) => {
    try {
      await runTransaction(db, async transaction => {
        const ref = doc(db, 'clients', id);
        const snap = await transaction.get(ref);

        if (!snap.exists()) throw new Error('Client not found');

        transaction.delete(ref);
      });

      showToast('Client deleted.', 'error');
    } catch (error) {
      console.error('Delete client error:', error);
      showToast('Unable to delete client.', 'error');
      throw error;
    }
  };

  const getClient = (id) =>
    clients.find(c => c.id === id);

  const getClientByClientId = (clientId) =>
    clients.find(c => c.clientId === clientId);

  // APPOINTMENTS
  const addAppointment = async (data) => {
    try {
      const record = await createRecord(
        'appointments',
        'appointmentId',
        'APT',
        data
      );

      showToast('Appointment booked!');
      return record;
    } catch (error) {
      console.error('Add appointment error:', error);
      showToast('Unable to book appointment.', 'error');
      throw error;
    }
  };

  const updateAppointment = async (id, data) => {
    try {
      await runTransaction(db, async transaction => {
        const ref = doc(db, 'appointments', id);
        const snap = await transaction.get(ref);

        if (!snap.exists()) throw new Error('Appointment not found');

        transaction.update(ref, data);
      });

      showToast('Appointment updated!');
    } catch (error) {
      console.error('Update appointment error:', error);
      showToast('Unable to update appointment.', 'error');
      throw error;
    }
  };

  const deleteAppointment = async (id) => {
    try {
      await runTransaction(db, async transaction => {
        const ref = doc(db, 'appointments', id);
        const snap = await transaction.get(ref);

        if (!snap.exists()) throw new Error('Appointment not found');

        transaction.delete(ref);
      });

      showToast('Appointment removed.', 'error');
    } catch (error) {
      console.error('Delete appointment error:', error);
      showToast('Unable to delete appointment.', 'error');
      throw error;
    }
  };

  // SALES
  const addSale = async (data) => {
    try {
      const record = await createRecord(
        'sales',
        'saleId',
        'SAL',
        data
      );

      showToast(
        `Payment of LKR ${Number(data.amount).toLocaleString()} recorded!`
      );

      return record;
    } catch (error) {
      console.error('Add sale error:', error);
      showToast('Unable to record payment.', 'error');
      throw error;
    }
  };

  const updateSale = async (id, data) => {
    try {
      await runTransaction(db, async transaction => {
        const ref = doc(db, 'sales', id);
        const snap = await transaction.get(ref);

        if (!snap.exists()) throw new Error('Sale not found');

        transaction.update(ref, data);
      });

      showToast('Sale record updated!');
    } catch (error) {
      console.error('Update sale error:', error);
      showToast('Unable to update sale.', 'error');
      throw error;
    }
  };

  const deleteSale = async (id) => {
    try {
      await runTransaction(db, async transaction => {
        const ref = doc(db, 'sales', id);
        const snap = await transaction.get(ref);

        if (!snap.exists()) throw new Error('Sale not found');

        transaction.delete(ref);
      });

      showToast('Sale record deleted.', 'error');
    } catch (error) {
      console.error('Delete sale error:', error);
      showToast('Unable to delete sale.', 'error');
      throw error;
    }
  };

  // REVENUE CALCULATIONS
  const getRevenue = (
    filter = 'all',
    customStart = '',
    customEnd = ''
  ) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return sales.filter(s => {
      if (!s.date) return false;

      const d = new Date(s.date);
      d.setHours(0, 0, 0, 0);

      if (filter === 'today') {
        return d.getTime() === today.getTime();
      }

      if (filter === 'week') {
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        return d >= weekStart && d <= today;
      }

      if (filter === 'month') {
        return (
          d.getMonth() === today.getMonth() &&
          d.getFullYear() === today.getFullYear()
        );
      }

      if (filter === 'custom' && customStart && customEnd) {
        const start = new Date(customStart);
        const end = new Date(customEnd);

        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);

        return d >= start && d <= end;
      }

      return true;
    }).reduce((sum, sale) => sum + Number(sale.amount || 0), 0);
  };

  // DASHBOARD STATISTICS
  const todayStr = (() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  })();

  const stats = {
    totalClients: clients.length,

    activeClients: clients.filter(
      c => c.status === 'Active'
    ).length,

    totalAppointments: appointments.length,

    todayAppointments: appointments.filter(
      a => a.date === todayStr
    ).length,

    confirmedAppointments: appointments.filter(
      a => a.status === 'Confirmed'
    ).length,

    completedSessions: appointments.filter(
      a => a.status === 'Completed'
    ).length,

    pendingAppointments: appointments.filter(
      a => a.status === 'Pending'
    ).length,

    cancelledAppointments: appointments.filter(
      a => a.status === 'Cancelled'
    ).length,

    totalRevenue: sales.reduce(
      (sum, sale) => sum + Number(sale.amount || 0), 0
    ),

    pendingRevenue: appointments
      .filter(a => !a.paid && a.status !== 'Cancelled')
      .reduce((sum, a) => sum + Number(a.fee || 0), 0),

    totalSales: sales.length
  };

  return (
    <AppContext.Provider
      value={{
        clients,
        appointments,
        sales,
        stats,
        toasts,
        loading,
        databaseError,

        addClient,
        updateClient,
        deleteClient,
        getClient,
        getClientByClientId,

        addAppointment,
        updateAppointment,
        deleteAppointment,

        addSale,
        updateSale,
        deleteSale,

        getRevenue,
        showToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
