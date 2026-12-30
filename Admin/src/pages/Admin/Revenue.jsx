import React, { useState, useEffect, useMemo } from "react";
import {
  IndianRupee,
  Car,
  Package,
  TrendingUp,
  Download,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Wallet,
  Loader2,
  Calendar,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Axios from "../../services/axios";
import { api } from "../../services/api";

const RANGE_OPTIONS = [
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "all", label: "All Time" },
];

const formatINR = (num) =>
  Number(num || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const formatDate = (val) => {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

const Revenue = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "rideshare" | "parcel"
  const [range, setRange] = useState("all");
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");

  const [data, setData] = useState({
    combined: { grossVolume: 0, totalPlatformFee: 0, totalOrders: 0 },
    rideshare: {
      summary: {
        totalRides: 0,
        completedRides: 0,
        cancelledRides: 0,
        bookedSeats: 0,
        platformFee: 0,
        passengerGross: 0,
        totalRevenue: 0,
      },
      rows: [],
    },
    parcel: {
      summary: {
        totalParcels: 0,
        deliveredParcels: 0,
        cancelledParcels: 0,
        grossValue: 0,
        paidRevenue: 0,
        pendingRevenue: 0,
        platformFee: 0,
        driverPayout: 0,
      },
      rows: [],
    },
  });

  const fetchRevenue = async (selectedRange = range) => {
    try {
      setLoading(true);
      const res = await Axios.get(api.admin.revenueManagement, {
        params: { range: selectedRange },
      });
      if (res.data?.success) {
        setData({
          combined: res.data.combined || data.combined,
          rideshare: res.data.rideshare || data.rideshare,
          parcel: res.data.parcel || data.parcel,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Failed to load revenue data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRevenue(range);
  }, [range]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchTerm("");
    setStatusFilter("ALL");
    setPaymentFilter("ALL");
  };

  const filteredRides = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (data.rideshare.rows || []).filter((r) => {
      const matchStatus =
        statusFilter === "ALL" ||
        String(r.status).toLowerCase() === statusFilter.toLowerCase();
      const matchQuery =
        !q ||
        r._id?.toLowerCase().includes(q) ||
        r.driverName?.toLowerCase().includes(q) ||
        r.driverPhone?.toLowerCase().includes(q) ||
        r.fromCity?.toLowerCase().includes(q) ||
        r.toCity?.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [data.rideshare.rows, searchTerm, statusFilter]);

  const filteredParcels = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (data.parcel.rows || []).filter((p) => {
      const matchStatus = statusFilter === "ALL" || p.status === statusFilter;
      const matchPayment =
        paymentFilter === "ALL" ||
        (paymentFilter === "COD" && p.paymentMethod === "COD") ||
        (paymentFilter === "ONLINE" && p.paymentMethod !== "COD") ||
        p.paymentStatus === paymentFilter;
      const matchQuery =
        !q ||
        p._id?.toLowerCase().includes(q) ||
        p.senderName?.toLowerCase().includes(q) ||
        p.driverName?.toLowerCase().includes(q) ||
        p.fromCity?.toLowerCase().includes(q) ||
        p.toCity?.toLowerCase().includes(q) ||
        p.vehicleType?.toLowerCase().includes(q);
      return matchStatus && matchPayment && matchQuery;
    });
  }, [data.parcel.rows, searchTerm, statusFilter, paymentFilter]);

  const exportCsv = (type) => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    let csv = "";
    let filename = "";

    if (type === "rideshare") {
      const headers = [
        "Ride ID",
        "Created At",
        "Status",
        "From",
        "To",
        "Driver",
        "Driver Phone",
        "Seats Booked",
        "Price Per Seat (INR)",
        "Platform Fee (INR)",
        "Passenger Gross (INR)",
        "Total Value (INR)",
      ];
      const rows = filteredRides.map((r) =>
        [
          r._id,
          formatDate(r.createdAt),
          r.status,
          r.fromCity,
          r.toCity,
          r.driverName,
          r.driverPhone,
          r.seatsBooked,
          r.pricePerSeat,
          r.platformFee,
          r.passengerGross,
          r.totalValue,
        ]
          .map(esc)
          .join(",")
      );
      csv = [headers.join(","), ...rows].join("\n");
      filename = `rideshare-revenue-${range}.csv`;
    } else {
      const headers = [
        "Parcel ID",
        "Created At",
        "Status",
        "From",
        "To",
        "Vehicle Type",
        "Sender",
        "Driver",
        "Payment Method",
        "Payment Status",
        "Amount (INR)",
        "Platform Fee (INR)",
        "Driver Payout (INR)",
      ];
      const rows = filteredParcels.map((p) =>
        [
          p._id,
          formatDate(p.createdAt),
          p.status,
          p.fromCity,
          p.toCity,
          p.vehicleType,
          p.senderName,
          p.driverName,
          p.paymentMethod,
          p.paymentStatus,
          p.amount,
          p.commission,
          p.driverPayout,
        ]
          .map(esc)
          .join(",")
      );
      csv = [headers.join(","), ...rows].join("\n");
      filename = `parcel-revenue-${range}.csv`;
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const rideSharePercent =
    data.combined.grossVolume > 0
      ? Math.round((data.rideshare.summary.totalRevenue / data.combined.grossVolume) * 100)
      : 0;
  const parcelPercent = data.combined.grossVolume > 0 ? 100 - rideSharePercent : 0;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
              <IndianRupee className="w-5 h-5" />
            </div>
            Revenue Management
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Separate tracking and management for Ride Sharing and Parcel Delivery revenue (INR ₹)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="px-3 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-emerald-100 cursor-pointer"
          >
            {RANGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => fetchRevenue(range)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap bg-gray-100 p-1 rounded-xl gap-1">
        {[
          { id: "overview", label: "Overview (Split)", icon: TrendingUp },
          { id: "rideshare", label: `Ride Sharing (${data.rideshare.summary.totalRides})`, icon: Car },
          { id: "parcel", label: `Parcel Delivery (${data.parcel.summary.totalParcels})`, icon: Package },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                active
                  ? "bg-white text-[#0F172A] shadow-sm"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 bg-white rounded-2xl border border-[#E2E8F0]">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
          <p className="text-sm text-[#64748B]">Loading revenue breakdown...</p>
        </div>
      ) : activeTab === "overview" ? (
        <div className="space-y-5">
          {/* Combined Top Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                Combined Gross Volume
              </p>
              <p className="text-3xl font-black text-[#0F172A] mt-1">
                ₹{formatINR(data.combined.grossVolume)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Ride Share + Parcel (excl. cancelled)
              </p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                Combined Platform Fee
              </p>
              <p className="text-3xl font-black text-emerald-700 mt-1">
                ₹{formatINR(data.combined.totalPlatformFee)}
              </p>
              <p className="text-xs text-emerald-600 mt-1">Net company commission</p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                Revenue Share Split
              </p>
              <div className="flex items-center justify-between text-xs font-bold mt-2 mb-1.5">
                <span className="text-blue-600">Ride Share: {rideSharePercent}%</span>
                <span className="text-purple-600">Parcel: {parcelPercent}%</span>
              </div>
              <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden flex">
                <div className="bg-blue-600 h-full" style={{ width: `${rideSharePercent}%` }} />
                <div className="bg-purple-600 h-full" style={{ width: `${parcelPercent}%` }} />
              </div>
            </div>
          </div>

          {/* Side-by-side Ride Share vs Parcel Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Ride Sharing Revenue Card */}
            <div className="bg-white border border-blue-200/80 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                    <Car className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">Ride Sharing Revenue</h2>
                    <p className="text-xs text-[#64748B]">
                      {data.rideshare.summary.totalRides} rides • {data.rideshare.summary.bookedSeats} booked seats
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleTabChange("rideshare")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Manage <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                  <p className="text-[11px] text-[#64748B] font-semibold">Total Ride Revenue</p>
                  <p className="text-xl font-black text-[#0F172A] mt-0.5">
                    ₹{formatINR(data.rideshare.summary.totalRevenue)}
                  </p>
                </div>
                <div className="bg-emerald-50/70 rounded-xl p-3 border border-emerald-100">
                  <p className="text-[11px] text-emerald-700 font-semibold">Platform Fee</p>
                  <p className="text-xl font-black text-emerald-700 mt-0.5">
                    ₹{formatINR(data.rideshare.summary.platformFee)}
                  </p>
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                  <p className="text-[11px] text-[#64748B] font-semibold">Passenger Gross</p>
                  <p className="text-lg font-bold text-[#0F172A] mt-0.5">
                    ₹{formatINR(data.rideshare.summary.passengerGross)}
                  </p>
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                  <p className="text-[11px] text-[#64748B] font-semibold">Cancelled Rides</p>
                  <p className="text-lg font-bold text-red-600 mt-0.5">
                    {data.rideshare.summary.cancelledRides}
                  </p>
                </div>
              </div>
            </div>

            {/* Parcel Delivery Revenue Card */}
            <div className="bg-white border border-purple-200/80 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">Parcel Delivery Revenue</h2>
                    <p className="text-xs text-[#64748B]">
                      {data.parcel.summary.totalParcels} parcels • {data.parcel.summary.deliveredParcels} delivered
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleTabChange("parcel")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:underline cursor-pointer"
                >
                  Manage <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                  <p className="text-[11px] text-[#64748B] font-semibold">Gross Parcel Value</p>
                  <p className="text-xl font-black text-[#0F172A] mt-0.5">
                    ₹{formatINR(data.parcel.summary.grossValue)}
                  </p>
                </div>
                <div className="bg-emerald-50/70 rounded-xl p-3 border border-emerald-100">
                  <p className="text-[11px] text-emerald-700 font-semibold">Platform Commission</p>
                  <p className="text-xl font-black text-emerald-700 mt-0.5">
                    ₹{formatINR(data.parcel.summary.platformFee)}
                  </p>
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                  <p className="text-[11px] text-[#64748B] font-semibold">Paid / Collected</p>
                  <p className="text-lg font-bold text-emerald-600 mt-0.5">
                    ₹{formatINR(data.parcel.summary.paidRevenue)}
                  </p>
                </div>
                <div className="bg-amber-50/70 rounded-xl p-3 border border-amber-100">
                  <p className="text-[11px] text-amber-700 font-semibold">Pending / Due</p>
                  <p className="text-lg font-bold text-amber-700 mt-0.5">
                    ₹{formatINR(data.parcel.summary.pendingRevenue)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === "rideshare" ? (
        <div className="space-y-4">
          {/* Ride Share Filters & Export */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="Search ride ID, driver, phone, or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-[#E2E8F0] rounded-xl text-xs font-semibold bg-white cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              onClick={() => exportCsv("rideshare")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-[#F8FAFC] text-[#475569] text-xs font-semibold border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-5 py-3">Ride / Date</th>
                    <th className="px-5 py-3">Route & Driver</th>
                    <th className="px-5 py-3">Seats</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Platform Fee</th>
                    <th className="px-5 py-3 text-right">Passenger Gross</th>
                    <th className="px-5 py-3 text-right">Total Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRides.map((r) => (
                    <tr key={r._id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3">
                        <div className="font-mono text-xs text-[#64748B]">#{r._id.slice(-6)}</div>
                        <div className="text-[11px] text-[#94A3B8] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" /> {formatDate(r.createdAt)}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-[#0F172A]">
                          {r.fromCity} → {r.toCity}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          {r.driverName} {r.driverPhone ? `(${r.driverPhone})` : ""}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs font-medium text-[#0F172A]">
                        {r.seatsBooked}/{r.totalSeats} (₹{r.pricePerSeat}/seat)
                      </td>
                      <td className="px-5 py-3">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold capitalize bg-gray-100 text-gray-700">
                          {r.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                        ₹{formatINR(r.platformFee)}
                      </td>
                      <td className="px-5 py-3 text-right text-[#475569]">
                        ₹{formatINR(r.passengerGross)}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-[#0F172A]">
                        ₹{formatINR(r.totalValue)}
                      </td>
                    </tr>
                  ))}
                  {filteredRides.length === 0 && (
                    <tr>
                      <td colSpan="7" className="px-5 py-10 text-center text-[#64748B]">
                        No ride sharing revenue records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Parcel Filters & Export */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="Search parcel ID, sender, driver, vehicle, or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-100"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-[#E2E8F0] rounded-xl text-xs font-semibold bg-white cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="REQUESTED">Requested</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="PICKED_UP">Picked Up</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="DELIVERED">Delivered</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-3 py-2 border border-[#E2E8F0] rounded-xl text-xs font-semibold bg-white cursor-pointer"
            >
              <option value="ALL">All Payments</option>
              <option value="PAID">Paid</option>
              <option value="PAYMENT_PENDING">Pending</option>
              <option value="COD">COD</option>
              <option value="ONLINE">Online</option>
            </select>
            <button
              onClick={() => exportCsv("parcel")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-[#F8FAFC] text-[#475569] text-xs font-semibold border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-5 py-3">Parcel / Date</th>
                    <th className="px-5 py-3">Route & Vehicle</th>
                    <th className="px-5 py-3">Sender / Driver</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Platform Fee</th>
                    <th className="px-5 py-3 text-right">Driver Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredParcels.map((p) => (
                    <tr key={p._id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3">
                        <div className="font-mono text-xs text-[#64748B]">#{p._id.slice(-6)}</div>
                        <span className="inline-block px-2 py-0.5 mt-0.5 rounded-md text-[10px] font-bold bg-gray-100 text-gray-700">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-[#0F172A]">
                          {p.fromCity} → {p.toCity}
                        </div>
                        <div className="text-xs text-[#64748B]">{p.vehicleType}</div>
                      </td>
                      <td className="px-5 py-3 text-xs">
                        <div className="font-medium text-[#0F172A]">S: {p.senderName}</div>
                        <div className="text-[#64748B]">D: {p.driverName}</div>
                      </td>
                      <td className="px-5 py-3 text-xs">
                        <div className="font-semibold">{p.paymentMethod}</div>
                        <div
                          className={
                            p.paymentStatus === "PAID"
                              ? "text-emerald-600 font-bold"
                              : "text-amber-600 font-bold"
                          }
                        >
                          {p.paymentStatus?.replace("_", " ")}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-[#0F172A]">
                        ₹{formatINR(p.amount)}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-purple-700">
                        ₹{formatINR(p.commission)}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                        ₹{formatINR(p.driverPayout)}
                      </td>
                    </tr>
                  ))}
                  {filteredParcels.length === 0 && (
                    <tr>
                      <td colSpan="7" className="px-5 py-10 text-center text-[#64748B]">
                        No parcel revenue records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Revenue;
