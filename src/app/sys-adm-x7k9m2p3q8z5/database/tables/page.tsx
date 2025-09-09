'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, Filter, SortAsc, SortDesc, Zap, BarChart3, Wrench, Database, ChevronLeft, ChevronRight } from 'lucide-react';

interface TableRow {
  table_name: string;
  table_rows: number;
  size_mb: number;
  data_size_mb: number;
  index_size_mb: number;
  engine: string;
  table_collation: string;
  create_time: string;
  update_time: string;
}

export default function TablesManagementPage() {
  const [tables, setTables] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [engineFilter, setEngineFilter] = useState('all');
  const [sortField, setSortField] = useState<keyof TableRow>('size_mb');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [acting, setActing] = useState<string | null>(null);

  const fetchTables = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/admin/database?action=tables', {
        credentials: 'include'
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || `HTTP ${res.status}`);
      setTables(json.data.tables);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'فشل تحميل الجداول');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTables(); }, []);

  const engines = useMemo(() => {
    const set = new Set<string>();
    tables.forEach(t => set.add(t.engine));
    return Array.from(set).sort();
  }, [tables]);

  const filtered = useMemo(() => {
    return tables.filter(t =>
      t.table_name.toLowerCase().includes(search.toLowerCase()) &&
      (engineFilter === 'all' || t.engine === engineFilter)
    );
  }, [tables, search, engineFilter]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'asc' ? av - bv : bv - av;
      return String(av).localeCompare(String(bv)) * (sortDir === 'asc' ? 1 : -1);
    });
    return copy;
  }, [filtered, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paged = useMemo(() => sorted.slice((page - 1) * pageSize, page * pageSize), [sorted, page]);

  const act = async (action: 'optimize_table' | 'analyze_table' | 'repair_table', tableName: string) => {
    try {
      setActing(`${action}:${tableName}`);
      const res = await fetch('/api/admin/database', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action, data: { tableName } })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || `HTTP ${res.status}`);
      alert(json.message || 'تمت العملية بنجاح');
      fetchTables();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'فشلت العملية');
    } finally {
      setActing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600 dark:text-gray-300">جاري تحميل الجداول...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-6">
        <div className="font-medium text-red-700 dark:text-red-300">{error}</div>
        <button onClick={fetchTables} className="mt-3 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">إعادة المحاولة</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Database className="w-6 h-6" />
          الجداول
        </h1>
        <div className="text-sm text-gray-500">{filtered.length} من {tables.length} جدول</div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="relative w-full md:w-1/2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input value={search} onChange={e => { setPage(1); setSearch(e.target.value); }} placeholder="بحث عن جدول..." className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
          </div>
          <div className="flex items-center gap-3">
            <select value={engineFilter} onChange={e => { setPage(1); setEngineFilter(e.target.value); }} className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100">
              <option value="all">كل المحركات</option>
              {engines.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
            <select value={sortField} onChange={e => setSortField(e.target.value as keyof TableRow)} className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100">
              <option value="size_mb">الحجم</option>
              <option value="table_rows">السجلات</option>
              <option value="table_name">الاسم</option>
              <option value="engine">المحرك</option>
            </select>
            <button onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')} className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700">{sortDir === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}</button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {paged.map(t => (
          <div key={t.table_name} className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-600">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="font-semibold text-gray-900 dark:text-gray-100">{t.table_name}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.engine} • {t.table_collation}</div>
              </div>
              <div className="flex items-center gap-2">
                <button disabled={acting === `optimize_table:${t.table_name}`} onClick={() => act('optimize_table', t.table_name)} title="تحسين" className="p-2 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 hover:bg-blue-100 disabled:opacity-50"><Zap className="w-4 h-4" /></button>
                <button disabled={acting === `analyze_table:${t.table_name}`} onClick={() => act('analyze_table', t.table_name)} title="تحليل" className="p-2 rounded bg-green-50 dark:bg-green-900/20 text-green-600 hover:bg-green-100 disabled:opacity-50"><BarChart3 className="w-4 h-4" /></button>
                <button disabled={acting === `repair_table:${t.table_name}`} onClick={() => act('repair_table', t.table_name)} title="إصلاح" className="p-2 rounded bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 hover:bg-yellow-100 disabled:opacity-50"><Wrench className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">الحجم</span><span className="font-medium">{t.size_mb.toFixed(2)} MB</span></div>
              <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">السجلات</span><span className="font-medium">{t.table_rows.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">البيانات</span><span className="font-medium text-blue-600">{t.data_size_mb.toFixed(2)} MB</span></div>
              <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">الفهارس</span><span className="font-medium text-green-600">{t.index_size_mb.toFixed(2)} MB</span></div>
            </div>
            <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              <div>أنشئ: {t.create_time ? new Date(t.create_time).toLocaleDateString('ar-SA') : '—'}</div>
              <div>آخر تحديث: {t.update_time ? new Date(t.update_time).toLocaleDateString('ar-SA') : '—'}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="px-3 py-2 border rounded disabled:opacity-50"><ChevronRight className="w-4 h-4" /></button>
        <div className="text-sm">صفحة {page} من {totalPages}</div>
        <button disabled={page === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="px-3 py-2 border rounded disabled:opacity-50"><ChevronLeft className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

