import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Axios from "../../services/axios";
import { api } from "../../services/endpoints";
import { setUserDetails } from "../../store/userReducer";
import { useNavigate } from "react-router-dom";

const ProtectUser = ({ children }) => {
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate()
  const handleGetUserDetails = async () => {
    try {
      setLoading(true);
      const res = await Axios.post(api.user.getFullDetails);
      // console.log(res, "this is response");
      if (res?.data?.success) {
        dispatch(setUserDetails(res?.data?.user));
      }
      setLoading(false);
    } catch (error) {
      setLoading(false);
      navigate("/login")
      // console.log("Error fetching user details:", error);
    }
  };

  useEffect(() => {
    if (user?.phone) return;
    else handleGetUserDetails();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-white via-[#F9FAFB] to-[#F3F4F6] pt-4 pb-10">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
            {/* Sidebar Skeleton */}
            <div className="hidden lg:block lg:col-span-3 space-y-3">
              <div className="w-full bg-white rounded-2xl border border-gray-200/80 p-4 space-y-3 animate-pulse">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="flex items-center gap-3 w-full">
                    <div className="w-9 h-9 rounded-lg bg-gray-200 shrink-0" />
                    <div className="h-4 bg-gray-200 rounded w-full" />
                  </div>
                ))}
              </div>
            </div>

            {/* Main Content Skeleton (full width) */}
            <div className="lg:col-span-9 w-full space-y-5">
              {/* Hero Banner Skeleton */}
              <div className="w-full h-36 sm:h-40 bg-white rounded-2xl border border-gray-200/80 p-6 flex flex-col justify-between animate-pulse">
                <div className="h-5 bg-gray-200 rounded-md w-40" />
                <div className="space-y-2.5 w-full">
                  <div className="h-7 bg-gray-200 rounded-lg w-full max-w-md" />
                  <div className="h-4 bg-gray-100 rounded w-full" />
                </div>
              </div>

              {/* 4 Stat Cards Skeleton */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-full bg-white rounded-2xl border border-gray-200/80 p-5 flex items-center justify-between gap-3 animate-pulse"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="h-3 bg-gray-200 rounded w-full" />
                      <div className="h-6 bg-gray-200 rounded w-3/4" />
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-gray-200 shrink-0" />
                  </div>
                ))}
              </div>

              {/* Wide Content Card Skeleton */}
              <div className="w-full bg-white rounded-2xl border border-gray-200/80 p-6 space-y-3 animate-pulse">
                <div className="h-5 bg-gray-200 rounded w-full max-w-xs" />
                <div className="h-4 bg-gray-100 rounded w-full" />
                <div className="h-4 bg-gray-100 rounded w-full" />
                <div className="h-10 bg-gray-200 rounded-lg w-full mt-2" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectUser;
