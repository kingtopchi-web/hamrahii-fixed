import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import Axios from "../../services/axios";
import { setUserDetails } from "../../store/userReducer";
import { toast } from "react-toastify";
import { Navigation, Loader2 } from "lucide-react";

let sharedGeoInterval = null;
let sharedActiveSubscribers = 0;

const updateLocationToServer = async (latitude, longitude, accuracy) => {
  try {
    await Axios.post("/user/update-live-location", { latitude, longitude, accuracy });
  } catch (err) {
    console.error("Failed to update background location:", err);
  }
};

const ensurePolling = (isLive) => {
  if (isLive && navigator.geolocation) {
    if (!sharedGeoInterval) {
      sharedGeoInterval = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            updateLocationToServer(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          },
          (err) => console.log("Background geo tick error:", err),
          { enableHighAccuracy: true, timeout: 8000 }
        );
      }, 12000);
    }
  } else if (!isLive && sharedGeoInterval) {
    clearInterval(sharedGeoInterval);
    sharedGeoInterval = null;
  }
};

/**
 * Shared Parcel Mode toggle button (synced via Redux `user.liveLocationEnabled`).
 * Variants:
 * - "pill": Compact pill for Desktop/Mobile Navbar
 * - "button": Standard action button for page headers (ParcelDelivery, Dashboard)
 */
const ParcelModeToggle = ({ variant = "pill", compact = false, className = "" }) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);
  const [loading, setLoading] = useState(false);

  const isLive = Boolean(user?.liveLocationEnabled);

  useEffect(() => {
    sharedActiveSubscribers += 1;
    ensurePolling(isLive);

    return () => {
      sharedActiveSubscribers = Math.max(0, sharedActiveSubscribers - 1);
      if (sharedActiveSubscribers === 0 && sharedGeoInterval) {
        clearInterval(sharedGeoInterval);
        sharedGeoInterval = null;
      }
    };
  }, [isLive]);

  const toggleParcelMode = async (e) => {
    if (e) e.stopPropagation();
    const nextState = !isLive;
    setLoading(true);
    try {
      if (nextState) {
        if (!navigator.geolocation) {
          toast.error("Geolocation is not supported by your browser");
          setLoading(false);
          return;
        }

        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const { latitude, longitude, accuracy } = pos.coords;
            try {
              const res = await Axios.post("/user/toggle-live-location", {
                liveLocationEnabled: true,
              });

              if (res.data?.success) {
                dispatch(setUserDetails({ ...user, liveLocationEnabled: true }));
                await updateLocationToServer(latitude, longitude, accuracy);
                toast.success("Parcel mode enabled!");
              }
            } catch (err) {
              console.error(err);
              toast.error(err.response?.data?.message || "Failed to enable parcel mode");
            } finally {
              setLoading(false);
            }
          },
          (geoErr) => {
            console.error("Location permission denied or error:", geoErr);
            toast.error("Please allow location access in your browser to enable parcel mode.");
            setLoading(false);
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      } else {
        const res = await Axios.post("/user/toggle-live-location", {
          liveLocationEnabled: false,
        });

        if (res.data?.success) {
          dispatch(setUserDetails({ ...user, liveLocationEnabled: false }));
          toast.info("Parcel mode disabled. You are now offline for parcel deliveries.");
        }
        setLoading(false);
      }
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to update parcel mode");
      setLoading(false);
    }
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={toggleParcelMode}
        disabled={loading}
        title={isLive ? "Parcel Mode is ON — Click to go offline" : "Parcel Mode is OFF — Click to start receiving parcel requests"}
        className={`inline-flex items-center gap-1.5 rounded-lg border font-bold transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap ${
          compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
        } ${
          isLive
            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
            : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100 hover:text-gray-900"
        } ${className}`}
      >
        {loading ? (
          <Loader2 size={compact ? 12 : 13} className="animate-spin shrink-0" />
        ) : (
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isLive ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
            }`}
          />
        )}
        <span>
          {compact ? (isLive ? "Parcel ON" : "Parcel OFF") : isLive ? "Parcel Mode: ON" : "Parcel Mode"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleParcelMode}
      disabled={loading}
      className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-xs transition-all shadow-xs disabled:opacity-60 cursor-pointer whitespace-nowrap ${
        isLive
          ? "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
          : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
      } ${className}`}
    >
      {loading ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Updating...</span>
        </>
      ) : isLive ? (
        <>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Disable Parcel Mode</span>
        </>
      ) : (
        <>
          <Navigation className="w-3.5 h-3.5" />
          <span>Enable Parcel Mode</span>
        </>
      )}
    </button>
  );
};

export default ParcelModeToggle;
