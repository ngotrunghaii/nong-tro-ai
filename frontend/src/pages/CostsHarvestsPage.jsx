import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLedgerRequestScope } from '../hooks/useLedgerRequestScope';
import { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import {
  Wallet, Wheat, TrendingUp, DollarSign, Search, Plus,
  BarChart3, CheckCircle2, Clock, Leaf, CalendarDays, MapPin, Database, AlertCircle,
  Pencil, Trash2, ChevronLeft, ChevronRight
} from 'lucide-react';
import apiClient from '../services/apiClient';
import ExpenseFormModal from '../components/costs/ExpenseFormModal';
import HarvestFormModal from '../components/costs/HarvestFormModal';
import {
  LEDGER_ROUNDING_NOTE, formatLedgerMoney,
  formatHarvestQuantity,
  formatHarvestUnitPrice,
  summarizeHarvestQuantities,
  formatHarvestQuantitySummary,
} from '../utils/harvestUnits';
import { readLedgerSummary } from '../utils/ledgerSummary';
import { applySavedRecord, deleteErrorMessage, isStaleDelete } from '../utils/recordConflict';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = formatLedgerMoney;

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ icon: Icon, iconBg, label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between h-[110px]">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          <Icon size={20} />
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-0.5">{label}</p>
        <p className="text-xl font-extrabold text-slate-900 leading-tight">{value}</p>
      </div>
    </div>
  );
}

function SectionTitle({ title, sub, icon: Icon, iconColor }) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2">
        {Icon && <Icon size={18} className={iconColor || "text-slate-500"} />}
        <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      </div>
      {sub && <p className="text-sm text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const PaginationControls = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="px-4 py-3 bg-white border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm text-slate-600">
      <div className="font-medium text-slate-500">
        Tổng cộng {pagination.totalItems} bản ghi
      </div>
      <div className="flex items-center gap-2">
        <button
          aria-label="Trang trước"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={!pagination.hasPrevPage}
          className="p-1 sm:px-2 sm:py-1 rounded bg-white border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors flex items-center font-medium"
        >
          <ChevronLeft size={16} className="sm:mr-1" />
          <span className="hidden sm:inline">Trang trước</span>
        </button>
        <span className="font-semibold px-2">Trang {pagination.page} / {pagination.totalPages}</span>
        <button
          aria-label="Trang sau"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={!pagination.hasNextPage}
          className="p-1 sm:px-2 sm:py-1 rounded bg-white border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors flex items-center font-medium"
        >
          <span className="hidden sm:inline">Trang sau</span>
          <ChevronRight size={16} className="sm:ml-1" />
        </button>
      </div>
    </div>
  );
};

export default function CostsHarvestsPageRoute() {
 const { sessionRevision, user } = useAuth();
 const location = useLocation();
 const resumeType = location.state?.draftUserId === String(user?.id || user?._id || '') ? location.state?.draftType : null;
 return <CostsHarvestsPage key={sessionRevision + '|' + location.key} resumeType={resumeType} />;
}

// Says why a list has no rows: still loading, failed, nothing matches, or nothing recorded yet.
function LedgerListNotice({ loading, error, onRetry, filtered, noMatch, none }) {
  if (error) return (
    <div role="alert" className="p-4 sm:p-6 text-center text-sm text-red-600">
      {error}{onRetry && <button type="button" onClick={onRetry} disabled={loading} className="ml-2 min-h-[36px] font-bold underline disabled:opacity-50">Thử lại</button>}
    </div>
  );
  return <div className="p-8 text-center text-slate-400 text-sm">{loading ? 'Đang tải...' : filtered ? noMatch : none}</div>;
}

const emptyExpenses={items:[],summary:{totalAmount:0,totalItems:0}};
const emptyHarvests={items:[],summary:{totalQuantity:0,totalRevenue:0,totalItems:0,quantities:[]}};

function CostsHarvestsPage({ resumeType }) {
 const scope=useLedgerRequestScope();
 const [insightsRevision, setInsightsRevision] = useState(0);
 const refreshInsights = () => setInsightsRevision(value => value + 1);
 const [search,setSearch]=useState(''),[areas,setAreas]=useState([]),[selectedAreaId,setSelectedAreaId]=useState('');
 const [expenses,setExpenses]=useState(emptyExpenses),[harvests,setHarvests]=useState(emptyHarvests);
 const [expensePage,setExpensePage]=useState(1),[harvestPage,setHarvestPage]=useState(1);
 const expensePageRef=useRef(1),harvestPageRef=useRef(1),viewRef=useRef('');
 useLayoutEffect(() => { viewRef.current=selectedAreaId+'|'+search; }, [selectedAreaId, search]);
 const [isLoading,setIsLoading]=useState(true);
 const [areasError,setAreasError]=useState(null),[expensesError,setExpensesError]=useState(null),[harvestsError,setHarvestsError]=useState(null);
 const [isExpenseModalOpen,setIsExpenseModalOpen]=useState(resumeType === 'EXPENSE'),[isHarvestModalOpen,setIsHarvestModalOpen]=useState(resumeType === 'HARVEST');
 const [editingExpense,setEditingExpense]=useState(null),[editingHarvest,setEditingHarvest]=useState(null),[successToast,setSuccessToast]=useState('');
 const reloadAreas=useCallback((reset=false)=>{
  const ticket=scope.begin('areas');
  const readAreas=async()=>{const items=[];let page=1;while(true){const r=await apiClient.get('/cultivation-areas',{params:{page,limit:50}});if(!scope.current(ticket))return null;const data=r.data?.data;items.push(...(data?.items||[]));if(!data?.pagination?.hasNextPage&&!(page<data?.pagination?.totalPages))return items;page++;}};
  return readAreas().then(items=>{if(!items||!scope.current(ticket))return;setAreas(items);setAreasError(null);if(reset)setSelectedAreaId(items[0]?.id||items[0]?._id||'');if(!items.length)setIsLoading(false);}).catch(()=>{if(scope.current(ticket)){setAreasError('Không thể tải khu canh tác. Vui lòng thử lại.');setIsLoading(false);}});
 }, [scope]);
 useEffect(()=>{reloadAreas(true);},[reloadAreas]);
 const reloadExpenses=useCallback(async(areaId,page=expensePageRef.current)=>{
  if(!areaId)return;const ticket=scope.begin('expenses'),resource=viewRef.current;
  const current=()=>scope.current(ticket)&&resource===viewRef.current;
  try{
   while(true){
    const r=await apiClient.get('/cultivation-areas/'+areaId+'/expenses',{params:{page,limit:10,q:search||undefined}});if(!current())return;
    const data=r.data?.data||{...emptyExpenses},last=Math.max(1,data.pagination?.totalPages??page);
    if(page<=last){setExpenses(data);setExpensesError(null);return;}
    page=last;setExpensePage(page);expensePageRef.current=page; // the records of this page are gone
   }
  }catch{if(current())setExpensesError('Kh\u00f4ng th\u1ec3 t\u1ea3i chi ph\u00ed. Vui l\u00f2ng th\u1eed l\u1ea1i.');}
 }, [scope, search]);
 const reloadHarvests=useCallback(async(areaId,page=harvestPageRef.current)=>{
  if(!areaId)return;const ticket=scope.begin('harvests'),resource=viewRef.current;
  const current=()=>scope.current(ticket)&&resource===viewRef.current;
  try{
   while(true){
    const r=await apiClient.get('/cultivation-areas/'+areaId+'/harvests',{params:{page,limit:10,q:search||undefined}});if(!current())return;
    const data=r.data?.data||{...emptyHarvests},last=Math.max(1,data.pagination?.totalPages??page);
    if(page<=last){setHarvests(data);setHarvestsError(null);return;}
    page=last;setHarvestPage(page);harvestPageRef.current=page; // the records of this page are gone
   }
  }catch{if(current())setHarvestsError('Kh\u00f4ng th\u1ec3 t\u1ea3i thu ho\u1ea1ch. Vui l\u00f2ng th\u1eed l\u1ea1i.');}
 }, [scope, search]);
 const loadAllData=useCallback(async(areaId)=>{const ticket=scope.begin('load'),resource=viewRef.current;await Promise.all([reloadExpenses(areaId,1),reloadHarvests(areaId,1)]);if(scope.current(ticket)&&resource===viewRef.current)setIsLoading(false);}, [scope, reloadExpenses, reloadHarvests]);
 const resourceKey=selectedAreaId+'|'+search;
 const [loadedResource,setLoadedResource]=useState(resourceKey);
 if(loadedResource!==resourceKey){
  setLoadedResource(resourceKey);setIsLoading(true);setExpensesError(null);setHarvestsError(null);setSuccessToast('');setExpensePage(1);setHarvestPage(1);setExpenses(emptyExpenses);setHarvests(emptyHarvests);
 }
 useLayoutEffect(()=>{expensePageRef.current=1;harvestPageRef.current=1;},[resourceKey]);
 useEffect(()=>{if(selectedAreaId)loadAllData(selectedAreaId);},[selectedAreaId,loadAllData]);
 // A delete can finish after the search or area changed; the list on screen then is the one to reload.
 const reloadRef=useRef(null);
 useLayoutEffect(()=>{reloadRef.current={expenses:()=>reloadExpenses(selectedAreaId),harvests:()=>reloadHarvests(selectedAreaId)};},[selectedAreaId,reloadExpenses,reloadHarvests]);
 const retryAreas=()=>{setAreasError(null);if(!areas.length)setIsLoading(true);reloadAreas(!selectedAreaId);};
 const retryLists=async()=>{
  const ticket=scope.begin('load');setIsLoading(true);refreshInsights();
  await Promise.all([expensesError&&reloadExpenses(selectedAreaId),harvestsError&&reloadHarvests(selectedAreaId)]);
  if(scope.current(ticket))setIsLoading(false);
 };
 const showToast=message=>{const ticket=scope.begin('toast');setSuccessToast(message);scope.delay(ticket,()=>setSuccessToast(''),3000);};
 const handleExpenseSaved=saved=>{setExpenses(list=>({...list,items:applySavedRecord(list.items||[],saved)}));refreshInsights();setExpensePage(1);expensePageRef.current=1;reloadExpenses(selectedAreaId,1);showToast(editingExpense?'\u0110\u00e3 c\u1eadp nh\u1eadt chi ph\u00ed.':'\u0110\u00e3 ghi chi ph\u00ed m\u1edbi.');};
 const handleHarvestSaved=saved=>{setHarvests(list=>({...list,items:applySavedRecord(list.items||[],saved)}));refreshInsights();setHarvestPage(1);harvestPageRef.current=1;reloadHarvests(selectedAreaId,1);showToast(editingHarvest?'\u0110\u00e3 c\u1eadp nh\u1eadt thu ho\u1ea1ch.':'\u0110\u00e3 ghi thu ho\u1ea1ch m\u1edbi.');};
 const handleEditExpense=expense=>{setEditingExpense(expense);setIsExpenseModalOpen(true);};
 const handleEditHarvest=harvest=>{setEditingHarvest(harvest);setIsHarvestModalOpen(true);};
 const archive=async(record,flow)=>{
  if(!window.confirm('X\u00e1c nh\u1eadn x\u00f3a b\u1ea3n ghi?'))return;const ticket=scope.claim('archive-'+flow+'-'+(record.id||record._id)),resource=viewRef.current;if(!ticket)return;
  try{await apiClient.patch('/cultivation-areas/'+selectedAreaId+'/'+flow+'/'+(record.id||record._id)+'/archive',{version:record.version});if(!scope.current(ticket))return;refreshInsights();if(resource!==viewRef.current){await reloadRef.current[flow]();return;}showToast('\u0110\u00e3 x\u00f3a b\u1ea3n ghi.');if(flow==='expenses'){const page=expenses.items?.length===1&&expensePage>1?expensePage-1:expensePage;setExpensePage(page);expensePageRef.current=page;await reloadExpenses(selectedAreaId,page);}else{const page=harvests.items?.length===1&&harvestPage>1?harvestPage-1:harvestPage;setHarvestPage(page);harvestPageRef.current=page;await reloadHarvests(selectedAreaId,page);}}
  catch(err){
   if(scope.current(ticket)&&isStaleDelete(err)){refreshInsights();await reloadRef.current[flow]();}
   if(scope.current(ticket)&&resource===viewRef.current)window.alert(deleteErrorMessage(err,'X\u00f3a th\u1ea5t b\u1ea1i. Vui l\u00f2ng th\u1eed l\u1ea1i.'));
  }
  finally{scope.release(ticket);}
 };
 const handleDeleteExpense=expense=>archive(expense,'expenses'),handleDeleteHarvest=harvest=>archive(harvest,'harvests');
 const handleExpensePageChange=page=>{setExpensePage(page);expensePageRef.current=page;reloadExpenses(selectedAreaId,page);};
 const handleHarvestPageChange=page=>{setHarvestPage(page);harvestPageRef.current=page;reloadHarvests(selectedAreaId,page);};
 const selectedArea=areas.find(a=>(a.id||a._id)===selectedAreaId),selectedAreaName=selectedArea?.name||'';
 const filteredExpenses=Array.isArray(expenses?.items)?expenses.items:[],filteredHarvests=Array.isArray(harvests?.items)?harvests.items:[];
 const totalExpense=expenses?.summary?.totalAmount||0,totalRevenue=harvests?.summary?.totalRevenue||0,profit=totalRevenue-totalExpense;
 const harvestSummary=summarizeHarvestQuantities(harvests?.summary?.quantities||[{unit:'kg',quantity:harvests?.summary?.totalQuantity||0}]);
 const totalHarvestQuantityLabel=formatHarvestQuantitySummary(harvestSummary);
 // A total that could not be loaded is unknown, not zero.
 const expensesUnknown=!!areasError&&!areas.length||!!expensesError&&expenses===emptyExpenses,harvestsUnknown=!!areasError&&!areas.length||!!harvestsError&&harvests===emptyHarvests;
 const hasKeyword=!!search.trim();
 const expenseNotice=expensesError||filteredExpenses.length===0?<LedgerListNotice loading={isLoading} error={expensesError||(areas.length?null:areasError)} onRetry={expensesError?retryLists:null} filtered={hasKeyword} noMatch="Không tìm thấy khoản chi phí phù hợp" none="Chưa có khoản chi phí nào" />:null;
 const harvestNotice=harvestsError||filteredHarvests.length===0?<LedgerListNotice loading={isLoading} error={harvestsError||(areas.length?null:areasError)} onRetry={harvestsError?retryLists:null} filtered={hasKeyword} noMatch="Không tìm thấy đợt thu hoạch phù hợp" none="Chưa có dữ liệu thu hoạch" />:null;

  return (
    <div className="w-full px-6 py-6 space-y-6">

      {/* ── Dashboard Header Card ────────────────────────────────────────── */}
      <div className="rounded-3xl border border-slate-200 shadow-sm bg-gradient-to-r from-emerald-50 via-white to-lime-50 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          {/* Left: Title area */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Wallet size={20} className="text-emerald-600" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full">
                Chi phí &amp; Thu hoạch
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mt-3">
              Quản lý chi phí &amp; thu hoạch
            </h1>
            <p className="text-slate-500 mt-1.5 text-sm max-w-lg">
              Theo dõi chi phí, sản lượng thu hoạch và hiệu quả kinh tế theo từng khu canh tác.
            </p>
            {/* Chips */}
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-sm">
                <CalendarDays size={13} className="text-slate-400" /> Cập nhật mới nhất
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-sm">
                <MapPin size={13} className="text-slate-400" /> {areas.length || (!isLoading && !areasError) ? areas.length : '—'} khu canh tác
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full shadow-sm">
                <Database size={13} className="text-emerald-500" /> Dữ liệu thực
              </span>
            </div>
          </div>

          {/* Right: Action buttons */}
          <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full lg:w-auto">
            <button
              onClick={() => setIsExpenseModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-sm font-bold transition-colors border border-emerald-200 w-full sm:w-auto"
            >
              <Plus size={15} /> Ghi chi phí
            </button>
            <button
              onClick={() => { setEditingHarvest(null); setIsHarvestModalOpen(true); }}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-sm font-bold transition-colors shadow-sm w-full sm:w-auto"
            >
              <Plus size={15} /> Ghi thu hoạch
            </button>
          </div>
        </div>
      </div>

      {successToast && (
        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-200 flex items-center gap-2 font-semibold text-sm">
          <span>✓</span> {successToast}
        </div>
      )}

      {areasError && (
        <div role="alert" className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center gap-2">
          <AlertCircle size={20} className="shrink-0" />
          <span>{areasError}</span>
          <button type="button" onClick={retryAreas} className="ml-auto shrink-0 px-2 min-h-[36px] font-bold underline">Thử lại</button>
        </div>
      )}

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <p className="text-xs text-slate-500">Phạm vi: {areas.find(a => (a.id || a._id) === selectedAreaId)?.name || 'Chưa chọn khu'}; tổng theo toàn bộ bộ lọc. {LEDGER_ROUNDING_NOTE}</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <StatCard icon={Wallet} iconBg="bg-red-100 text-red-600" label="Chi phí khu vực" value={expensesUnknown ? '—' : fmt(totalExpense)} />
        <StatCard icon={Wheat} iconBg="bg-amber-100 text-amber-600" label="Sản lượng khu vực" value={harvestsUnknown ? '—' : totalHarvestQuantityLabel} />
        <StatCard icon={DollarSign} iconBg="bg-blue-100 text-blue-600" label="Doanh thu khu vực" value={harvestsUnknown ? '—' : fmt(totalRevenue)} />
        <StatCard icon={TrendingUp} iconBg="bg-emerald-100 text-emerald-600" label="Lợi nhuận dự kiến" value={expensesUnknown || harvestsUnknown ? '—' : fmt(profit)} />
      </div>

      {/* ── Filter Bar ───────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-3 sm:p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center w-full">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm giao dịch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/20 min-h-[44px]"
            />
          </div>
          <select
            value={selectedAreaId}
            onChange={(e) => setSelectedAreaId(e.target.value)}
            className="w-full sm:w-auto sm:max-w-[50%] px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm font-semibold text-slate-700 focus:outline-none focus:border-emerald-500 min-h-[44px] cursor-pointer"
          >
            {areas.length === 0 && <option value="">{areasError ? 'Chưa tải được khu canh tác' : isLoading ? 'Đang tải khu canh tác...' : 'Không có khu canh tác'}</option>}
            {areas.map(a => (
              <option key={a.id || a._id} value={a.id || a._id}>{a.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Tables & Mobile Cards row ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">

        {/* Cost section */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col min-h-[280px]">
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex justify-between items-center">
            <SectionTitle title="Chi phí gần đây" icon={Wallet} iconColor="text-red-500" />
            {isLoading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-600"></div>}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto flex-1">
            {expenseNotice}
            {filteredExpenses.length > 0 && (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wide border-b border-slate-100">
                    <th className="text-left px-5 py-3">Hạng mục</th>
                    <th className="text-left px-3 py-3">Khu</th>
                    <th className="text-right px-3 py-3">Số tiền</th>
                    <th className="text-center px-3 py-3">Ngày</th>
                    <th className="text-center px-3 py-3">T.Thái</th>
                    <th className="text-center px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.map((c) => (
                    <tr key={c.id || c._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-5 py-3.5 font-bold text-slate-800">{c.title}</td>
                      <td className="px-3 py-3.5 text-slate-600">{selectedAreaName}</td>
                      <td className="px-3 py-3.5 text-right font-extrabold text-red-600 whitespace-nowrap">{fmt(c.amount)}</td>
                      <td className="px-3 py-3.5 text-center text-slate-500 whitespace-nowrap">{formatDate(c.expenseDate)}</td>
                      <td className="px-3 py-3.5 text-center whitespace-nowrap">
                        {c.paymentStatus === 'paid' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <CheckCircle2 size={12} /> Đã TT
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            <Clock size={12} /> Chờ TT
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleEditExpense(c)}
                            title="Sửa chi phí"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(c)}
                            title="Xóa chi phí"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Mobile Card View (md:hidden) */}
          <div className="md:hidden divide-y divide-slate-100 flex-1 p-2">
            {expenseNotice}
            {filteredExpenses.map((c) => (
              <div key={c.id || c._id} className="p-3 bg-slate-50/50 rounded-xl mb-2 border border-slate-100 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-slate-800 text-sm">{c.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(c.expenseDate)} • {selectedAreaName}</p>
                  </div>
                  <p className="font-black text-red-600 text-sm whitespace-nowrap">{fmt(c.amount)}</p>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 mt-1">
                  <div>
                    {c.paymentStatus === 'paid' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <CheckCircle2 size={12} /> Đã thanh toán
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                        <Clock size={12} /> Chưa thanh toán
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEditExpense(c)}
                      className="p-2 rounded-lg bg-emerald-50 text-emerald-700 min-w-[36px] min-h-[36px] flex items-center justify-center"
                      title="Sửa chi phí"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteExpense(c)}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 min-w-[36px] min-h-[36px] flex items-center justify-center"
                      title="Xóa chi phí"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <PaginationControls pagination={expenses?.pagination} onPageChange={handleExpensePageChange} />
          <div className="px-4 sm:px-6 py-3 bg-red-50/50 border-t border-red-100 text-xs sm:text-sm font-bold text-red-700 flex justify-end items-center">
            <span>Tổng chi phí: <span className="text-sm sm:text-base ml-1.5">{expensesUnknown ? '—' : fmt(totalExpense)}</span></span>
          </div>
        </div>

        {/* Harvest section */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col min-h-[280px]">
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex justify-between items-center">
            <SectionTitle title="Thu hoạch gần đây" icon={Wheat} iconColor="text-amber-500" />
            {isLoading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-600"></div>}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto flex-1">
            {harvestNotice}
            {filteredHarvests.length > 0 && (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wide border-b border-slate-100">
                    <th className="text-left px-5 py-3">Tiêu đề</th>
                    <th className="text-left px-3 py-3">Khu</th>
                    <th className="text-right px-3 py-3">Sản lượng</th>
                    <th className="text-right px-3 py-3">Đơn giá</th>
                    <th className="text-right px-3 py-3">Doanh thu</th>
                    <th className="text-center px-3 py-3">Ngày</th>
                    <th className="text-center px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHarvests.map((h) => (
                    <tr key={h.id || h._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-5 py-3.5 font-bold text-slate-800">{h.title}</td>
                      <td className="px-3 py-3.5 text-slate-600">{selectedAreaName}</td>
                      <td className="px-3 py-3.5 text-right text-slate-700 font-medium whitespace-nowrap">{formatHarvestQuantity(h.quantity, h.unit)}</td>
                      <td className="px-3 py-3.5 text-right text-slate-600 whitespace-nowrap">{formatHarvestUnitPrice(h.unitPrice, h.unit)}</td>
                      <td className="px-3 py-3.5 text-right font-extrabold text-emerald-700 whitespace-nowrap">{fmt(h.totalRevenue)}</td>
                      <td className="px-3 py-3.5 text-center text-slate-500 whitespace-nowrap">{formatDate(h.harvestDate)}</td>
                      <td className="px-2 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleEditHarvest(h)}
                            title="Sửa thu hoạch"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteHarvest(h)}
                            title="Xóa thu hoạch"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Mobile Card View (md:hidden) */}
          <div className="md:hidden divide-y divide-slate-100 flex-1 p-2">
            {harvestNotice}
            {filteredHarvests.map((h) => (
              <div key={h.id || h._id} className="p-3 bg-slate-50/50 rounded-xl mb-2 border border-slate-100 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-slate-800 text-sm">{h.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(h.harvestDate)} • {selectedAreaName}</p>
                  </div>
                  <p className="font-black text-emerald-700 text-sm whitespace-nowrap">{fmt(h.totalRevenue)}</p>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 mt-1">
                  <div className="text-xs text-slate-600">
                    <span className="font-bold">{formatHarvestQuantity(h.quantity, h.unit)}</span> • Đơn giá: {formatHarvestUnitPrice(h.unitPrice, h.unit)}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEditHarvest(h)}
                      className="p-2 rounded-lg bg-emerald-50 text-emerald-700 min-w-[36px] min-h-[36px] flex items-center justify-center"
                      title="Sửa thu hoạch"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteHarvest(h)}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 min-w-[36px] min-h-[36px] flex items-center justify-center"
                      title="Xóa thu hoạch"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <PaginationControls pagination={harvests?.pagination} onPageChange={handleHarvestPageChange} />
          <div className="px-4 sm:px-6 py-3 bg-emerald-50/50 border-t border-emerald-100 text-xs sm:text-sm font-bold text-emerald-700 flex justify-end items-center">
            <span>Tổng doanh thu: <span className="text-sm sm:text-base ml-1.5">{harvestsUnknown ? '—' : fmt(totalRevenue)}</span></span>
          </div>
        </div>
      </div>

      <LedgerInsights
        key={JSON.stringify([search, insightsRevision])}
        areas={areas}
        selectedAreaId={selectedAreaId}
        search={search}
        loading={isLoading}
        areaError={areasError}
        refresh={areas.length ? refreshInsights : retryAreas}
      />
      {/* ── Expense Form Modal ────────────────────────────────────────────── */}
      {isExpenseModalOpen && (
        <ExpenseFormModal key={'expense|' + scope.sessionRevision + '|' + selectedAreaId}
          isOpen
          onClose={() => { setIsExpenseModalOpen(false); setEditingExpense(null); }}
          areas={areas}
          defaultAreaId={selectedAreaId}
          onSuccess={handleExpenseSaved}
          onAreasRefresh={reloadAreas}
          editingExpense={editingExpense}
        />
      )}

      {/* ── Harvest Form Modal ────────────────────────────────────────────── */}
      {isHarvestModalOpen && (
        <HarvestFormModal key={'harvest|' + scope.sessionRevision + '|' + selectedAreaId}
          isOpen
          onClose={() => { setIsHarvestModalOpen(false); setEditingHarvest(null); }}
          areas={areas}
          defaultAreaId={selectedAreaId}
          onSuccess={handleHarvestSaved}
          editingHarvest={editingHarvest}
        />
      )}
    </div>
  );
}

function LedgerInsights({ areas, selectedAreaId, search, loading, areaError, refresh }) {
  const scope = useLedgerRequestScope('ledger-summary');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!areas.length) return;
    const ticket = scope.begin('summary');
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await apiClient.get('/cultivation-areas/ledger-summary', {
          params: { q: search || undefined }, signal: controller.signal,
        });
        if (scope.current(ticket)) setResult({ areas, rows: readLedgerSummary(response.data, areas) });
      } catch {
        if (scope.current(ticket) && !controller.signal.aborted) setResult({ areas, error: true });
      }
    };
    const timer = setTimeout(load, search ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [scope, areas, search]);

  const current = result?.areas === areas ? result : null;
  const rows = current?.rows;
  const selected = rows?.find(row => row.id === selectedAreaId);
  const months = selected?.months || [];
  const maxChartVal = Math.max(0, ...months.map(d => Math.max(d.cost, d.revenue)));
  const keyword = search ? ' · Áp dụng từ khóa tìm kiếm' : '';
  const status = !areas.length && !loading && !areaError
    ? <p className="text-sm text-slate-500">Chưa có khu canh tác.</p>
    : current?.error || (rows && !selected) || (!areas.length && areaError)
      ? <p role="alert" className="text-sm text-red-600">
          Không thể tải số liệu. <button type="button" className="font-bold underline" onClick={refresh}>Thử lại</button>
        </p>
      : <p role="status" className="text-sm text-slate-500">Đang tải số liệu...</p>;

  return (
    <>
      <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-8 relative">
        <div className="mb-2 lg:absolute lg:top-4 lg:right-4 inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
          <BarChart3 size={11} /> Khu đang chọn
        </div>
        <SectionTitle title="Biểu đồ chi phí & doanh thu theo tháng"
          sub={`6 tháng gần nhất, gồm tháng hiện tại · ${selected?.name || 'Khu đang chọn'}${keyword}`} />
        {!selected ? status : (
          <>
            <div className="flex gap-4 mb-6 text-xs font-bold">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-400 inline-block" /> Chi phí</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Doanh thu</span>
            </div>
            <div className="flex items-end gap-4 h-56 overflow-x-auto pb-2">
              {months.map((d) => {
                const costPct = maxChartVal ? (d.cost / maxChartVal) * 100 : 0;
                const revPct = maxChartVal ? (d.revenue / maxChartVal) * 100 : 0;
                return (
                  <div key={d.month} className="flex-1 min-w-[70px] flex flex-col items-center gap-2">
                    <div className="flex items-end gap-1.5 h-44 w-full justify-center">
                      <div
                        className="w-6 bg-red-400 rounded-t-md transition-all hover:opacity-80"
                        style={{ height: `${costPct}%` }}
                        title={`Chi phí: ${fmt(d.cost)}`}
                      />
                      <div
                        className="w-6 bg-emerald-500 rounded-t-md transition-all hover:opacity-80"
                        style={{ height: `${revPct}%` }}
                        title={`Doanh thu: ${fmt(d.revenue)}`}
                      />
                    </div>
                    <span className="text-xs text-slate-500 font-bold whitespace-nowrap">{d.month}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ── Area Efficiency ──────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-8 relative">
        <div className="mb-2 lg:absolute lg:top-4 lg:right-4 inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
          <BarChart3 size={11} /> Tất cả khu
        </div>
        <SectionTitle title="Hiệu quả theo khu canh tác"
          sub={`Tất cả khu đang theo dõi · Toàn bộ thời gian${keyword}. Biên lợi nhuận = lợi nhuận / doanh thu. Dấu — khi doanh thu bằng 0.`} />
        {!selected ? status : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            {rows.map((a) => (
              <div key={a.id} className="bg-slate-50/50 rounded-2xl border border-slate-100 p-5 hover:border-emerald-100 transition-colors">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shadow-sm">
                    <Leaf size={18} />
                  </div>
                  <h3 className="font-extrabold text-lg text-slate-900 wrap-anywhere">{a.name}</h3>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex flex-wrap gap-x-2 justify-between items-center">
                    <span className="text-slate-500 font-medium">Doanh thu</span>
                    <span className="font-bold text-slate-800">{fmt(a.revenue)}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-2 justify-between items-center">
                    <span className="text-slate-500 font-medium">Chi phí</span>
                    <span className="font-bold text-red-600">{fmt(a.cost)}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-2 justify-between items-center">
                    <span className="text-slate-500 font-medium">Lợi nhuận tạm tính</span>
                    <span className="font-bold text-emerald-700 text-base">{fmt(a.profit)}</span>
                  </div>
                  <div className="pt-4 mt-2 border-t border-slate-200 border-dashed">
                    <div className="flex flex-wrap gap-x-2 justify-between items-center mb-2">
                      <span className="text-slate-500 text-xs font-bold uppercase tracking-wide">Biên lợi nhuận</span>
                      <span className="font-extrabold text-emerald-600 text-lg">{a.rate == null ? '—' : a.rate.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + '%'}</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, a.rate ?? 0))}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
