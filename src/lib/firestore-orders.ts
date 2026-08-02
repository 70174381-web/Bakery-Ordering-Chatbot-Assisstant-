import { collection, addDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { firestoreDb, auth } from './firebase';
import { PastOrder } from '../types';

export async function saveOrderToFirestore(order: PastOrder): Promise<string> {
  const user = auth.currentUser;
  const ordersCollection = collection(firestoreDb, 'orders');
  
  const subtotal = order.totalAmount / 1.08;
  const tax = order.totalAmount - subtotal;

  const docRef = await addDoc(ordersCollection, {
    orderId: order.id,
    userId: user ? user.uid : 'anonymous',
    userEmail: user ? user.email : 'guest',
    customerName: order.orderData.customerName || null,
    contactInfo: order.orderData.contactInfo || null,
    pickupDate: order.orderData.pickupDate || null,
    items: order.orderData.items,
    specialtyItems: order.orderData.specialtyItems || [],
    subtotal: subtotal,
    tax: tax,
    totalAmount: order.totalAmount,
    status: order.status,
    createdAt: order.createdAt,
    serverCreatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function fetchOrdersFromFirestore(): Promise<PastOrder[]> {
  try {
    const ordersCollection = collection(firestoreDb, 'orders');
    const q = query(ordersCollection, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    const fetchedOrders: PastOrder[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      fetchedOrders.push({
        id: data.orderId || doc.id,
        createdAt: data.createdAt || new Date().toISOString(),
        orderData: {
          customerName: data.customerName,
          contactInfo: data.contactInfo,
          pickupDate: data.pickupDate,
          items: data.items || [],
          specialtyItems: data.specialtyItems || [],
        },
        totalAmount: data.totalAmount || 0,
        status: data.status || 'Confirmed',
      } as PastOrder);
    });

    return fetchedOrders;
  } catch (err) {
    console.error('Error fetching orders from Firestore:', err);
    return [];
  }
}
