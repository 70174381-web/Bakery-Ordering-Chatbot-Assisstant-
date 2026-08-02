import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { ChatContainer } from './components/ChatContainer';
import { OrderExtractionTicket } from './components/OrderExtractionTicket';
import { MenuModal } from './components/MenuModal';
import { PastOrdersModal } from './components/PastOrdersModal';
import { OrderReceiptModal } from './components/OrderReceiptModal';
import { WorkspaceHubModal } from './components/WorkspaceHubModal';
import { OrderData, ChatMessage, PastOrder } from './types';
import { CATEGORY_PRICE_MAP } from './data/menuData';
import { getCachedAccessToken } from './lib/firebase';
import { appendOrderToGoogleSheet } from './lib/google-sheets';
import { saveOrderToFirestore } from './lib/firestore-orders';

const INITIAL_ORDER_DATA: OrderData = {
  customerName: null,
  contactInfo: null,
  pickupDate: null,
  items: [],
  specialtyItems: [],
};

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  role: 'model',
  text: "Hello and welcome to Vendel Bakes! 🌟 Today's Daily Special is our handcrafted **Pistachio Blossom & Peach Tiramisu Cup ($7.50)** made with fresh Sicilian pistachios & white peach compote! I can also customize cupcakes, cookies, brownies, cakes with special frostings & fillings, or take requests for custom specialty cakes! How may I assist you today? ✨",
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  orderSnapshot: INITIAL_ORDER_DATA,
  isOrderComplete: false,
};

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [orderData, setOrderData] = useState<OrderData>(INITIAL_ORDER_DATA);
  const [isOrderComplete, setIsOrderComplete] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modals state
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isPastOrdersOpen, setIsPastOrdersOpen] = useState<boolean>(false);
  const [isWorkspaceHubOpen, setIsWorkspaceHubOpen] = useState<boolean>(false);
  const [submittedOrder, setSubmittedOrder] = useState<PastOrder | null>(null);

  // Saved history in localStorage
  const [pastOrders, setPastOrders] = useState<PastOrder[]>(() => {
    try {
      const saved = localStorage.getItem('vendel_bakes_past_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });


  useEffect(() => {
    try {
      localStorage.setItem('vendel_bakes_past_orders', JSON.stringify(pastOrders));
    } catch (e) {
      console.error("Failed to save past orders to localStorage:", e);
    }
  }, [pastOrders]);

  // Dynamic quick prompts generation
  const getDynamicQuickPrompts = (): string[] => {
    const hasItems = orderData.items.length > 0 || (orderData.specialtyItems && orderData.specialtyItems.length > 0);
    if (!hasItems) {
      return [
        "Order Daily Special: Pistachio & Peach Tiramisu ($7.50)",
        "Inquire about a custom specialty cake 🍰",
        "Order 6 cupcakes with vanilla frosting & raspberry filling 🧁",
        "I'd like 6 choc chip cookies & 2 brownies"
      ];
    }
    if (!orderData.customerName) {
      return [
        "My name is Sarah Johnson",
        "I'm Alex Smith",
        "Order is under David Miller"
      ];
    }
    if (!orderData.contactInfo) {
      return [
        "My phone number is (555) 234-5678",
        "You can reach me at sarah@example.com",
        "Contact me at 555-0192"
      ];
    }
    if (!orderData.pickupDate) {
      return [
        "Pickup tomorrow at 3:00 PM",
        "I'll pick up on Saturday at 2:00 PM",
        "Pickup today at 5:30 PM"
      ];
    }
    return [
      "Add 2 tiramisu cups to my order",
      "Add cream cheese frosting and gold sprinkles",
      "Change pickup to tomorrow at 4:00 PM",
      "Please confirm my full order details"
    ];
  };

  const handleSendMessage = async (userText: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: userText,
      timestamp,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      // Format messages history for the API payload
      const payloadMessages = updatedMessages.map((m) => ({
        role: m.role,
        content: m.text,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: payloadMessages,
          currentOrderData: orderData,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data = await res.json();

      // Extract new response
      const botReply = data.friendlyReply || "Thanks! I've updated your order details.";
      const newOrderData: OrderData = data.orderData || orderData;
      const newIsComplete: boolean = Boolean(data.isOrderComplete);

      setOrderData(newOrderData);
      setIsOrderComplete(newIsComplete);

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        text: botReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        orderSnapshot: newOrderData,
        isOrderComplete: newIsComplete,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error("Chat error:", err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        text: "Oh sugar! 🍩 I had a quick hiccup processing that. Could you try sending that again?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Submit order to kitchen
  const handleSubmitOrder = () => {
    if (!isOrderComplete) return;

    let subtotal = 0;
    orderData.items.forEach((item) => {
      const cat = (item.itemName || '').toLowerCase();
      const unitPrice = CATEGORY_PRICE_MAP[cat] || 4.00;
      subtotal += unitPrice * (item.quantity || 1);
    });
    if (orderData.specialtyItems) {
      orderData.specialtyItems.forEach((sp) => {
        subtotal += 45.00 * (sp.quantity || 1);
      });
    }
    const totalAmount = subtotal * 1.08;

    const newOrder: PastOrder = {
      id: `#VB-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      orderData: orderData,
      totalAmount: totalAmount,
      status: 'Preparing',
    };

    // Save to Firestore asynchronously
    saveOrderToFirestore(newOrder).catch((err) => {
      console.error("Firestore order save error:", err);
    });

    setPastOrders((prev) => [newOrder, ...prev]);
    setSubmittedOrder(newOrder);
  };

  const handleResetChatAndOrder = () => {
    setOrderData(INITIAL_ORDER_DATA);
    setIsOrderComplete(false);
    setMessages([
      {
        ...INITIAL_WELCOME_MESSAGE,
        id: `welcome-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleClearPastOrders = () => {
    setPastOrders([]);
  };

  const lastBotReply = [...messages].reverse().find((m) => m.role === 'model')?.text || '';

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2C2621] font-sans flex flex-col antialiased">
      {/* Top Navigation */}
      <Navbar
        onOpenMenu={() => setIsMenuOpen(true)}
        onOpenPastOrders={() => setIsPastOrdersOpen(true)}
        onOpenWorkspaceHub={() => setIsWorkspaceHubOpen(true)}
        onOpenJsonInspector={() => {
          setIsWorkspaceHubOpen(true);
        }}
        activeOrderCount={pastOrders.length}
      />

      {/* Hero Editorial Announcement Ribbon */}
      <div className="bg-[#2C2621] text-white text-[10px] font-sans uppercase tracking-[0.2em] py-2.5 px-4 text-center border-b border-[#E5E2DB] flex items-center justify-center gap-2">
        <span className="text-[#BF6A4E]">★</span>
        <span className="font-semibold">
          Vendel Bakes Confectionery Desk — Chat with our artisanal assistant to customize your order
        </span>
        <span className="text-[#BF6A4E]">★</span>
      </div>

      {/* Main Workspace Layout (2 Columns on large screens) */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Chat (7 cols) */}
        <section className="lg:col-span-7 h-[680px] sm:h-[720px] flex flex-col">
          <ChatContainer
            messages={messages}
            isLoading={isLoading}
            onSendMessage={handleSendMessage}
            onResetChat={handleResetChatAndOrder}
            quickPrompts={getDynamicQuickPrompts()}
          />
        </section>

        {/* Right Column: Live Structured Order Ticket & Schema Inspector (5 cols) */}
        <section className="lg:col-span-5 h-[680px] sm:h-[720px] flex flex-col">
          <OrderExtractionTicket
            orderData={orderData}
            isOrderComplete={isOrderComplete}
            onSubmitOrder={handleSubmitOrder}
            onResetOrder={handleResetChatAndOrder}
            lastBotReply={lastBotReply}
            onUpdateOrderData={(updatedData) => {
              setOrderData(updatedData);
              const hasItems = updatedData.items.length > 0 || (updatedData.specialtyItems && updatedData.specialtyItems.length > 0);
              setIsOrderComplete(Boolean(updatedData.customerName?.trim() && updatedData.contactInfo?.trim() && updatedData.pickupDate?.trim() && hasItems));
            }}
          />
        </section>
      </main>

      {/* Bakery Modals */}
      <MenuModal
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onSelectQuickOrder={(prompt) => {
          handleSendMessage(prompt);
        }}
      />

      <PastOrdersModal
        isOpen={isPastOrdersOpen}
        onClose={() => setIsPastOrdersOpen(false)}
        orders={pastOrders}
        onClearHistory={handleClearPastOrders}
        onSelectOrderToView={(order) => {
          setSubmittedOrder(order);
          setIsPastOrdersOpen(false);
        }}
      />

      <OrderReceiptModal
        isOpen={Boolean(submittedOrder)}
        onClose={() => setSubmittedOrder(null)}
        order={submittedOrder}
        onNewOrder={handleResetChatAndOrder}
      />

      <WorkspaceHubModal
        isOpen={isWorkspaceHubOpen}
        onClose={() => setIsWorkspaceHubOpen(false)}
        pastOrders={pastOrders}
      />
    </div>
  );
}
