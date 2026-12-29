import * as React from "react";
import { useEffect, useState } from "react";

import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import "../../../Shared/Styles/style.css";

import Dashboard from "./Dashboard/Dashboard";
import Roles from "./Admin/Roles/Roles";
import NatureOfService from "./Admin/NatureOfService/NatureOfService";
import ApproverConfiguration from "./Admin/ApproverConfig/ApproverConfiguration";
import Navigations from "./Navigation/Navigations";
import RequestForm from "./RequestForm/RequestForm";
import AppHeader from "./AppHeader/AppHeader";

import {
  getUserNavigationAccess,
  IUserNavigationAccess,
} from "../Services/ManagementService";
// import { Loader } from "lucide-react";
import ViewForm from "./ViewForm/ViewForm";
import Loader from "./Loader/Loader";
import { getMSGraphClient, getSP } from "../Services/initService";
import NoAccess from "./NoAcess/NoAcess";



const MainContent: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // User permissions
  const [access, setAccess] = useState<IUserNavigationAccess | null>(null);

  const [loading, setLoading] = useState(true);

  // New Request form visibility
  const [showNewRequestForm, setShowNewRequestForm] = useState(false);
  const [reqFormMode, setReqFormMode] = useState<"view" | "edit" | "new">(
    "view",
  );

  const [selectedReqId, setSelectedReqId] = useState<number | null>(null);
  const [returnPath, setReturnPath] = useState<string | null>(null);

  // Load user permissions
  useEffect(() => {
    const loadAccess = async (): Promise<void> => {
      try {
        const result = await getUserNavigationAccess();

        console.log("User Access:", result);

        setAccess(result);
      } catch (error) {
        console.error("Permission loading error:", error);

        setAccess({
          isAdmin: false,
          isInitiator: false,
          isManagement: false,
        });
      } finally {
        setLoading(false);
      }
    };

    void loadAccess();
  }, []);



//direct form link in edit mode
  // Automatically open the reopened request from an email link.
useEffect(() => {
  const openReopenedRequest = async (): Promise<void> => {
    if (loading || !access) return;

    // Only handle links from the Initiator reopened requests page.
    if (location.pathname.toLowerCase() !== "/initiator/reopened-requests") {
      return;
    }

    const params = new URLSearchParams(location.search);
    const requestId = Number(params.get("requestId"));

    // No request ID means normal dashboard navigation.
    if (!requestId || !Number.isInteger(requestId) || requestId <= 0) {
      return;
    }

    if (!access.isInitiator) {
      navigate("/no-access", { replace: true });
      return;
    }

    try {
      // Get the currently logged-in user.
      const graphClient = await getMSGraphClient();

      const currentUser = await graphClient
        .api("/me")
        .select("mail,userPrincipalName")
        .get();

      const currentEmail = (
        currentUser.mail ||
        currentUser.userPrincipalName ||
        ""
      ).trim().toLowerCase();

      if (!currentEmail) {
        throw new Error("Unable to identify the logged-in user.");
      }

      // Get the requested SharePoint item and its original Initiator.
      const request: any = await getSP()
        .web.lists
        .getByTitle("Requests")
        .items
        .getById(requestId)
        .select(
          "Id",
          "Status",
          "Requestor/EMail"
        )
        .expand("Requestor")();

      const requestorEmail = (
        request.Requestor?.EMail || ""
      ).trim().toLowerCase();

      // Verify request status.
      if (
        (request.Status || "").trim().toLowerCase() !== "reopened"
      ) {
        throw new Error("This request is no longer in Reopened status.");
      }

      // Verify that this request belongs to the logged-in Initiator.
      if (!requestorEmail || requestorEmail !== currentEmail) {
        throw new Error(
          "You are not authorized to update this request."
        );
      }

      // Open the exact request in Edit mode.
      setSelectedReqId(requestId);
      setReqFormMode("edit");
      setReturnPath("/initiator/reopened-requests");

      navigate("/Reqform", {
        replace: true,
        state: { from: "/initiator/reopened-requests" },
      });

    } catch (error) {
      console.error("Unable to open reopened request:", error);

      navigate("/initiator/reopened-requests", { replace: true });
    }
  };

  void openReopenedRequest();

}, [
  loading,
  access,
  location.pathname,
  location.search,
  navigate
]);

  // Navigation New Request button click
  const handleNewRequest = (): void => {
    if (!access?.isInitiator) {
      return;
    }

    const currentPath = location.pathname;
    const isFormRoute =
      currentPath.toLowerCase() === "/reqform" ||
      currentPath.toLowerCase() === "/viewform";
    const sourcePath = isFormRoute ? returnPath : currentPath;

    if (sourcePath) {
      setReturnPath(sourcePath);
    }

    // setShowNewRequestForm(true);
    setSelectedReqId(null);
    setReqFormMode("new");
    navigate("/Reqform", {
      state: sourcePath ? { from: sourcePath } : undefined,
    });
  };

  // Close RequestForm / ViewForm and return to originating dashboard
 

  const handleCloseNewRequest = (
  toastMessage?: {
    severity: "success" | "warn";
    summary: string;
    detail: string;
  }
): void => {
  const fallbackPath = access?.isAdmin
    ? "/admin/all-requests"
    : access?.isInitiator
      ? "/initiator/all-requests"
      : access?.isManagement
        ? "/management/all-requests"
        : "/no-access";

  const stateFrom = (location.state as { from?: string } | null)?.from;

  // New Request should always return to Initiator All Requests
  const destination =
    reqFormMode === "new"
      ? "/initiator/all-requests"
      : stateFrom || returnPath || fallbackPath;

  navigate(destination, {
    replace: true,
    state: toastMessage
      ? { dashboardToast: toastMessage }
      : null,
  });
};


  if (loading || !access) {
    return (
      <div>
        <Loader visible={loading}
            message="Loading ..."/>
      </div>
    );
  }

  //chooses a dashboard based on user role and redirects to no-access if user has no access

  // Default landing page
  const defaultPath = access.isAdmin
    ? "/admin/all-requests"
    : access.isInitiator
      ? "/initiator/all-requests"
      : access.isManagement
        ? "/management/all-requests"
        : "/no-access";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100vh",
        padding: "10px",
        boxSizing: "border-box",
      }}
    >
      {/* HEADER: full width at the top */}
      <AppHeader />

      {/* SIDE NAV + PAGE, below the header */}
      <div style={{ display: "flex", flex: 1 }}>
        {/* NAVIGATION */}
        <Navigations access={access} onNewRequest={handleNewRequest} />

        {/* PAGE CONTENT */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            // padding: 16,
          }}
        >
          {/* {showNewRequestForm ? (

                        <RequestForm
                            mode="new"
                            requestId={null}
                            onClose={handleCloseNewRequest}
                        />

                    ) : ( */}

          <Routes>
            {/* ADMIN */}
            <Route
              path="/admin/all-requests"
              element={
                access.isAdmin ? (
                  <Dashboard
                    setReqFormMode={setReqFormMode}
                    setSelectedReqId={setSelectedReqId}
                  />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />

            <Route
              path="/admin/nature-of-service"
              element={
                access.isAdmin ? (
                  <NatureOfService />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />

            <Route
              path="/admin/roles"
              element={
                access.isAdmin ? (
                  <Roles />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />

            <Route
              path="/admin/approver-config"
              element={
                access.isAdmin ? (
                  <ApproverConfiguration />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />

            {/* INITIATOR */}
            <Route
              path="/initiator/all-requests"
              element={
                access.isInitiator ? (
                  <Dashboard
                    setReqFormMode={setReqFormMode}
                    setSelectedReqId={setSelectedReqId}
                  />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />

            <Route
              path="/initiator/reopened-requests"
              element={
                access.isInitiator ? (
                  <Dashboard
                    setReqFormMode={setReqFormMode}
                    setSelectedReqId={setSelectedReqId}
                  />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />

            {/* MANAGEMENT */}
            <Route
              path="/management/all-requests"
              element={
                access.isManagement ? (
                  <Dashboard
                    setReqFormMode={setReqFormMode}
                    setSelectedReqId={setSelectedReqId}
                  />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />

            <Route
              path="/management/reopened-requests"
              element={
                access.isManagement ? (
                  <Dashboard
                    setReqFormMode={setReqFormMode}
                    setSelectedReqId={setSelectedReqId}
                  />
                ) : (
                  <Navigate to={defaultPath} replace />
                )
              }
            />
            <Route
              path="/Reqform"
              element={
                 access.isInitiator && reqFormMode !== "view" ?(
                <RequestForm
                  mode={reqFormMode}
                  requestId={selectedReqId}
                  onClose={handleCloseNewRequest}
                />):(<Navigate to={defaultPath} replace/>)
              }
            />
            <Route
              path="/Viewform"
              element={
                <ViewForm
                  mode={reqFormMode}
                  requestId={selectedReqId}
                  onClose={handleCloseNewRequest}
                />
              }
            />

            {/* NO ACCESS */}
            <Route
              path="/no-access"
              element={
                <NoAccess />
              }
            />

            {/* DEFAULT */}
            <Route path="/" element={<Navigate to={defaultPath} replace />} />

            <Route path="*" element={<Navigate to={defaultPath} replace />} />
          </Routes>

          {/* )} */}
        </div>
      </div>
    </div>
  );
};

const MainComponent: React.FC = () => {
  return (
    <HashRouter>
      <MainContent />
    </HashRouter>
  );
};

export default MainComponent;
