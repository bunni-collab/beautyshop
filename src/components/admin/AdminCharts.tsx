import { useState } from 'react';
import type { OrderStatus } from '../../types.ts';
import { formatPKR } from '../../utils/format.ts';

export function DailySalesChart({
  data,
}: {
  data: { label: string; amount: number; orders: number }[];
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxAmt = Math.max(1000, ...data.map((d) => d.amount));

  return (
    <div className="bg-white border border-[#F0CFD8] rounded-xl p-5 shadow-xs">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="font-serif text-lg text-[#4A1525]">Daily Sales (Last 7 Days)</h3>
          <p className="text-xs text-[#8C5B69]">Live order totals excluding cancelled orders</p>
        </div>
        {hovered !== null && data[hovered] && (
          <div className="text-right text-xs tabular-nums">
            <span className="font-medium text-[#9E4A5C]">{data[hovered].label}</span>
            <span className="mx-1.5 text-[#C79BA6]">·</span>
            <span className="font-semibold text-[#4A1525]">{formatPKR(data[hovered].amount)}</span>
            <span className="ml-1.5 text-[#8C5B69]">({data[hovered].orders} orders)</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-7 gap-2 md:gap-4 h-44 items-end border-b border-[#F0CFD8] pb-2">
        {data.map((d, i) => {
          const pct = Math.max(d.amount > 0 ? 8 : 3, (d.amount / maxAmt) * 100);
          const isHov = hovered === i;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="flex flex-col items-center justify-end h-full group cursor-pointer"
            >
              <span className={`mb-1.5 text-[10px] tabular-nums transition-opacity ${isHov ? 'opacity-100 text-[#4A1525] font-medium' : 'opacity-0'}`}>
                {d.amount > 0 ? `${Math.round(d.amount / 1000)}k` : '0'}
              </span>
              <div
                className={`w-full max-w-[42px] rounded-t-md transition-all duration-200 ${
                  d.amount > 0
                    ? isHov
                      ? 'bg-[#8F3B51]'
                      : 'bg-gradient-to-t from-[#B76E79] to-[#DFB0A8]'
                    : 'bg-[#F6E4E9]'
                }`}
                style={{ height: `${pct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-7 gap-2 md:gap-4 pt-2 text-center text-[11px] text-[#8C5B69]">
        {data.map((d) => (
          <span key={d.label}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: '#D8A49B',
  Confirmed: '#B76E79',
  Processing: '#9E4A5C',
  Packed: '#7A2E44',
  Shipped: '#4A1525',
  'Out for Delivery': '#6A1B3D',
  Delivered: '#1D7A5F',
  Cancelled: '#C2AAB0',
  Returned: '#8C5B69',
  'Delivery Failed': '#B4234E',
};

export function OrderStatusChart({
  data,
}: {
  data: { status: OrderStatus; count: number }[];
}) {
  const total = Math.max(1, data.reduce((s, d) => s + d.count, 0));

  return (
    <div className="bg-white border border-[#F0CFD8] rounded-xl p-5 shadow-xs">
      <h3 className="font-serif text-lg text-[#4A1525]">Order Status Breakdown</h3>
      <p className="text-xs text-[#8C5B69] mb-5">Real-time order pipeline distribution</p>
      <div className="space-y-3">
        {data.map((item) => {
          const pct = Math.round((item.count / total) * 100);
          return (
            <div key={item.status} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[#4A1525]">{item.status}</span>
                <span className="tabular-nums text-[#8C5B69]">
                  {item.count} ({item.count === 0 ? 0 : pct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#F8E7EC] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${item.count === 0 ? 0 : Math.max(4, pct)}%`, backgroundColor: STATUS_COLORS[item.status] }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
