import Institutes from '../components/Institutes';
import {
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";

import { io } from "socket.io-client";

import {
  RefreshCw,
} from "lucide-react";

import axios from "axios";

import AdminNavigation, { adminSections } from "../components/AdminNavigation";
import { useSearchParams } from "react-router-dom";
import "../admin-shell.css";
import StatsPanel from "../components/StatsPanel";
import DriverTable from "../components/DriverTable";
import DriverDetailDrawer from "../components/DriverDetailDrawer";
import AnalyticsModal from "../components/AnalyticsModal";
import LogsModal from "../components/LogsModal";
import ParentTable from "../components/ParentTable";
import PendingAlert from "../components/PendingAlert";
import LocationChangeRequests from "../components/LocationChangeRequests";
import DriverPayouts from "../components/DriverPayouts";
import ManualWithdrawalPanel from "../components/ManualWithdrawalPanel";
import Announcements from '../components/Announcements';


import {
  getDashboardStats,
  getDrivers,
  getAdminAnalytics,
  getAdminLogs,
} from "../services/adminService";

import {
  getAdminToken,
  getStoredAdminRole,
} from "../services/adminAuthService";

import {
  getDriverRequests,
  assignDriver,
} from "../services/driverRequestService";

/* =========================================================
   API BASE URL
========================================================= */

const BASE_URL =
  import.meta.env
    .VITE_API_URL ||
  "https://asan-driverapp.onrender.com";

/* =========================================================
   RESPONSE ARRAY HELPER
========================================================= */

const extractArray = (
  response
) => {
  /*
    Supports:

    1.
    {
      success: true,
      data: [...]
    }

    2. Axios response:
    {
      data: {
        success: true,
        data: [...]
      }
    }

    3. Direct array:
    [...]
  */

  if (
    Array.isArray(
      response
    )
  ) {
    return response;
  }

  if (
    Array.isArray(
      response?.data
    )
  ) {
    return response.data;
  }

  if (
    Array.isArray(
      response?.data?.data
    )
  ) {
    return response.data.data;
  }

  return [];
};

/* =========================================================
   DASHBOARD
========================================================= */

function Dashboard() {
  /* =========================================================
     VIEW
  ========================================================= */

  const [sectionParams, setSectionParams] = useSearchParams();
  const requestedSection = sectionParams.get('section') || 'overview';
  const role = getStoredAdminRole();
  const view = adminSections.some(item => item.id === requestedSection && (!item.superadmin || role === 'superadmin')) ? requestedSection : 'overview';
  const setView = next => { setSectionParams({ section: next }); setSearch(''); };
  const currentSection = adminSections.find(item => item.id === view);

  /* =========================================================
     DRIVER DATA
  ========================================================= */

  const [
    drivers,
    setDrivers,
  ] =
    useState([]);

  const [
    filteredDrivers,
    setFilteredDrivers,
  ] =
    useState([]);

  const [
    selectedDriver,
    setSelectedDriver,
  ] =
    useState(null);

  /* =========================================================
     PARENT DATA
  ========================================================= */

  const [
    parents,
    setParents,
  ] =
    useState([]);

  /* =========================================================
     DRIVER REQUESTS
  ========================================================= */

  const [
    driverRequests,
    setDriverRequests,
  ] =
    useState([]);

  const [
    selectedRequest,
    setSelectedRequest,
  ] =
    useState(null);

  const [
    loadingRequests,
    setLoadingRequests,
  ] =
    useState(false);

  /* =========================================================
     ANALYTICS
  ========================================================= */

  const [
    analyticsData,
    setAnalyticsData,
  ] =
    useState({
      summary: {},
      registrations: [],
      approvals: [],
      rejections: [],
    });

  /* =========================================================
     STATS
  ========================================================= */

  const [
    stats,
    setStats,
  ] =
    useState({
      totalDrivers: 0,
      approvedDrivers: 0,
      pendingDrivers: 0,
      rejectedDrivers: 0,
      totalStudents: 0,
      totalTrips: 0,
    });

  /* =========================================================
     UI STATE
  ========================================================= */

  const [
    refreshing,
    setRefreshing,
  ] =
    useState(false);





  const [
    search,
    setSearch,
  ] =
    useState("");

  const filter = "all";
  const dateFilter = "";

  /* =========================================================
     LOGS
  ========================================================= */

  const [
    logs,
    setLogs,
  ] =
    useState([]);

  const logList =
    Array.isArray(
      logs
    )
      ? logs
      : [];

  /* =========================================================
     FETCH PARENTS
  ========================================================= */

  const fetchParents =
    async () => {
      try {
        const token =
          getAdminToken();

        if (!token) {
          console.warn(
            "No admin token found while fetching parents."
          );

          return;
        }

        const response =
          await axios.get(
            `${BASE_URL}/api/parent`,
            {
              headers: {
                Authorization:
                  `Bearer ${token}`,
              },
            }
          );

        const data =
          extractArray(
            response
          );

        console.log(
          "Parents fetched:",
          data.length
        );

        setParents(
          data
        );
      } catch (
        error
      ) {
        console.error(
          "Parent fetch error:",
          error
        );

        console.error(
          "Parent API response:",
          error?.response
            ?.data
        );

        setParents(
          []
        );
      }
    };

  /* =========================================================
     FETCH DASHBOARD STATS
  ========================================================= */

  const fetchStats =
    async () => {
      try {
        const response =
          await getDashboardStats();

        const data =
          response?.data ||
          response ||
          {};

        setStats({
          totalDrivers:
            Number(
              data.totalDrivers
            ) || 0,

          approvedDrivers:
            Number(
              data.approvedDrivers
            ) || 0,

          pendingDrivers:
            Number(
              data.pendingDrivers
            ) || 0,

          rejectedDrivers:
            Number(
              data.rejectedDrivers
            ) || 0,

          totalStudents:
            Number(
              data.totalStudents
            ) || 0,

          totalTrips:
            Number(
              data.totalTrips
            ) || 0,
        });
      } catch (
        error
      ) {
        console.error(
          "Dashboard stats error:",
          error
        );

        console.error(
          "Dashboard stats API response:",
          error?.response
            ?.data
        );
      }
    };

  /* =========================================================
     FETCH DRIVERS
  ========================================================= */

  const fetchDrivers =
    async () => {
      try {
        const response =
          await getDrivers();

        const data =
          extractArray(
            response
          );

        console.log(
          "Drivers fetched:",
          data.length
        );

        setDrivers(
          data
        );
      } catch (
        error
      ) {
        console.error(
          "Driver fetch error:",
          error
        );

        console.error(
          "Driver API response:",
          error?.response
            ?.data
        );

        setDrivers(
          []
        );
      }
    };

  /* =========================================================
     FETCH DRIVER REQUESTS
  ========================================================= */

  const [requestsError, setRequestsError] = useState("");
  const loadRequests =
    async () => {
      try {
        setLoadingRequests(
          true
        );

        const token =
          getAdminToken();

        if (!token) {
          console.error(
            "No admin token found while loading driver requests."
          );

          setDriverRequests(
            []
          );

          return;
        }

        const response =
          await getDriverRequests();

        console.log(
          "DRIVER REQUEST RAW RESPONSE:",
          response
        );

        const requests =
          extractArray(
            response
          );

        console.log(
          "DRIVER REQUESTS FOUND:",
          requests
        );

        console.log(
          "DRIVER REQUEST COUNT:",
          requests.length
        );

        setRequestsError("");
        setDriverRequests(
          requests
        );
        setSelectedRequest((current) => current ? requests.find((item) => item._id === current._id) || null : null);
      } catch (
        error
      ) {
        console.error(
          "Driver requests error:",
          error
        );

        console.error(
          "Driver request status:",
          error?.response
            ?.status
        );

        console.error(
          "Driver request backend response:",
          error?.response
            ?.data
        );

        setRequestsError("Unable to load driver requests. Please retry.");
      } finally {
        setLoadingRequests(
          false
        );
      }
    };

  /* =========================================================
     FETCH ANALYTICS
  ========================================================= */

  const fetchAnalytics =
    async () => {
      try {
        const response =
          await getAdminAnalytics();

        const data =
          response?.data ||
          response ||
          {};

        setAnalyticsData({
          summary:
            data.summary ||
            {},

          registrations:
            Array.isArray(
              data.registrations
            )
              ? data.registrations
              : [],

          approvals:
            Array.isArray(
              data.approvals
            )
              ? data.approvals
              : [],

          rejections:
            Array.isArray(
              data.rejections
            )
              ? data.rejections
              : [],
        });
      } catch (
        error
      ) {
        console.error(
          "Analytics fetch error:",
          error
        );

        console.error(
          "Analytics API response:",
          error?.response
            ?.data
        );

        setAnalyticsData({
          summary: {},
          registrations: [],
          approvals: [],
          rejections: [],
        });
      }
    };

  /* =========================================================
     FETCH LOGS
  ========================================================= */

  const fetchLogs =
    async () => {
      try {
        const response =
          await getAdminLogs();

        const data =
          extractArray(
            response
          );

        setLogs(
          data
        );
      } catch (
        error
      ) {
        console.error(
          "Logs fetch error:",
          error
        );

        setLogs(
          []
        );
      }
    };

  /* =========================================================
     DELETE PARENT
  ========================================================= */

  const handleDeleteParent =
    async (
      id
    ) => {
      const confirmed =
        window.confirm(
          "Delete this parent?"
        );

      if (
        !confirmed
      ) {
        return;
      }

      try {
        const token =
          getAdminToken();

        if (!token) {
          return;
        }

        await axios.delete(
          `${BASE_URL}/api/parent/${id}`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`,
            },
          }
        );

        setParents(
          (
            previous
          ) =>
            previous.filter(
              (
                parent
              ) =>
                parent._id !==
                id
            )
        );

        await Promise.all([
          fetchStats(),
          loadRequests(),
        ]);
      } catch (
        error
      ) {
        console.error(
          "Delete parent error:",
          error
        );

        alert(
          error?.response
            ?.data
            ?.message ||
            "Delete failed"
        );
      }
    };

  /* =========================================================
     ASSIGN DRIVER
  ========================================================= */

  const assignmentInFlight = useRef(false);
  const [assigningRequestId, setAssigningRequestId] = useState(null);
  const handleAssignDriver =
    async (
      request,
      driver
    ) => {
      if (
        !request?._id
      ) {
        alert(
          "Invalid driver request."
        );

        return;
      }

      if (
        !driver?.driverId
      ) {
        alert(
          "Invalid driver."
        );

        return;
      }

      if (assignmentInFlight.current || request.matchingStatus === "Offered") return;
      const commuteMatch = request.requestType === "commute";
      if (commuteMatch && !window.confirm("Has this driver agreed to the ride and schedule? Confirming will notify the parent.")) return;
      assignmentInFlight.current = true;
      setAssigningRequestId(request._id);
      try {
        console.log(
          "Assigning driver:",
          {
            requestId:
              request._id,

            driverId:
              driver.driverId,
          }
        );

        const response =
          await assignDriver(
            request._id,
            driver.driverId,
            { driverConfirmed: commuteMatch }
          );



        alert(
          response?.message ||
          "Driver assigned successfully"
        );

        setSelectedRequest(
          null
        );

        await Promise.all([
          loadRequests(),
          fetchDrivers(),
          fetchParents(),
          fetchAnalytics(),
          fetchStats(),
        ]);
      } catch (
        error
      ) {
        console.error(
          "Assign driver error:",
          error
        );

        console.error(
          "Assign driver backend response:",
          error?.response
            ?.data
        );

        alert(
          error?.response
            ?.data
            ?.message ||
            error?.message ||
            "Failed to assign driver."
        );
      } finally {
        assignmentInFlight.current = false;
        setAssigningRequestId(null);
      }
    };

  /* =========================================================
     FILTER DRIVERS
  ========================================================= */

  useEffect(() => {
    let data =
      [...drivers];

    if (
      filter !==
      "all"
    ) {
      data =
        data.filter(
          (
            driver
          ) =>
            String(
              driver.status ||
              ""
            )
              .toLowerCase() ===
            String(
              filter
            ).toLowerCase()
        );
    }

    const normalizedSearch =
      search
        .trim()
        .toLowerCase();

    if (
      normalizedSearch
    ) {
      data =
        data.filter(
          (
            driver
          ) => {
            const searchableValues =
              [
                driver.name,
                driver.email,
                driver.phone,
                driver.driverId,
                driver.vehicleNumber,
              ];

            return searchableValues.some(
              (
                value
              ) =>
                String(
                  value ||
                  ""
                )
                  .toLowerCase()
                  .includes(
                    normalizedSearch
                  )
            );
          }
        );
    }

    setFilteredDrivers(
      data
    );
  }, [
    drivers,
    search,
    filter,
  ]);

  /* =========================================================
     FILTER LOGS
  ========================================================= */

  const filteredLogs =
    useMemo(() => {
      const normalizedSearch =
        search
          .trim()
          .toLowerCase();

      return logList.filter(
        (
          log
        ) => {
          const action =
            String(
              log.action ||
              ""
            ).toLowerCase();

          const adminEmail =
            String(
              log.adminId
                ?.email ||
              ""
            ).toLowerCase();

          const adminUsername =
            String(
              log.adminId
                ?.username ||
              ""
            ).toLowerCase();

          const driverName =
            String(
              log.driverId
                ?.name ||
              ""
            ).toLowerCase();

          const driverId =
            String(
              log.driverId
                ?.driverId ||
              ""
            ).toLowerCase();

          const message =
            String(
              log.message ||
              ""
            ).toLowerCase();

          const matchesSearch =
            !normalizedSearch ||
            action.includes(
              normalizedSearch
            ) ||
            adminEmail.includes(
              normalizedSearch
            ) ||
            adminUsername.includes(
              normalizedSearch
            ) ||
            driverName.includes(
              normalizedSearch
            ) ||
            driverId.includes(
              normalizedSearch
            ) ||
            message.includes(
              normalizedSearch
            );

          let matchesDate =
            true;

          if (
            dateFilter &&
            log.createdAt
          ) {
            try {
              matchesDate =
                new Date(
                  log.createdAt
                )
                  .toISOString()
                  .split(
                    "T"
                  )[0] ===
                dateFilter;
            } catch {
              matchesDate =
                false;
            }
          }

          return (
            matchesSearch &&
            matchesDate
          );
        }
      );
    }, [
      logList,
      search,
      dateFilter,
    ]);

  /* =========================================================
     PENDING DRIVER REQUEST COUNT
  ========================================================= */

  const pendingRequestCount =
    useMemo(
      () =>
        driverRequests.filter(
          (
            request
          ) =>
            String(
              request.status ||
              ""
            )
              .trim()
              .toLowerCase() ===
            "pending"
        ).length,
      [
        driverRequests,
      ]
    );

  /* =========================================================
     APPROVED DRIVERS
  ========================================================= */

  const approvedDrivers =
    useMemo(
      () =>
        drivers.filter(
          (
            driver
          ) =>
            String(
              driver.status ||
              ""
            )
              .trim()
              .toLowerCase() ===
            "approved"
        ),
      [
        drivers,
      ]
    );

  /* =========================================================
     RECOMMENDED DRIVERS
  ========================================================= */

  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) void loadRequests(); }, 30000);
    return () => clearInterval(timer);
  }, []);

  const recommendedDrivers =
    useMemo(() => {
      if (
        !selectedRequest
      ) {
        return [];
      }

      const nearest =
        Array.isArray(
          selectedRequest
            .nearestDrivers
        )
          ? selectedRequest
              .nearestDrivers
          : [];

      if (
        nearest.length >
        0
      ) {
        const previousDrivers = [...(selectedRequest.rejectedDriverIds || []), ...(selectedRequest.delayedDriverIds || [])];
        return [...nearest, ...approvedDrivers.filter((driver) => previousDrivers.includes(driver.driverId) && !nearest.some((item) => item.driverId === driver.driverId))];
      }

      return approvedDrivers;
    }, [
      selectedRequest,
      approvedDrivers,
    ]);

  /* =========================================================
     REFRESH DASHBOARD
  ========================================================= */

  const refreshDashboard =
    async () => {
      try {
        setRefreshing(
          true
        );

        await Promise.all([
          fetchStats(),
          fetchDrivers(),
          fetchParents(),
          loadRequests(),
          fetchAnalytics(),
        ]);

        const role =
          getStoredAdminRole();

        if (
          role ===
          "superadmin"
        ) {
          await fetchLogs();
        }
      } catch (
        error
      ) {
        console.error(
          "Dashboard refresh error:",
          error
        );
      } finally {
        setRefreshing(
          false
        );
      }
    };

  /* =========================================================
     INITIAL LOAD
  ========================================================= */

  useEffect(() => {
    refreshDashboard();
  }, []);

  /* =========================================================
     SOCKET.IO
  ========================================================= */

  useEffect(() => {
    const token =
      getAdminToken();

    if (!token) {
      return undefined;
    }

    const socket =
      io(
        BASE_URL,
        {
          auth: {
            token,
          },

          transports: [
            "websocket",
            "polling",
          ],

          reconnection:
            true,
        }
      );

    socket.on(
      "connect",
      () => {
        console.log(
          "Admin socket connected"
        );
      }
    );

    socket.on(
      "connect_error",
      (
        error
      ) => {
        console.error(
          "Admin socket error:",
          error.message
        );
      }
    );

    /* =====================================================
       NEW DRIVER
    ===================================================== */

    socket.on(
      "new_driver",
      async () => {
        await Promise.all([
          fetchDrivers(),
          fetchStats(),
          fetchAnalytics(),
        ]);
      }
    );

    /* =====================================================
       DRIVER STATUS CHANGED
    ===================================================== */

    socket.on(
      "driver_status_changed",
      async () => {
        await Promise.all([
          fetchDrivers(),
          fetchStats(),
          fetchAnalytics(),
          loadRequests(),
        ]);
      }
    );

    /* =====================================================
       DRIVER APPROVED
    ===================================================== */

    socket.on(
      "driver_approved",
      async () => {
        await Promise.all([
          fetchDrivers(),
          fetchStats(),
          fetchAnalytics(),
          loadRequests(),
        ]);
      }
    );

    /* =====================================================
       DRIVER REJECTED
    ===================================================== */

    socket.on(
      "driver_rejected",
      async () => {
        await Promise.all([
          fetchDrivers(),
          fetchStats(),
          fetchAnalytics(),
          loadRequests(),
        ]);
      }
    );

    /* =====================================================
       DRIVER REQUEST CREATED
    ===================================================== */

    socket.on(
      "driver_request_created",
      async (
        request
      ) => {
        console.log(
          "Socket: new driver request",
          request
        );

        await Promise.all([
          loadRequests(),
          fetchStats(),
        ]);
      }
    );

    /* =====================================================
       DRIVER REQUEST ASSIGNED
    ===================================================== */

    socket.on(
      "driver_request_assigned",
      async () => {
        await Promise.all([
          loadRequests(),
          fetchParents(),
          fetchDrivers(),
          fetchStats(),
          fetchAnalytics(),
        ]);
      }
    );

    const refreshBookingRequests = () => { void loadRequests(); };
    ["booking_matching_offers_sent", "booking_matching_exhausted", "booking_driver_accepted", "booking_request_cancelled"].forEach((event) => socket.on(event, refreshBookingRequests));

    return () => {
      socket.off(
        "new_driver"
      );

      socket.off(
        "driver_status_changed"
      );

      socket.off(
        "driver_approved"
      );

      socket.off(
        "driver_rejected"
      );

      socket.off(
        "driver_request_created"
      );

      socket.off(
        "driver_request_assigned"
      );

      socket.disconnect();
    };
  }, []);

  /* =========================================================
     UI
  ========================================================= */

  return (
    <div className="admin-shell">
      <AdminNavigation view={view} onNavigate={setView} pending={pendingRequestCount} />
      <main className="admin-main" id="admin-main">
        <header className="admin-page-header">
          <div><p className="admin-eyebrow">ASAN CONTROL CENTRE</p><h1>{currentSection.label}</h1><p>{currentSection.description}</p></div>
          <button type="button" className="admin-refresh" onClick={refreshDashboard} disabled={refreshing}><RefreshCw size={17} className={refreshing ? 'animate-spin' : ''}/>{refreshing ? 'Refreshing...' : 'Refresh'}</button>
        </header>
        {role === 'superadmin' && <ManualWithdrawalPanel compact={view !== 'driverPayouts'} onOpen={() => setView('driverPayouts')} /> }
        {view === 'overview' && <>
        {/* ===================================================
            STATS
        =================================================== */}

        <div className="mb-6">

          <StatsPanel
            stats={
              stats
            }
          />

        </div>

        {/* ===================================================
            PENDING REQUEST ALERT
        =================================================== */}

        <PendingAlert
          pending={
            pendingRequestCount
          }
        />

        <div className="admin-overview-actions"><button onClick={() => setView('requests')}>Review driver requests <span>{pendingRequestCount} pending</span></button><button onClick={() => setView('drivers')}>Manage drivers <span>Registrations & approvals</span></button><button onClick={() => setView('institutes')}>Registered schools <span>School accounts & enrollment</span></button></div>
        </>}
        {view === 'requests' && <>
        {/* ===================================================
            DRIVER REQUESTS
        =================================================== */}

        <div className="bg-[#FFFDF8] rounded-2xl border border-[#EEE4D5] mt-8 mb-8 shadow-sm overflow-hidden">

          <div className="px-6 py-5 border-b border-[#EEE4D5] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">

            <div>

              <h2 className="text-2xl font-black text-[#1C1917]">
                Driver Requests
              </h2>

              <p className="text-[#8C8276] text-sm mt-1">
                Parents waiting for driver assignment
              </p>

            </div>

            <span className="bg-[#FFF3D1] text-[#B87700] border border-[#F0D48C] px-4 py-2 rounded-full text-sm font-bold">

              {pendingRequestCount}{" "}
              Pending

            </span>

          </div>

          <div className="p-6 overflow-x-auto">

            {loadingRequests ? (

              <div className="text-center py-10 text-[#8C8276]">
                Loading requests...
              </div>

            ) : requestsError ? (
              <div role="alert" className="text-center py-10 text-red-700">
                <p>{requestsError}</p>
                <button type="button" onClick={() => void loadRequests()} className="mt-3 rounded-xl bg-[#FFB000] px-4 py-2 font-bold text-black">Retry</button>
              </div>
            ) : driverRequests.length ===
              0 ? (

              <div className="text-center text-[#8C8276] py-10">

                <p className="font-bold text-[#4A433B]">
                  No driver requests available.
                </p>

                <p className="text-sm mt-2">
                  New parent driver requests will appear here.
                </p>

              </div>

            ) : (

              <table className="w-full min-w-[850px]">

                <thead>

                  <tr className="text-left border-b border-[#EEE4D5] text-sm text-[#8C8276]">

                    <th className="py-3">
                      Parent
                    </th>

                    <th>
                      Email
                    </th>

                    <th>
                      Phone
                    </th>

                    <th>
                      Date
                    </th>

                    <th>
                      Status
                    </th>

                    <th>
                      Action
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {driverRequests.map(
                    (
                      request
                    ) => {
                      const status =
                        String(
                          request.status ||
                          "pending"
                        )
                          .trim()
                          .toLowerCase();

                      const isPending =
                        status ===
                        "pending";

                      const requestedThroughAsanId = request.requestType === "existing_driver" || request.booking?.driverChoice === "existing";
                      const awaitingDriverResponse = isPending && request.matchingStatus === "Offered";

                      return (
                        <tr
                          key={
                            request._id
                          }
                          className="border-b border-[#F2EADF]"
                        >

                          <td className="py-4 font-semibold text-[#1C1917]">

                            {request
                              .parentId
                              ?.name ||
                              "-"}

                            {request.commute && <div className="mt-1 text-sm font-medium text-[#625B53]">
                              {request.commute.mode === "tuition" ? "Tuition" : "Office"} · {request.commute.period === "weekly" ? "Weekly" : "Monthly"}
                            </div>}
                          </td>

                          <td className="text-[#625B53]">

                            {request
                              .parentId
                              ?.email ||
                              "-"}

                          </td>

                          <td className="text-[#625B53]">

                            {request
                              .parentId
                              ?.phone ||
                              "-"}

                          </td>

                          <td className="text-[#625B53]">

                            {request.createdAt
                              ? new Date(
                                  request.createdAt
                                ).toLocaleDateString(
                                  "en-IN"
                                )
                              : "-"}

                          </td>

                          <td>

                            <span
                              className={`
                                px-3
                                py-1
                                rounded-full
                                text-sm
                                font-semibold

                                ${
                                  isPending
                                    ? "bg-yellow-100 text-yellow-700"
                                    : status === "assigned"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-[#F6F0E7] text-[#625B53]"
                                }
                              `}
                            >
                              {request.status ||
                                "Pending"}
                            </span>

                          </td>

                          <td>

                            {requestedThroughAsanId && (
                              <span className="font-semibold text-[#A97000]">Requested through ASAN ID{request.requestedDriverId ? ` - ${request.requestedDriverId}` : ""}</span>
                            )}
                            {!requestedThroughAsanId && awaitingDriverResponse && (
                              <span className="font-semibold text-[#A97000]">Waiting for driver acceptance</span>
                            )}
                            {isPending && !requestedThroughAsanId && !awaitingDriverResponse && (

                              <button
                                type="button"
                                disabled={assigningRequestId === request._id}
                                onClick={() =>
                                  setSelectedRequest(
                                    request
                                  )
                                }
                                className="
                                  disabled:opacity-50 disabled:cursor-not-allowed
                                bg-[#FFB000]
                                  hover:bg-[#EFA500]
                                  text-[#1C1917]
                                  px-4
                                  py-2
                                  rounded-xl
                                  font-bold
                                  transition
                                "
                              >
                                {assigningRequestId === request._id ? "Working…" : request.commute ? "Review & match" : "Assign Driver"}
                              </button>

                            )}

                          </td>

                        </tr>
                      );
                    }
                  )}

                </tbody>

              </table>

            )}

          </div>

        </div>

        </>}
        {['drivers', 'parents', 'locationChanges', 'driverPayouts', 'institutes', 'announcements'].includes(view) && <>
        {view === 'drivers' && <label className="admin-search-label">Search drivers<input type="search" placeholder="Name, email, phone, ASAN ID or vehicle" value={search} onChange={event => setSearch(event.target.value)} /></label>}
        {/* ===================================================
            MAIN CONTENT
        =================================================== */}

        <div className="bg-[#FFFDF8] rounded-2xl border border-[#EEE4D5] overflow-hidden shadow-sm">

          <div className="p-6">

            {view ===
              "drivers" && (

              <DriverTable
                drivers={
                  filteredDrivers
                }
                onSelect={
                  setSelectedDriver
                }
              />

            )}

            {view ===
              "parents" && (

              <ParentTable
                parents={
                  parents
                }
                drivers={
                  drivers
                }
                onDelete={
                  handleDeleteParent
                }
                onAssign={
                  fetchParents
                }
              />

            )}

            {view === "locationChanges" && <LocationChangeRequests />}

            {view === "driverPayouts" && <DriverPayouts readOnly />}
            {view === "institutes" && <Institutes />}
            {view === "announcements" && getStoredAdminRole() === 'superadmin' && <Announcements />}

          </div>

        </div>

        </>}
        {view === 'analytics' && <AnalyticsModal embedded stats={analyticsData} onClose={() => setView('overview')} />}
        {view === 'logs' && role === 'superadmin' && <LogsSection fetchLogs={fetchLogs} logs={filteredLogs} onClose={() => setView('overview')} />}
        {/* ===================================================
            ASSIGN DRIVER MODAL
        =================================================== */}

        {selectedRequest && (

          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">

            <div className="bg-[#FFFDF8] rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">

              <div className="flex justify-between items-center border-b border-[#EEE4D5] px-6 sm:px-8 py-6">

                <div>

                  <h2 className="text-3xl font-black text-[#1C1917]">
                    Assign Driver
                  </h2>

                  <p className="text-[#8C8276] mt-1">
                    {selectedRequest.commute ? "Review the schedule and confirm an approved driver has agreed before recording a match." : "Choose an approved driver for this parent."}
                  </p>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedRequest(
                      null
                    )
                  }
                  className="text-3xl text-[#8C8276] hover:text-red-500"
                >
                  ×
                </button>

              </div>

              <div className="p-6 sm:p-8">

                {/* ===========================================
                    PARENT DETAILS
                =========================================== */}

                <div className="bg-[#FFF7E4] rounded-2xl p-6 border border-[#F0DCA4] mb-8">

                  <h3 className="font-black text-xl mb-5 text-[#1C1917]">
                    Parent Details
                  </h3>

                  <div className="grid md:grid-cols-2 gap-5">

                    <div>

                      <p className="text-[#8C8276] text-sm">
                        Parent
                      </p>

                      <p className="font-semibold text-[#1C1917]">
                        {selectedRequest
                          .parentId
                          ?.name ||
                          "-"}
                      </p>

                    </div>

                    <div>

                      <p className="text-[#8C8276] text-sm">
                        Phone
                      </p>

                      <p className="font-semibold text-[#1C1917]">
                        {selectedRequest
                          .parentId
                          ?.phone ||
                          "-"}
                      </p>

                    </div>

                    <div>

                      <p className="text-[#8C8276] text-sm">
                        Email
                      </p>

                      <p className="font-semibold text-[#1C1917]">
                        {selectedRequest
                          .parentId
                          ?.email ||
                          "-"}
                      </p>

                    </div>

                    <div>

                      <p className="text-[#8C8276] text-sm">
                        Address
                      </p>

                      <p className="font-semibold text-[#1C1917]">
                        {selectedRequest
                          .parentId
                          ?.address ||
                          "Not Available"}
                      </p>

                    </div>

                  </div>

                </div>

                {/* ===========================================
                    APPROVED DRIVERS
                =========================================== */}

                {selectedRequest.commute && (() => {
                  const ride = selectedRequest.commute;
                  const rider = ride.riderName || selectedRequest.childId?.name || selectedRequest.parentId?.name;
                  const time = (value) => {
                    if (!value) return "";
                    const [hour, minute] = value.split(":").map(Number);
                    return (hour % 12 || 12) + ":" + String(minute).padStart(2, "0") + (hour >= 12 ? " PM" : " AM");
                  };
                  return <section className="mb-5 rounded-xl border border-[#EEE4D5] bg-[#FFFDF8] p-4 text-sm text-[#4A433B]">
                    <h3 className="mb-2 font-bold">{ride.mode === "tuition" ? "Tuition ride" : "Office ride"} · {ride.period === "weekly" ? "Weekly" : "Monthly"}</h3>
                    <dl className="grid gap-2">
                      <div><dt className="font-bold inline">Rider: </dt><dd className="inline">{rider}{ride.riderAge ? " (age " + ride.riderAge + ")" : ""}</dd></div>
                      {ride.mode === "office" && ride.rider === "other" && ride.riderPhone && <div><dt className="font-bold inline">Rider phone: </dt><dd className="inline">{ride.riderPhone}</dd></div>}
                      {ride.mode === "tuition" && ride.rider === "new-child" && ride.guardianPhone && <div><dt className="font-bold inline">Parent or guardian contact: </dt><dd className="inline">{ride.guardianPhone}</dd></div>}
                      <div><dt className="font-bold inline">Pickup: </dt><dd className="inline">{ride.pickup}</dd></div>
                      <div><dt className="font-bold inline">Destination: </dt><dd className="inline">{ride.destination}</dd></div>
                      <div><dt className="font-bold inline">Schedule: </dt><dd className="inline">{ride.startDate} to {ride.lastDate} · {ride.days?.join(", ")} · {time(ride.pickupTime)}{ride.returnTime ? " / " + time(ride.returnTime) : " · One-way"}</dd></div>
                      <div><dt className="font-bold inline">Vehicle and fare estimate: </dt><dd className="inline">{ride.vehicleType === "VAN" ? "Van" : "Auto"} · ₹{Number(ride.estimatedTotal).toLocaleString("en-IN")}</dd></div>
                    </dl>
                  </section>;
                })()}
                <h3 className="text-2xl font-black mb-5 text-[#1C1917]">
                  Recommended Drivers
                </h3>

                {recommendedDrivers.length ===
                0 ? (

                  <div className="rounded-2xl border border-dashed border-[#E8D7A5] bg-[#FFF9EE] py-12 text-center">

                    <p className="font-bold text-[#4A433B]">
                      No approved drivers available
                    </p>

                    <p className="mt-2 text-sm text-[#8C8276]">
                      Approve at least one driver before assigning a request.
                    </p>

                  </div>

                ) : (

                  <div className="space-y-4">

                    {recommendedDrivers.map(
                      (
                        driver
                      ) => (

                        <div
                          key={
                            driver._id ||
                            driver.driverId
                          }
                          className="border border-[#EEE4D5] rounded-2xl p-5 hover:shadow-md transition"
                        >

                          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-5">

                            <div>

                              <h4 className="text-xl font-black text-[#1C1917]">
                                {driver.name ||
                                  "Driver"}
                              </h4>

                              <p className="text-[#8C8276]">
                                {driver.driverId ||
                                  "-"}
                              </p>

                              <p className="mt-2 text-[#625B53]">
                                Vehicle:{" "}
                                {driver.vehicleNumber ||
                                  "-"}
                              </p>

                              {driver.distance !==
                                undefined &&
                                driver.distance !==
                                  null && (

                                <span className="inline-block mt-3 bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-semibold">

                                  {driver.distance}{" "}
                                  km away

                                </span>

                              )}

                            </div>

                            <button
                              type="button"
                              disabled={assigningRequestId === selectedRequest._id || selectedRequest.matchingStatus === "Offered" || (selectedRequest.rejectedDriverIds || []).includes(driver.driverId) || (selectedRequest.delayedDriverIds || []).includes(driver.driverId)}
                              onClick={() =>
                                handleAssignDriver(
                                  selectedRequest,
                                  driver
                                )
                              }
                              className="
                                disabled:opacity-50 disabled:cursor-not-allowed
                                bg-[#FFB000]
                                hover:bg-[#EFA500]
                                text-[#1C1917]
                                px-6
                                py-3
                                rounded-xl
                                font-bold
                                transition
                              "
                            >
                              {(selectedRequest.rejectedDriverIds || []).includes(driver.driverId) ? "Declined" : (selectedRequest.delayedDriverIds || []).includes(driver.driverId) ? "Delayed" : assigningRequestId === selectedRequest._id ? "Sending…" : selectedRequest.matchingStatus === "Offered" ? "Waiting for response" : selectedRequest.commute ? "Record match" : "Assign"}
                            </button>

                          </div>

                        </div>

                      )
                    )}

                  </div>

                )}

              </div>

            </div>

          </div>

        )}

        {/* ===================================================
            DRIVER DETAIL DRAWER
        =================================================== */}

        {selectedDriver && (

          <DriverDetailDrawer
            driverId={
              selectedDriver._id
            }
            onClose={() =>
              setSelectedDriver(
                null
              )
            }
            refresh={
              async () => {
                await Promise.all([
                  fetchDrivers(),
                  fetchStats(),
                  fetchAnalytics(),
                  loadRequests(),
                ]);
              }
            }
          />

        )}


      </main>
    </div>
  );
}

function LogsSection({ fetchLogs, logs, onClose }) {
  useEffect(() => { fetchLogs(); }, []);
  return <LogsModal embedded logs={logs} onClose={onClose} />;
}
export default Dashboard;
