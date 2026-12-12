import React, { useState, useEffect } from 'react';
import {
  X,
  FileSpreadsheet,
  Calendar,
  Mail,
  CheckSquare,
  LogOut,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Flame,
  ShieldCheck,
  Lock
} from 'lucide-react';
import { signInWithGoogle, signOutGoogle, getCachedAccessToken, getCurrentUser, initAuthListener } from '../lib/firebase';
import { exportAllOrdersToGoogleSheet } from '../lib/google-sheets';
import { createCalendarPickupReminder, sendGmailOrderConfirmation, createGoogleKitchenTask } from '../lib/google-workspace';
import { PastOrder } from '../types';
import { User } from 'firebase/auth';

interface WorkspaceHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  pastOrders: PastOrder[];
}

export const WorkspaceHubModal: React.FC<WorkspaceHubModalProps> = ({
  isOpen,
  onClose,
  pastOrders,
}) => {
  const [user, setUser] = useState<User | null>(getCurrentUser());
  const [accessToken, setAccessToken] = useState<string | null>(getCachedAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'sheets' | 'calendar' | 'gmail' | 'tasks'>('overview');

  // Action status
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Email state for test email
  const [emailAddress, setEmailAddress] = useState('');

  useEffect(() => {
    const unsubscribe = initAuthListener(
      (u, token) => {
        setUser(u);
        setAccessToken(token || getCachedAccessToken());
        if (u?.email) setEmailAddress(u.email);
      },
      () => {
        setUser(null);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setActionError(null);
    try {
      const res = await signInWithGoogle();
      setUser(res.user);
      setAccessToken(res.accessToken);
      if (res.user.email) setEmailAddress(res.user.email);
    } catch (err: any) {
      setActionError(err.message || 'Google Admin sign in failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setUser(null);
    setAccessToken(null);
    setActionSuccess(null);
  };

  const latestOrder = pastOrders.length > 0 ? pastOrders[0] : null;

  const handleSyncSheets = async () => {
    const token = accessToken || getCachedAccessToken();
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await exportAllOrdersToGoogleSheet(token, pastOrders);
      setActionSuccess(`Synced ${res.totalExported} orders to Google Sheets!`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to sync with Google Sheets.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTestCalendar = async () => {
    const token = accessToken || getCachedAccessToken();
    if (!token || !latestOrder) {
      if (!latestOrder) setActionError('No orders available to schedule. Create an order first!');
      return;
    }
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await createCalendarPickupReminder(token, latestOrder);
      setActionSuccess(`Pickup reminder added to Google Calendar!`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to create Calendar event.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTestGmail = async () => {
    const token = accessToken || getCachedAccessToken();
    if (!token || !latestOrder) {
      if (!latestOrder) setActionError('No orders available to send confirmation. Create an order first!');
      return;
    }
    if (!emailAddress) {
      setActionError('Please enter a recipient email address.');
      return;
    }
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await sendGmailOrderConfirmation(token, emailAddress, latestOrder);
      setActionSuccess(`Order confirmation email sent to ${emailAddress} via Gmail!`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to send Gmail confirmation.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTestTasks = async () => {
    const token = accessToken || getCachedAccessToken();
    if (!token || !latestOrder) {
      if (!latestOrder) setActionError('No orders available. Create an order first!');
      return;
    }
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await createGoogleKitchenTask(token, latestOrder);
      setActionSuccess(`Kitchen baking task added to Google Tasks!`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to create Google Task.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-[#E5E2DB] shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#FAF9F6] p-5 border-b border-[#E5E2DB] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#2C2621] text-amber-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#2C2621] flex items-center gap-2">
                <span>Bakery Admin Portal</span>
                <span className="text-[10px] font-sans px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-widest font-bold">
                  Admin Google Auth
                </span>
              </h2>
              <p className="text-[10px] font-sans uppercase tracking-widest text-[#8C847F] font-bold">
                Google Workspace (Calendar • Gmail • Tasks • Sheets) & Firestore Management
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#8C847F] hover:text-[#2C2621] hover:bg-[#E8D5D0]/30 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#E5E2DB] bg-[#FAF9F6] px-4 overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview', icon: Flame },
            { id: 'calendar', label: 'Calendar', icon: Calendar },
            { id: 'gmail', label: 'Gmail', icon: Mail },
            { id: 'tasks', label: 'Tasks', icon: CheckSquare },
            { id: 'sheets', label: 'Sheets', icon: FileSpreadsheet },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-sans uppercase tracking-wider font-bold border-b-2 transition-all shrink-0 ${
                  activeTab === tab.id
                    ? 'border-[#BF6A4E] text-[#BF6A4E] bg-white'
                    : 'border-transparent text-[#8C847F] hover:text-[#2C2621]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Admin Auth Bar */}
          <div className="p-4 border border-[#E5E2DB] bg-[#FAF9F6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            {user ? (
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs font-serif font-bold text-[#2C2621]">
                    Bakery Admin Authenticated: <span className="text-[#BF6A4E]">{user.displayName || user.email}</span>
                  </p>
                  <p className="text-[10px] text-[#8C847F]">
                    Google Workspace APIs (Sheets, Calendar, Gmail, Tasks) unlocked for admin management.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Lock className="w-6 h-6 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-serif font-bold text-[#2C2621]">
                    Admin Sign-In Required for Google Workspace
                  </p>
                  <p className="text-[10px] text-[#8C847F]">
                    Google Authentication is reserved exclusively for the Bakery Admin/Manager account.
                  </p>
                </div>
              </div>
            )}

            {user ? (
              <button
                onClick={handleSignOut}
                className="px-3.5 py-2 bg-white border border-[#E5E2DB] hover:bg-rose-50 text-rose-800 text-xs font-sans uppercase tracking-wider font-semibold transition-all flex items-center gap-1.5 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out Admin
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                disabled={isLoggingIn}
                className="px-4 py-2.5 bg-[#2C2621] hover:bg-[#BF6A4E] text-white text-xs font-sans uppercase tracking-wider font-bold transition-all shadow-2xs flex items-center gap-2 disabled:opacity-50 shrink-0"
              >
                {isLoggingIn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />}
                <span>Admin Google Sign-In</span>
              </button>
            )}
          </div>

          {/* Alert feedback */}
          {actionSuccess && (
            <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-serif flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}
          {actionError && (
            <div className="p-3 bg-rose-50 text-rose-900 border border-rose-200 text-xs font-sans flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <h3 className="font-serif font-bold text-[#2C2621] text-sm">
                Active Integrations Status
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 border border-[#E5E2DB] bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-[#2C2621] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#BF6A4E]" />
                      Google Calendar
                    </span>
                    <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-[#8C847F]">
                    Schedules order pickup dates and notifications directly in Google Calendar.
                  </p>
                </div>

                <div className="p-4 border border-[#E5E2DB] bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-[#2C2621] flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#BF6A4E]" />
                      Gmail API
                    </span>
                    <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-[#8C847F]">
                    Dispatches formatted order receipts and updates via customer emails.
                  </p>
                </div>

                <div className="p-4 border border-[#E5E2DB] bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-[#2C2621] flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 text-[#BF6A4E]" />
                      Google Tasks
                    </span>
                    <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-[#8C847F]">
                    Automatically generates kitchen baking & prep item tasks for orders.
                  </p>
                </div>

                <div className="p-4 border border-[#E5E2DB] bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-[#2C2621] flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                      Google Sheets
                    </span>
                    <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-[#8C847F]">
                    Logs order line items, totals, and customer details into Master Sheets.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Calendar Tab */}
          {activeTab === 'calendar' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-[#2C2621]">
                  Google Calendar Pickup Reminders
                </h3>
                <p className="text-xs text-[#8C847F]">
                  Add order pickup appointments with custom reminders (email & popup) directly to Google Calendar.
                </p>
              </div>

              <div className="p-4 bg-[#FAF9F6] border border-[#E5E2DB] space-y-3">
                <p className="text-xs font-serif text-[#2C2621]">
                  Latest Order: <strong>{latestOrder ? `${latestOrder.orderData.customerName || 'Customer'} (#${latestOrder.id.slice(-6)})` : 'No orders yet'}</strong>
                </p>
                <button
                  onClick={handleTestCalendar}
                  disabled={actionLoading || !user || !latestOrder}
                  className="px-4 py-2.5 bg-[#BF6A4E] hover:bg-[#2C2621] text-white font-sans text-xs uppercase tracking-wider font-bold transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Calendar className="w-3.5 h-3.5" />}
                  <span>Add Reminder to Google Calendar</span>
                </button>
              </div>
            </div>
          )}

          {/* Gmail Tab */}
          {activeTab === 'gmail' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-[#2C2621]">
                  Gmail Confirmation Dispatcher
                </h3>
                <p className="text-xs text-[#8C847F]">
                  Send styled bakery receipt emails directly through your Gmail account to customers.
                </p>
              </div>

              <div className="p-4 bg-[#FAF9F6] border border-[#E5E2DB] space-y-3">
                <div>
                  <label className="block text-xs font-sans uppercase font-bold text-[#8C847F] mb-1">
                    Recipient Email Address:
                  </label>
                  <input
                    type="email"
                    value={emailAddress}
                    onChange={(e) => setEmailAddress(e.target.value)}
                    placeholder="customer@example.com"
                    className="w-full px-3 py-2 bg-white border border-[#E5E2DB] text-xs font-sans text-[#2C2621] focus:outline-hidden focus:border-[#BF6A4E]"
                  />
                </div>
                <button
                  onClick={handleTestGmail}
                  disabled={actionLoading || !user || !latestOrder}
                  className="px-4 py-2.5 bg-[#BF6A4E] hover:bg-[#2C2621] text-white font-sans text-xs uppercase tracking-wider font-bold transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                  <span>Send Confirmation via Gmail</span>
                </button>
              </div>
            </div>
          )}

          {/* Tasks Tab */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-[#2C2621]">
                  Google Tasks Kitchen Prep
                </h3>
                <p className="text-xs text-[#8C847F]">
                  Generate structured baking lists and task items in Google Tasks for your kitchen staff.
                </p>
              </div>

              <div className="p-4 bg-[#FAF9F6] border border-[#E5E2DB] space-y-3">
                <p className="text-xs font-serif text-[#2C2621]">
                  Target Order: <strong>{latestOrder ? `${latestOrder.orderData.customerName || 'Customer'} (${latestOrder.orderData.items.length} items)` : 'No orders available'}</strong>
                </p>
                <button
                  onClick={handleTestTasks}
                  disabled={actionLoading || !user || !latestOrder}
                  className="px-4 py-2.5 bg-[#BF6A4E] hover:bg-[#2C2621] text-white font-sans text-xs uppercase tracking-wider font-bold transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckSquare className="w-3.5 h-3.5" />}
                  <span>Create Kitchen Prep Task in Google Tasks</span>
                </button>
              </div>
            </div>
          )}

          {/* Sheets Tab */}
          {activeTab === 'sheets' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-[#2C2621]">
                  Master Order Log (Google Sheets)
                </h3>
                <p className="text-xs text-[#8C847F]">
                  Sync past and current orders to your "Vendel Bakes - Master Order Log" spreadsheet.
                </p>
              </div>

              <div className="p-4 bg-[#FAF9F6] border border-[#E5E2DB] space-y-3">
                <p className="text-xs font-serif text-[#2C2621]">
                  Total Local Orders: <strong>{pastOrders.length}</strong>
                </p>
                <button
                  onClick={handleSyncSheets}
                  disabled={actionLoading || !user || pastOrders.length === 0}
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-sans text-xs uppercase tracking-wider font-bold transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
                  <span>Sync All Orders to Google Sheets</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E2DB] flex items-center justify-between text-[11px] text-[#8C847F]">
          <span>Firebase Project: <strong>graphical-shelter-nbndl</strong></span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white border border-[#E5E2DB] hover:bg-gray-100 text-[#2C2621] font-sans font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
