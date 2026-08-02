import React, { useState, useEffect } from 'react';
import { X, FileSpreadsheet, ExternalLink, CheckCircle2, AlertCircle, LogOut, Loader2, RefreshCw } from 'lucide-react';
import { signInWithGoogle, signOutGoogle, getCachedAccessToken, getCurrentUser, initAuthListener } from '../lib/firebase';
import { exportAllOrdersToGoogleSheet } from '../lib/google-sheets';
import { PastOrder } from '../types';
import { User } from 'firebase/auth';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pastOrders: PastOrder[];
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  onClose,
  pastOrders,
}) => {
  const [user, setUser] = useState<User | null>(getCurrentUser());
  const [accessToken, setAccessToken] = useState<string | null>(getCachedAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuthListener(
      (u, token) => {
        setUser(u);
        setAccessToken(token || getCachedAccessToken());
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
    setErrorMessage(null);
    try {
      const res = await signInWithGoogle();
      setUser(res.user);
      setAccessToken(res.accessToken);
    } catch (err: any) {
      setErrorMessage(err.message || 'Google sign in failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setUser(null);
    setAccessToken(null);
    setExportMessage(null);
    setSheetUrl(null);
  };

  const handleExportAll = async () => {
    const token = accessToken || getCachedAccessToken();
    if (!token) {
      setErrorMessage('Please sign in with Google first to authorize Google Sheets.');
      return;
    }
    if (pastOrders.length === 0) {
      setExportMessage('No orders available to export. Place an order first!');
      return;
    }

    setIsExporting(true);
    setErrorMessage(null);
    setExportMessage(null);

    try {
      const result = await exportAllOrdersToGoogleSheet(token, pastOrders);
      setSheetUrl(result.spreadsheetUrl);
      setExportMessage(`Successfully synced ${result.totalExported} order(s) to Google Sheets!`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to export orders to Google Sheets.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-[#E5E2DB] shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#FAF9F6] p-5 border-b border-[#E5E2DB] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#2C2621]">
                Google Sheets Integration
              </h2>
              <p className="text-[10px] font-sans uppercase tracking-widest text-[#8C847F] font-bold">
                Live Order Logging & Sync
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

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Status Box */}
          {user && accessToken ? (
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 text-emerald-900 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-sans font-bold uppercase tracking-wider">
                    Connected to Google Workspace
                  </span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="text-[10px] font-sans uppercase font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 underline"
                >
                  <LogOut className="w-3 h-3" />
                  Sign Out
                </button>
              </div>
              <p className="text-xs font-serif italic text-emerald-800">
                Signed in as <span className="font-sans font-semibold text-emerald-950">{user.email}</span>. Completed orders will automatically append to your "Vendel Bakes - Master Order Log" spreadsheet!
              </p>
            </div>
          ) : (
            <div className="p-5 bg-[#FAF9F6] border border-[#E5E2DB] text-center space-y-4">
              <div className="w-12 h-12 mx-auto bg-white border border-[#E5E2DB] flex items-center justify-center text-[#BF6A4E]">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-[#2C2621]">
                  Connect Google Sheets
                </h3>
                <p className="text-xs text-[#8C847F] max-w-sm mx-auto">
                  Authorize Google Sheets to instantly log customer bakery orders, track revenues, item quantities, and pickup schedules in real time.
                </p>
              </div>

              {/* Official Google Sign-in Button style */}
              <button
                onClick={handleSignIn}
                disabled={isLoggingIn}
                className="w-full sm:w-auto px-6 py-3 bg-white border border-[#DADCE0] hover:bg-gray-50 text-gray-700 font-sans font-semibold text-xs transition-all shadow-xs flex items-center justify-center gap-3 mx-auto disabled:opacity-60"
              >
                {isLoggingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#BF6A4E]" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                )}
                <span>Sign in with Google</span>
              </button>
            </div>
          )}

          {/* Action: Export past orders */}
          {user && accessToken && (
            <div className="space-y-4 pt-2 border-t border-[#E5E2DB]">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-serif font-bold text-[#2C2621] text-sm">
                    Sync Past Orders ({pastOrders.length})
                  </h4>
                  <p className="text-xs text-[#8C847F]">
                    Export all current local order records into your master spreadsheet.
                  </p>
                </div>
                <button
                  onClick={handleExportAll}
                  disabled={isExporting || pastOrders.length === 0}
                  className="px-4 py-2.5 bg-[#BF6A4E] hover:bg-[#2C2621] text-white font-sans text-xs uppercase tracking-wider font-bold transition-all flex items-center gap-2 shadow-xs disabled:opacity-50"
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>Batch Sync</span>
                </button>
              </div>

              {exportMessage && (
                <div className="p-3 bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 flex items-center justify-between">
                  <span>{exportMessage}</span>
                  {sheetUrl && (
                    <a
                      href={sheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-emerald-900 underline flex items-center gap-1 shrink-0 ml-2"
                    >
                      <span>Open Sheet</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Error message */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 text-rose-800 text-xs border border-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E2DB] flex items-center justify-between text-[11px] text-[#8C847F]">
          <span>Sheet Name: <strong>Vendel Bakes - Master Order Log</strong></span>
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
