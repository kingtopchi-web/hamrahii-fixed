import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Search,
  RefreshCw,
  Loader2,
  IndianRupee,
  User,
  CheckCircle2,
  Clock,
  XCircle,
  Wallet,
  Download,
  Phone,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import Axios from '../../services/axios';
import { api } from '../../services/api';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';

const STATUS_OPTIONS = [
  'ALL',
  'REQUESTED',
  'ACCEPTED',
  'PICKED_UP',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
];

const PAYMENT_OPTIONS = ['ALL', 'PAID', 'PAYMENT_PENDING', 'COD', 'ONLINE'];

const Parcels = () => {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [expandedRows, setExpandedRows] = useState({});

  const toggleRow = (id) =>
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));

  const fetchParcels = async () => {
    try {
      setLoading(true);
      const res = await Axios.get(api.admin.getAllParcels);
      if (res.data?.success) {
        setParcels(Array.isArray(res.data.data) ? res.data.data : []);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to fetch parcels');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParcels();
  }, []);

  const getParcelAmount = (parcel) =>
    Number(parcel?.amount ?? parcel?.fareDetails?.finalFare ?? 0);

  const getCommissionAmount = (parcel) =>
    Number(parcel?.commission ?? parcel?.platformFee ?? 0);

  const getStatusColor = (status) => {
    switch (status) {
      case 'REQUESTED':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'ACCEPTED':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'PICKED_UP':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'IN_TRANSIT':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'DELIVERED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'COMPLETED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'CANCELLED':
      case 'REJECTED':
        return 'bg-red-100 text-red-800 border-[#FCA5A5]';
      default:
        return 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0]';
    }
  };

  const formatDateTime = (value) => {
    if (!value) return '—';
    try {
      return new Date(value).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '—';
    }
  };

  const formatINR = (num) =>
    Number(num || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

  const filteredParcels = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return parcels.filter((parcel) => {
      const matchesStatus =
        statusFilter === 'ALL' || parcel.status === statusFilter;

      const matchesPayment =
        paymentFilter === 'ALL' ||
        (paymentFilter === 'COD' && parcel.paymentMethod === 'COD') ||
        (paymentFilter === 'ONLINE' && parcel.paymentMethod !== 'COD') ||
        parcel.paymentStatus === paymentFilter;

      const matchesQuery =
        !q ||
        parcel._id?.toLowerCase().includes(q) ||
        parcel.sender?.firstName?.toLowerCase().includes(q) ||
        parcel.sender?.name?.toLowerCase().includes(q) ||
        parcel.sender?.phone?.toLowerCase().includes(q) ||
        parcel.receiverDetails?.name?.toLowerCase().includes(q) ||
        parcel.receiverDetails?.phone?.toLowerCase().includes(q) ||
        parcel.driver?.firstName?.toLowerCase().includes(q) ||
        parcel.driver?.phone?.toLowerCase().includes(q) ||
        parcel.pickup?.city?.toLowerCase().includes(q) ||
        parcel.dropoff?.city?.toLowerCase().includes(q);

      return matchesStatus && matchesPayment && matchesQuery;
    });
  }, [parcels, searchTerm, statusFilter, paymentFilter]);

  const stats = useMemo(() => {
    let totalRevenue = 0;
    let paidRevenue = 0;
    let pendingRevenue = 0;
    let commissionTotal = 0;
    let deliveredCount = 0;
    let cancelledCount = 0;

    filteredParcels.forEach((p) => {
      const amt = getParcelAmount(p);
      const comm = getCommissionAmount(p);
      const isCancelled = p.status === 'CANCELLED' || p.status === 'REJECTED';
      const isDelivered = p.status === 'DELIVERED' || p.status === 'COMPLETED';

      if (isCancelled) {
        cancelledCount += 1;
        return;
      }

      totalRevenue += amt;
      commissionTotal += comm;

      if (isDelivered) deliveredCount += 1;
      if (p.paymentStatus === 'PAID') {
        paidRevenue += amt;
      } else {
        pendingRevenue += amt;
      }
    });

    return {
      totalCount: filteredParcels.length,
      totalRevenue,
      paidRevenue,
      pendingRevenue,
      commissionTotal,
      deliveredCount,
      cancelledCount,
    };
  }, [filteredParcels]);

  const handleExportCsv = () => {
    if (filteredParcels.length === 0) {
      toast.info('No parcel rows to export');
      return;
    }

    const headers = [
      'Tracking ID',
      'Created At',
      'Status',
      'Sender',
      'Sender Phone',
      'Receiver',
      'Receiver Phone',
      'Driver',
      'Driver Phone',
      'Pickup City',
      'Dropoff City',
      'Vehicle Type',
      'Weight (kg)',
      'Payment Method',
      'Payment Status',
      'Amount (INR)',
      'Commission (INR)',
    ];

    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = filteredParcels.map((p) =>
      [
        p._id,
        formatDateTime(p.createdAt),
        p.status,
        p.sender?.firstName || p.sender?.name || '',
        p.sender?.phone || '',
        p.receiverDetails?.name || '',
        p.receiverDetails?.phone || '',
        p.driver?.firstName || p.driver?.name || '',
        p.driver?.phone || '',
        p.pickup?.city || '',
        p.dropoff?.city || '',
        p.fareDetails?.vehicleType || p.vehicleType || '',
        p.weight || 0,
        p.paymentMethod || 'ONLINE',
        p.paymentStatus || 'PAYMENT_PENDING',
        getParcelAmount(p),
        getCommissionAmount(p),
      ]
        .map(escapeCell)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parcels-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
            <Package className="w-6 h-6 text-[#3B82F6]" />
            Parcel Deliveries & Revenue
          </h1>
          <p className="text-[#64748B] text-sm mt-1">
            Track parcel orders, payment status, driver assignments, and revenue across the platform
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] text-[#0F172A] bg-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#3B82F6]" />
            Export CSV
          </button>
          <button
            onClick={fetchParcels}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] text-[#475569] bg-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            title="Refresh parcels"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Revenue & Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-[#64748B] text-xs font-semibold mb-1.5">
            <span>Total Parcels</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-[#0F172A]">{stats.totalCount}</div>
          <p className="text-[11px] text-[#64748B] mt-1">
            {stats.deliveredCount} delivered • {stats.cancelledCount} cancelled
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-[#64748B] text-xs font-semibold mb-1.5">
            <span>Gross Value</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-[#0F172A]">₹{formatINR(stats.totalRevenue)}</div>
          <p className="text-[11px] text-[#64748B] mt-1">Excluding cancelled</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-[#64748B] text-xs font-semibold mb-1.5">
            <span>Paid Revenue</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">₹{formatINR(stats.paidRevenue)}</div>
          <p className="text-[11px] text-emerald-600 mt-1">Settled / Collected</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-[#64748B] text-xs font-semibold mb-1.5">
            <span>Pending / Due</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700">₹{formatINR(stats.pendingRevenue)}</div>
          <p className="text-[11px] text-amber-600 mt-1">Unpaid / COD pending</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-[#64748B] text-xs font-semibold mb-1.5">
            <span>Platform Fee</span>
            <Wallet className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-[#0F172A]">₹{formatINR(stats.commissionTotal)}</div>
          <p className="text-[11px] text-[#64748B] mt-1">Commission earned</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] w-4 h-4" />
          <input
            type="text"
            placeholder="Search by ID, sender, receiver, driver, phone, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-[#E2E8F0] rounded-xl bg-white text-sm text-[#0F172A] focus:ring-2 focus:ring-blue-500"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === 'ALL' ? 'All Statuses' : s.replace('_', ' ')}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="px-3 py-2 border border-[#E2E8F0] rounded-xl bg-white text-sm text-[#0F172A] focus:ring-2 focus:ring-blue-500"
        >
          {PAYMENT_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p === 'ALL' ? 'All Payments' : p.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] shadow-sm">
          <Loader2 className="w-8 h-8 text-[#3B82F6] animate-spin mb-4" />
          <p className="text-[#64748B] font-medium">Loading parcels...</p>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-[#F8FAFC]/80 text-[#475569] font-medium border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3.5">Tracking ID / Status</th>
                  <th className="px-5 py-3.5">Sender & Receiver</th>
                  <th className="px-5 py-3.5">Route & Vehicle</th>
                  <th className="px-5 py-3.5">Assigned Driver</th>
                  <th className="px-5 py-3.5 text-right">Financials</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredParcels.map((parcel, index) => (
                  <React.Fragment key={parcel._id}>
                    <motion.tr
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.03, 0.3) }}
                      className="hover:bg-[#F8FAFC]/70 transition-colors cursor-pointer"
                      onClick={() => toggleRow(parcel._id)}
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-mono text-xs text-[#64748B] mb-1">
                          #{parcel._id.substring(18)}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${getStatusColor(
                            parcel.status
                          )}`}
                        >
                          {parcel.status?.replace('_', ' ')}
                        </span>
                        <div className="text-[11px] text-[#94A3B8] mt-1 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDateTime(parcel.createdAt)}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <User className="w-3.5 h-3.5 text-[#94A3B8]" />
                          <span className="font-medium text-[#0F172A]">
                            {parcel.sender?.firstName || parcel.sender?.name || 'User'}
                          </span>
                          {parcel.sender?.phone && (
                            <span className="text-[11px] text-[#64748B]">
                              ({parcel.sender.phone})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#64748B] pl-5">
                          To: {parcel.receiverDetails?.name || '—'}
                          {parcel.receiverDetails?.phone
                            ? ` (${parcel.receiverDetails.phone})`
                            : ''}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-[#0F172A]">
                          <span className="font-medium">{parcel.pickup?.city || '—'}</span>
                          <span className="text-[#94A3B8] text-xs">→</span>
                          <span className="font-medium">{parcel.dropoff?.city || '—'}</span>
                        </div>
                        <div className="text-xs text-[#64748B] mt-1">
                          {parcel.fareDetails?.vehicleType || parcel.vehicleType || 'Vehicle'} •{' '}
                          {parcel.weight || 0}kg • {parcel.itemType || parcel.parcelType || 'Parcel'}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        {parcel.driver ? (
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                              {(parcel.driver.firstName || parcel.driver.name || 'D')[0]}
                            </div>
                            <div>
                              <p className="font-medium text-[#0F172A] text-sm">
                                {parcel.driver.firstName || parcel.driver.name}
                              </p>
                              <p className="text-xs text-[#64748B]">{parcel.driver.phone}</p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#94A3B8] italic text-xs">Unassigned</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="font-bold text-[#0F172A] flex items-center justify-end gap-0.5">
                          <IndianRupee className="w-3.5 h-3.5" />
                          {formatINR(getParcelAmount(parcel))}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {parcel.paymentMethod === 'COD' ? 'COD' : 'ONLINE'} •{' '}
                          <span
                            className={
                              parcel.paymentStatus === 'PAID'
                                ? 'text-emerald-600 font-bold'
                                : 'text-amber-600 font-bold'
                            }
                          >
                            {parcel.paymentStatus?.replace('_', ' ') || 'PENDING'}
                          </span>
                        </div>
                      </td>
                    </motion.tr>

                    {expandedRows[parcel._id] && (
                      <tr className="bg-gray-50/90 border-b border-gray-100">
                        <td colSpan="5" className="px-6 py-4 whitespace-normal">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                            {/* Pricing Snapshot */}
                            <div>
                              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                                Pricing & Revenue Breakdown
                              </h4>
                              <div className="space-y-1.5">
                                {parcel.fareDetails ? (
                                  <>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Vehicle Type</span>
                                      <span className="font-medium">
                                        {parcel.fareDetails.vehicleType}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">
                                        Base Fare (up to {parcel.fareDetails.includedKm}km)
                                      </span>
                                      <span className="font-medium">
                                        ₹{Number(parcel.fareDetails.baseFare || 0).toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Total Distance</span>
                                      <span className="font-medium">
                                        {Number(parcel.fareDetails.distanceKm || 0).toFixed(2)} KM
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">
                                        Extra ({Number(parcel.fareDetails.extraDistanceKm || 0).toFixed(2)}km × ₹{parcel.fareDetails.extraKmRate})
                                      </span>
                                      <span className="font-medium">
                                        ₹{Number(parcel.fareDetails.distanceCharge || 0).toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">
                                        Weight Charge ({parcel.fareDetails.parcelWeight} kg)
                                      </span>
                                      <span className="font-medium">
                                        ₹{Number(parcel.fareDetails.weightCharge || 0).toFixed(2)}
                                      </span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="text-gray-500 italic text-xs">
                                    No detailed pricing snapshot saved.
                                  </div>
                                )}
                                <div className="flex justify-between border-t border-gray-200 pt-1.5 mt-1.5">
                                  <span className="font-bold">Total Fare</span>
                                  <span className="font-bold">₹{formatINR(getParcelAmount(parcel))}</span>
                                </div>
                                <div className="flex justify-between text-xs text-purple-700">
                                  <span>Platform Commission</span>
                                  <span className="font-semibold">
                                    ₹{formatINR(getCommissionAmount(parcel))}
                                  </span>
                                </div>
                                <div className="flex justify-between text-xs text-emerald-700">
                                  <span>Driver Net Payout</span>
                                  <span className="font-semibold">
                                    ₹{formatINR(Math.max(0, getParcelAmount(parcel) - getCommissionAmount(parcel)))}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Addresses */}
                            <div>
                              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                                Full Addresses
                              </h4>
                              <div className="space-y-3">
                                <div>
                                  <span className="text-gray-500 block text-xs">Pickup</span>
                                  <span className="font-medium text-gray-900">
                                    {parcel.pickup?.address || '—'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-500 block text-xs">Drop-off</span>
                                  <span className="font-medium text-gray-900">
                                    {parcel.dropoff?.address || '—'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Contacts & Audit */}
                            <div>
                              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                                Contacts & Timeline
                              </h4>
                              <div className="space-y-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                                  <span className="text-gray-600">Sender:</span>
                                  <span className="font-medium">{parcel.sender?.phone || '—'}</span>
                                  {parcel.sender?.email && (
                                    <span className="text-gray-500">({parcel.sender.email})</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                                  <span className="text-gray-600">Receiver:</span>
                                  <span className="font-medium">
                                    {parcel.receiverDetails?.phone || '—'}
                                  </span>
                                </div>
                                {parcel.driver && (
                                  <div className="flex items-center gap-2">
                                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                                    <span className="text-gray-600">Driver:</span>
                                    <span className="font-medium">{parcel.driver.phone || '—'}</span>
                                  </div>
                                )}
                                <div className="pt-2 border-t border-gray-200 space-y-1 text-gray-600">
                                  <div>
                                    Created: <span className="font-medium text-gray-900">{formatDateTime(parcel.createdAt)}</span>
                                  </div>
                                  <div>
                                    Updated: <span className="font-medium text-gray-900">{formatDateTime(parcel.updatedAt)}</span>
                                  </div>
                                  <div>
                                    Full ID: <span className="font-mono text-gray-900">{parcel._id}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}

                {filteredParcels.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-[#64748B]">
                      <div className="flex flex-col items-center justify-center">
                        <Package className="w-10 h-10 text-gray-300 mb-3" />
                        <p className="text-base font-medium text-[#0F172A]">No parcels found</p>
                        <p className="text-sm">
                          Try clearing your search or status/payment filters.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Parcels;
