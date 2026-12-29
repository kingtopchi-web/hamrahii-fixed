import React from "react";
import { useSelector } from "react-redux";
import { Navigation } from "lucide-react";
import ParcelModeToggle from "./ParcelModeToggle";

const RiderAvailability = () => {
  const user = useSelector((state) => state.user);
  const isLive = Boolean(user?.liveLocationEnabled);

  return (
    <div className="bg-[var(--bg-surface)] rounded-2xl shadow-xs hover:shadow-sm transition-all p-4 sm:p-5 border border-[var(--border-subtle)] flex flex-col h-fit self-start w-full">
      <div>
        <div className="flex items-center justify-between mb-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isLive ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-500"}`}>
              <Navigation className={`w-4 h-4 ${isLive ? "animate-pulse" : ""}`} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 leading-tight">Rider Availability</h3>
              <p className="text-[11px] text-gray-400 font-medium">Parcel Deliveries</p>
            </div>
          </div>

          <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
            isLive ? "bg-emerald-50 text-emerald-700 border border-emerald-200/50" : "bg-gray-100 text-gray-500"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-emerald-500 animate-pulse" : "bg-gray-400"}`} />
            {isLive ? "Online" : "Offline"}
          </span>
        </div>

        <p className="text-xs text-gray-500 leading-relaxed mb-4 min-h-[36px]">
          {isLive
            ? "Broadcasting location. Ready to receive delivery requests within 10 km."
            : "Turn on parcel mode to start receiving nearby parcel delivery requests."}
        </p>

        {/* Max weight capacity removed based on new requirements */}
      </div>

      <ParcelModeToggle variant="button" className="w-full" />
    </div>
  );
};

export default RiderAvailability;
