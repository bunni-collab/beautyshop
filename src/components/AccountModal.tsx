import {
  ArrowRight,
  Heart,
  HeadphonesIcon,
  LayoutDashboard,
  LogOut,
  PackageSearch,
  ShoppingBag,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { CustomerAccount } from '../types.ts';

interface AccountModalProps {
  open: boolean;
  customer: CustomerAccount | null;
  onClose: () => void;
  onNavigate: (path: string) => void;
  onContinueGuest: () => void;
  onLogout: () => Promise<void> | void;
}

export function AccountModal({
  open,
  customer,
  onClose,
  onNavigate,
  onContinueGuest,
  onLogout,
}: AccountModalProps) {
  if (!open) return null;

  const go = (path: string) => {
    onClose();
    onNavigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24060A]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Account"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFBF7] border border-[#E2D3C4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#3A0C12] px-6 py-4 text-[#F7EFE6]">
          <div className="flex items-center gap-2.5">
            <User className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="font-serif text-lg tracking-wide">
              {customer ? 'My Account' : 'Welcome to ORIFLAME'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account menu"
            className="text-[#F7EFE6]/80 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {customer ? (
            <>
              <div className="border-b border-[#E2D3C4] pb-4">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#B76E79]">Signed In</p>
                <p className="font-serif text-2xl text-[#2A0E12] mt-0.5">{customer.name}</p>
                <p className="text-xs text-[#6C4D52] mt-0.5">
                  {customer.email}
                  {customer.phone ? ` · ${customer.phone}` : ''}
                </p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => go('/customer-dashboard.html')}
                  className="w-full flex items-center justify-between border border-[#E2D3C4] bg-white px-4 py-3 text-sm text-[#2A0E12] hover:border-[#B76E79] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <LayoutDashboard className="h-4 w-4 text-[#9E4A5C]" />
                    My Dashboard
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#B76E79]" />
                </button>
                <button
                  type="button"
                  onClick={() => go('/my-orders.html')}
                  className="w-full flex items-center justify-between border border-[#E2D3C4] bg-white px-4 py-3 text-sm text-[#2A0E12] hover:border-[#B76E79] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <ShoppingBag className="h-4 w-4 text-[#9E4A5C]" />
                    My Orders
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#B76E79]" />
                </button>
                <button
                  type="button"
                  onClick={() => go('/wishlist.html')}
                  className="w-full flex items-center justify-between border border-[#E2D3C4] bg-white px-4 py-3 text-sm text-[#2A0E12] hover:border-[#B76E79] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Heart className="h-4 w-4 text-[#9E4A5C]" />
                    My Wishlist
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#B76E79]" />
                </button>
                <button
                  type="button"
                  onClick={() => go('/support-tickets.html')}
                  className="w-full flex items-center justify-between border border-[#E2D3C4] bg-white px-4 py-3 text-sm text-[#2A0E12] hover:border-[#B76E79] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <HeadphonesIcon className="h-4 w-4 text-[#9E4A5C]" />
                    Support Tickets
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#B76E79]" />
                </button>
                <button
                  type="button"
                  onClick={() => go('/track-order.html')}
                  className="w-full flex items-center justify-between border border-[#E2D3C4] bg-white px-4 py-3 text-sm text-[#2A0E12] hover:border-[#B76E79] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <PackageSearch className="h-4 w-4 text-[#9E4A5C]" />
                    Track My Order
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#B76E79]" />
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await onLogout();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 border border-[#B4234E]/30 bg-[#FFF5F7] py-2.5 text-xs uppercase tracking-[0.12em] text-[#9E4A5C] hover:bg-[#FAE8EE] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-[#6C4D52]">
                Sign in to save addresses, view order history, and manage support tickets — or continue shopping as a guest anytime.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => go('/login.html')}
                  className="w-full flex items-center justify-between bg-[#4A0F16] px-4 py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#F7EFE6] hover:bg-[#24060A] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <User className="h-4 w-4 text-[#D4AF37]" />
                    Sign In
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => go('/register.html')}
                  className="w-full flex items-center justify-between border border-[#4A0F16] bg-white px-4 py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#3A0C12] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <UserPlus className="h-4 w-4 text-[#9E4A5C]" />
                    Create Account
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#9E4A5C]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onContinueGuest();
                  }}
                  className="w-full flex items-center justify-between border border-[#E2D3C4] bg-[#F7EFE6]/60 px-4 py-3 text-xs font-medium uppercase tracking-[0.1em] text-[#2A0E12] hover:border-[#B76E79] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="h-4 w-4 text-[#6C4D52]" />
                    Continue as Guest
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#6C4D52]" />
                </button>
              </div>

              <div className="border-t border-[#E2D3C4] pt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => go('/track-order.html')}
                  className="flex items-center justify-center gap-1.5 border border-[#E2D3C4] bg-white py-2.5 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-[#3A0C12] hover:border-[#B76E79] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <PackageSearch className="h-3.5 w-3.5 text-[#9E4A5C]" />
                  Track My Order
                </button>
                <button
                  type="button"
                  onClick={() => go('/customer-support.html')}
                  className="flex items-center justify-center gap-1.5 border border-[#E2D3C4] bg-white py-2.5 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-[#3A0C12] hover:border-[#B76E79] hover:bg-[#FFF5F7] transition-colors cursor-pointer"
                >
                  <HeadphonesIcon className="h-3.5 w-3.5 text-[#9E4A5C]" />
                  Support
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
