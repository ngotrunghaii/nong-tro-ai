import React from 'react';
import { Wallet, Wheat, TrendingUp, Target, Plus } from 'lucide-react';

export default function CostsHarvestsPage() {
  const handleAlert = () => {
    alert('Chức năng này sẽ được bổ sung ở bước tiếp theo.');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Quản lý chi phí và thu hoạch</h1>
          <p className="text-slate-500 mt-2">Theo dõi các khoản chi, sản lượng thu hoạch và hiệu quả canh tác theo từng khu.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleAlert}
            className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-bold transition-colors shadow-sm"
          >
            <Plus size={16} /> Ghi chi phí
          </button>
          <button 
            onClick={handleAlert}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-sm font-bold transition-colors shadow-sm"
          >
            <Plus size={16} /> Ghi thu hoạch
          </button>
        </div>
      </div>

      <div className="bg-blue-50 text-blue-700 p-4 rounded-xl border border-blue-100 font-medium">
        Chức năng ghi chi phí và thu hoạch sẽ được bổ sung ở bước tiếp theo.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1 */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 mb-1">Tổng chi phí</p>
              <h3 className="text-2xl font-extrabold text-slate-900">0 đ</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
              <Wallet size={20} />
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 mb-1">Tổng thu hoạch</p>
              <h3 className="text-2xl font-extrabold text-slate-900">0 kg</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Wheat size={20} />
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 mb-1">Lợi nhuận dự kiến</p>
              <h3 className="text-2xl font-extrabold text-emerald-600">0 đ</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <TrendingUp size={20} />
            </div>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 mb-1">Giá hòa vốn</p>
              <h3 className="text-2xl font-extrabold text-slate-900">0 đ/kg</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
              <Target size={20} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
