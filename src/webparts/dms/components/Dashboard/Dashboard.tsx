import React, { useEffect, useRef, useState } from "react";
import styles from "./DashBoard.module.scss";
// import * as XLSX from "xlsx";
// import * as XLSX from "xlsx";
import * as XLSX from "xlsx-js-style";
import Loader from "../Loader/Loader";

import {
    getLocationMaster,
    getDepartmentMaster,
    getBrandMaster,
    getNatureOfService
} from "../../Services/RequestService";

import { getDashboardRequests } from "../../Services/DashboardService";
import { getDashboardPermissions } from "../../Services/WorkflowService";

import { IDashboardState, IRequest } from "./IDashboard";

// import ViewForm from "../ViewForm/ViewForm";
import RequestForm from "../RequestForm/RequestForm";

import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { useLocation, useNavigate } from "react-router-dom";
import { Calendar } from "primereact/calendar";

interface IOption {
    label: string;
    value: string |undefined|number;
}

type RequestFormMode = "new" | "edit";
type ViewFormMode = "view" | "edit";

interface IDashboardPermissions {
    isInitiator: boolean;
    isManagement: boolean;
    isAdmin: boolean;
}
interface IProps{
setSelectedReqId:any;
    setReqFormMode:any;
}



const Dashboard: React.FC<IProps> = ({
    setSelectedReqId,
    setReqFormMode
}) => {


const location=useLocation();
const navigate = useNavigate();


console.log("location",location);


const isInitiatorDashboard =
    location.pathname.startsWith("/initiator/");

const isManagementDashboard =
    location.pathname.startsWith("/management/");

const isReopenedDashboard =
    location.pathname.endsWith("/reopened-requests");

    // -----------------------------------------
    // DASHBOARD STATE
    // -----------------------------------------

    const [state, setState] = useState<IDashboardState>({
        requests: [],
        filteredRequests: [],
        loading: false,
        error: "",
        globalSearch: "",
        vendorSearch: "",
        selectedService: null,
        fromDate: "",
        toDate: "",
        selectedLocation: null,
        selectedVertical: null,
        selectedDepartment: null,
        selectedActiveStatus: "__ALL__",
        selectedRequest: null,
        showAdvancedFilters: false
    });
const [loader,setLoader]=useState(true);
    // -----------------------------------------
    // FORM VISIBILITY
    // -----------------------------------------

    const [showViewForm, setShowViewForm] = useState<boolean>(false);
    const [showRequestForm, setShowRequestForm] = useState<boolean>(false);

    const [viewFormMode, setViewFormMode] =
        useState<ViewFormMode>("view");

    const [requestFormMode, setRequestFormMode] =
        useState<RequestFormMode>("new");

    const [selectedRequestId, setSelectedRequestId] =
        useState<number | null>(null);

    // -----------------------------------------
    // USER PERMISSIONS
    // -----------------------------------------

    const [permissions, setPermissions] =
        useState<IDashboardPermissions>({
            isInitiator: false,
            isManagement: false,
            isAdmin: false
        });
        console.log("permissions",permissions);
        
    const tableRef = useRef<any>(null);

    // -----------------------------------------
    // MASTER DROPDOWN OPTIONS
    // -----------------------------------------

    const [locationOptions, setLocationOptions] =
        useState<IOption[]>([]);

    const [verticalOptions, setVerticalOptions] =
        useState<IOption[]>([]);

    const [departmentOptions, setDepartmentOptions] =
        useState<IOption[]>([]);

    const [serviceOptions, setServiceOptions] =
        useState<IOption[]>([]);

    // -----------------------------------------
    // LOAD DASHBOARD DATA
    // -----------------------------------------

    const loadDashboardData = async (): Promise<void> => {
        setState(prev => ({
            ...prev,
            loading: true,
            error: ""
        }));

        try {
            const data = await getDashboardRequests();

            setState(prev => ({
                ...prev,
                requests: data,
                loading: false
            }));
        } catch (error) {
            console.error("Dashboard loading error:", error);

            setState(prev => ({
                ...prev,
                loading: false,
                error: "Unable to load dashboard data."
            }));
        }
    };

    // -----------------------------------------
    // LOAD USER PERMISSIONS
    // -----------------------------------------

    const loadPermissions = async (): Promise<void> => {
        try {
            const userPermissions = await getDashboardPermissions();

            setPermissions({
                isInitiator: !!userPermissions.isInitiator,
                isManagement: !!userPermissions.isManagement,
                isAdmin: !!userPermissions.isAdmin
            });
            setLoader(false)
        } catch (error) {
            console.error("Error loading dashboard permissions:", error);
        }
    };

    // -----------------------------------------
    // LOAD MASTER DATA
    // -----------------------------------------

    const loadMasterData = async (): Promise<void> => {
        try {
            const [
                locations,
                departments,
                verticals,
                services
            ] = await Promise.all([
                getLocationMaster(),
                getDepartmentMaster(),
                getBrandMaster(),
                getNatureOfService()
            ]);

            setLocationOptions(locations);
            setDepartmentOptions(departments);
            setVerticalOptions(verticals);
            setServiceOptions(services);
        } catch (error) {
            console.error("Error loading dashboard master data:", error);
        }
    };

    // -----------------------------------------
    // NORMALIZE VALUES
    // -----------------------------------------

    const normalize = (value: unknown): string => {
        return String(value ?? "").trim().toLowerCase();
    };

    // -----------------------------------------
    // GET DATE KEY
    // -----------------------------------------

    const getDateKey = (value: string): string => {
        if (!value) return "";
        return String(value).split("T")[0];
    };

    // -----------------------------------------
    // CALCULATE CONTRACT STATUS
    // -----------------------------------------

    // const getContractStatus = (item: IRequest): string => {
    //     const startDate = getDateKey(item.ContractPeriodStart);
    //     const endDate = getDateKey(item.ContractPeriodEnd);

    //     if (!startDate || !endDate || startDate > endDate) {
    //         return "Inactive";
    //     }

    //     const today = new Date();

    //     const todayDate = [
    //         today.getFullYear(),
    //         String(today.getMonth() + 1).padStart(2, "0"),
    //         String(today.getDate()).padStart(2, "0")
    //     ].join("-");

    //     // Future and current contracts are Active.
    //     return todayDate <= endDate ? "Active" : "Inactive";
    // };


    const getContractStatus = (item: IRequest): string => {
    return item.ActiveOrInactive || "Inactive";
};

    // -----------------------------------------
    // FORMAT DATE DD-MM-YYYY
    // -----------------------------------------

    const formatDate = (value: string): string => {
        if (!value) return "-";

        const datePart = getDateKey(value);
        const parts = datePart.split("-");

        if (parts.length !== 3) return "-";

        const year = parts[0];
        const month = parts[1];
        const day = parts[2];

        return `${day}-${month}-${year}`;
    };



    const activeStatusOptions: IOption[] = [
    { label: "All Status", value: "__ALL__" },

    ...Array.from(
        new Set(
            state.requests.map(item => getContractStatus(item))
        )
    ).map(status => ({
        label: status,
        value: status
    }))
];




    const serviceFilterOptions: IOption[] = [
    { label: "All Services", value: "__ALL__" },

    ...Array.from(
        new Map(
            state.requests
                .filter(item =>
                    item.NatureOfService?.Id &&
                    item.NatureOfService?.Title
                )
                .map(item => [
                    item.NatureOfService!.Id,
                    {
                        label: item.NatureOfService!.Title,
                        value: item.NatureOfService!.Id
                    }
                ])
        ).values()
    )
];
    // -----------------------------------------
    // FILTER OPTIONS
    // -----------------------------------------

    const locationFilterOptions: IOption[] = [
        { label: "All Locations", value: "__ALL__" },
        ...locationOptions
    ];

    const verticalFilterOptions: IOption[] = [
        { label: "All Verticals", value: "__ALL__" },
        ...verticalOptions
    ];

    const departmentFilterOptions: IOption[] = [
        { label: "All Departments", value: "__ALL__" },
        ...departmentOptions
    ];

    // const activeStatusOptions: IOption[] = [
    //     { label: "All Status", value: "__ALL__" },
    //     { label: "Active", value: "Active" },
    //     { label: "Inactive", value: "Inactive" }
    // ];


//     const activeStatusOptions: IOption[] = [
//     { label: "All Status", value: "__ALL__" },
//     ...Array.from(
//         new Set(
//             state.requests
//                 .map(item => item.ActiveOrInactive)
//                 .filter((status): status is string =>
//                     !!status && status.trim() !== ""
//                 )
//         )
//     ).map(status => ({
//         label: status,
//         value: status
//     }))
// ];

    // -----------------------------------------
    // FILTER REQUESTS
    // -----------------------------------------

    const filteredRequests = state.requests.filter((item: IRequest) => {
        const globalSearch = normalize(state.globalSearch);
        const vendorSearch = normalize(state.vendorSearch);
        const activeStatus = getContractStatus(item);


         const matchesReopenedDashboard =
        !isReopenedDashboard ||
        normalize(item.Status) === "reopened";

        const matchesGlobal =
    !globalSearch ||
    (
        // First priority: Request ID
        normalize(item.ReqID).includes(globalSearch)
    ) ||
    (
    [
        item.ReqID,
        item.Title,
        item.VendorFirmName,
        item.VendorCode,
        item.VendorContactName,
        item.VendorEmailID,
        item.Vertical,
        item.Location,
        item.Department,
        item.NatureOfService?.Title,
        item.ProcessOwner?.Title,
        item.Status,
        activeStatus,
        item.Commercial
    ].some(value =>
        String(value ?? "")
            .toLowerCase()
            .includes(globalSearch)
    ))

        const matchesVendor =
            !vendorSearch ||
            normalize(item.VendorFirmName).includes(vendorSearch) ||
            normalize(item.VendorCode).includes(vendorSearch);

        const matchesService =
            !state.selectedService ||
            state.selectedService === "__ALL__" ||
            Number(item.NatureOfService?.Id) ===
                Number(state.selectedService);

        const startDate = getDateKey(item.ContractPeriodStart);

        const matchesFromDate =
            !state.fromDate ||
            (startDate !== "" && startDate >= state.fromDate);

        const matchesToDate =
            !state.toDate ||
            (startDate !== "" && startDate <= state.toDate);

        const itemLocations = (item.Location || "")
            .split(/[,;\n\r]+/)
            .map(location => normalize(location))
            .filter(location => location !== "");

        const selectedLocation = normalize(state.selectedLocation);

        const matchesLocation =
            !selectedLocation ||
            selectedLocation === "__all__" ||
            itemLocations.some(location =>
                location === selectedLocation ||
                location.includes(selectedLocation)
            );

        const selectedVertical = normalize(state.selectedVertical);

        const matchesVertical =
            !selectedVertical ||
            selectedVertical === "__all__" ||
            normalize(item.Vertical) === selectedVertical;

        const selectedDepartment = normalize(state.selectedDepartment);

        const matchesDepartment =
            !selectedDepartment ||
            selectedDepartment === "__all__" ||
            normalize(item.Department) === selectedDepartment;

        const selectedActiveStatus =
            normalize(state.selectedActiveStatus);

        const matchesActiveStatus =
            !selectedActiveStatus ||
            selectedActiveStatus === "__all__" ||
            normalize(activeStatus) === selectedActiveStatus;

        return (
              matchesReopenedDashboard &&
            matchesGlobal &&
            matchesVendor &&
            matchesService &&
            matchesFromDate &&
            matchesToDate &&
            matchesLocation &&
            matchesVertical &&
            matchesDepartment &&
            matchesActiveStatus
        );
    });


    // -----------------------------------------
// RESET ALL FILTERS
// -----------------------------------------

const handleResetFilters = (): void => {
    setState(prev => ({
        ...prev,

        // Normal filters
        globalSearch: "",
        vendorSearch: "",
        selectedService: null,

        // Advanced filters
        fromDate: "",
        toDate: "",
        selectedLocation: null,
        selectedVertical: null,
        selectedDepartment: null,
        selectedActiveStatus: "__ALL__"

        // Keep advanced filter panel visibility unchanged
    }));
};


    


    // -----------------------------------------
    // PROCESS OWNER TEMPLATE
    // -----------------------------------------

    const processOwnerTemplate = (rowData: IRequest) => {
        const name = rowData.ProcessOwner?.Title || "-";

        return (
            <span title={name}>
                {name.length > 25
                    ? name.substring(0, 25) + "..."
                    : name}
            </span>
        );
    };

    // -----------------------------------------
    // NATURE OF SERVICE TEMPLATE
    // -----------------------------------------

    const serviceTemplate = (rowData: IRequest) => {
        const service = rowData.NatureOfService?.Title || "-";

        return (
            <span title={service}>
                {service.length > 25
                    ? service.substring(0, 25) + "..."
                    : service}
            </span>
        );
    };

    // -----------------------------------------
    // DATE TEMPLATES
    // -----------------------------------------

    const startDateTemplate = (rowData: IRequest) =>
        formatDate(rowData.ContractPeriodStart);

    const endDateTemplate = (rowData: IRequest) =>
        formatDate(rowData.ContractPeriodEnd);

    // -----------------------------------------
    // COMMERCIAL TEMPLATE
    // -----------------------------------------

    const commercialTemplate = (rowData: IRequest) => {
        return rowData.Commercial !== null &&
            rowData.Commercial !== undefined &&
            rowData.Commercial !== ""
            ? rowData.Commercial
            : "-";
    };

    // -----------------------------------------
    // SHAREPOINT STATUS TEMPLATE
    // -----------------------------------------

    const statusTemplate = (rowData: IRequest) => {
        return rowData.Status || "-";
    };

    // -----------------------------------------
    // ACTIVE / INACTIVE TEMPLATE
    // -----------------------------------------

    const activeStatusTemplate = (rowData: IRequest) => {
        const status = getContractStatus(rowData);
        const isActive = status === "Active";

        return (
            <span
                className={
                    isActive
                        ? styles.activeStatus
                        : styles.inactiveStatus
                }
            >
                <i className="pi pi-circle-fill" />
                {status}
            </span>
        );
    };

    // -----------------------------------------
    // VIEW ICON: READ-ONLY VIEWFORM (ALL ROLES)
    // -----------------------------------------

    const handleOpenViewForm = (rowData: IRequest): void => {
        // setSelectedRequestId(Number(rowData.Id));
        // setViewFormMode("view"); // No Submit or Reopen button
        // setShowRequestForm(false);
        // setShowViewForm(true);
       setSelectedReqId(Number(rowData.Id));
        setReqFormMode("view");
        navigate("/Viewform")
    };

    // -----------------------------------------
    // EDIT ICON RULES
    // -----------------------------------------

    // Initiator + Reopened  -> RequestForm (edit mode, Submit)
    // Management + Submitted -> ViewForm (read-only, Reopen)
    // Everything else        -> no edit icon




    // const getEditTarget = (
    //     rowData: IRequest
    // ): "requestForm" | "viewForm" | null => {

    //     const currentStatus = normalize(rowData.Status);

    //     if (permissions.isInitiator && currentStatus === "reopened" && location.pathname === "/initiator/all-requests") {
    //         return "requestForm";
    //     }

    //     if (permissions.isManagement && currentStatus === "submitted" && location.pathname === "/management/all-requests") {
    //         return "viewForm";
    //     }

    //     return null;
    // };



    const getEditTarget = (
    rowData: IRequest
): "requestForm" | "viewFormView" | "viewFormEdit" | null => {

    const currentStatus = normalize(rowData.Status);

    // INITIATOR DASHBOARD
    if (isInitiatorDashboard && permissions.isInitiator) {

        if (currentStatus === "submitted") {
            return null;
        }

        if (currentStatus === "reopened") {
            return "requestForm";
        }
    }

    // MANAGEMENT DASHBOARD
    if (isManagementDashboard && permissions.isManagement && rowData.ActiveOrInactive === "Active" && currentStatus === "submitted" ) {

        // if (
        //     currentStatus === "submitted" 
        // ) {
            return "viewFormEdit";
        // }
    }

    // ADMIN / UNAUTHORIZED USER / OTHER STATUS
    return null;
};

    // const handleEditClick = (rowData: IRequest): void => {
    //     const target = getEditTarget(rowData);

    //     if (!target) return;

    //     setSelectedRequestId(Number(rowData.Id));

    //     if (target === "requestForm") {
    //         setRequestFormMode("edit");
    //         setShowViewForm(false);
    //         setShowRequestForm(true);
    //     } else {
    //         setViewFormMode("edit");
    //         setShowRequestForm(false);
    //         setShowViewForm(true);
    //     }
    // };



    const handleEditClick = (rowData: IRequest): void => {

    const target = getEditTarget(rowData);

    if (!target) return;

    // setSelectedRequestId(Number(rowData.Id));
            setSelectedReqId(Number(rowData.Id));
    // Initiator + Reopened
    if (target === "requestForm") {

        // setRequestFormMode("edit");
        setReqFormMode("edit")
        navigate("/Reqform")

        // setShowViewForm(false);
        // setShowRequestForm(true);
    }

    // Initiator + Submitted
    else if (target === "viewFormView") {
setReqFormMode("view")
        navigate("/Viewform")

        // setViewFormMode("view");
        // setShowRequestForm(false);
        // setShowViewForm(true);
    }

    // Management + Submitted / Reopened
    else if (target === "viewFormEdit") {
setReqFormMode("edit")
        navigate("/ViewForm")

        // setViewFormMode("edit");
        // setShowRequestForm(false);
        // setShowViewForm(true);
    }
};

    // -----------------------------------------
    // VIEW AND EDIT BUTTONS
    // -----------------------------------------

    const detailsTemplate = (rowData: IRequest) => (
        <div className={styles.actionButtons}>

            {/* VIEW BUTTON - ALL ROLES */}
            <Button
                icon="pi pi-eye"
                text
                rounded
                className={styles.viewButton}
                // tooltip="View"
                onClick={() => handleOpenViewForm(rowData)}
            />

            {/* EDIT BUTTON - ROLE AND STATUS BASED */}
            {getEditTarget(rowData) !==null && (
                <Button
                    icon="pi pi-pencil"
                    text
                    rounded
                    className={styles.editButton}
                    // tooltip="Edit"
                    onClick={() => handleEditClick(rowData)}
                />
            )}

        </div>
    );

// -----------------------------------------
// CLOSE FORMS
// -----------------------------------------

const handleCloseForm = (): void => {

    setShowViewForm(false);
    setShowRequestForm(false);

    setSelectedRequestId(null);

    setViewFormMode("view");
    setRequestFormMode("new");

    setState(prev => ({
        ...prev,
        selectedRequest: null
    }));


     // Navigate to Initiator All Requests
    navigate("/initiator/all-requests",{ replace: true });

    // Refresh dashboard data
   

    void loadDashboardData();
};

    


// -----------------------------------------
// EXPORT DASHBOARD DATA TO EXCEL
// -----------------------------------------

const handleExport = (): void => {

    const exportData = filteredRequests.map((item: IRequest) => ({
        "Request ID": item.ReqID || "",
        "Process Owner": item.ProcessOwner?.Title || "",
        "Nature of Service": item.NatureOfService?.Title || "",
        "Vendor Code": item.VendorCode || "",
        "Vendor Name": item.VendorFirmName || "",
        "Vendor Contact Name": item.VendorContactName || "",
        "Vendor Contact Number": item.VendorContactNumber || "",
        "Vendor Email": item.VendorEmailID || "",
        "Period Start Date": formatDate(item.ContractPeriodStart),
        "Period End Date": formatDate(item.ContractPeriodEnd),
        "Commercial": item.Commercial || "",
        "Location": item.Location || "",
        "Vertical": item.Vertical || "",
        "Department": item.Department || "",
        "Status": item.Status || "",
        "Active / Inactive": getContractStatus(item)
    }));

    // const worksheet = XLSX.utils.json_to_sheet(exportData);

    // const workbook = XLSX.utils.book_new();

    // XLSX.utils.book_append_sheet(
    //     workbook,
    //     worksheet,
    //     "Dashboard Requests"
    // );

    // XLSX.writeFile(
    //     workbook,
    //     "NDMS_Reports.xlsx"
    // );


    const worksheet = XLSX.utils.json_to_sheet(exportData);

    const headers = Object.keys(exportData[0] || {});

    // Header row: theme background, white bold text
    headers.forEach((_, columnIndex) => {
        const cell = worksheet[
            XLSX.utils.encode_cell({ r: 0, c: columnIndex })
        ];

        cell.s = {
            fill: { patternType: "solid", fgColor: { rgb: "31798A" } },
            font: { bold: true, color: { rgb: "FFFFFF" } },
            alignment: { horizontal: "center", vertical: "center" }
        };
    });

    // Wider columns so the headings fit
    worksheet["!cols"] = headers.map(header => ({
        wch: Math.max(header.length + 4, 18)
    }));

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Dashboard Requests"
    );

    XLSX.writeFile(
        workbook,
        "NDMS_Reports.xlsx"
    );
};

    // -----------------------------------------
    // LOAD DATA ON COMPONENT MOUNT
    // -----------------------------------------

    useEffect(() => {
        setLoader(true)
        void loadDashboardData();
        void loadMasterData();
        void loadPermissions();

        const fontLink = document.createElement("link");
        fontLink.href =
            "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";
        fontLink.rel = "stylesheet";

        document.head.appendChild(fontLink);

        return () => {
            document.head.removeChild(fontLink);
        };
    }, [location.pathname]);

    // -----------------------------------------
    // DISPLAY SEPARATE VIEW FORM
    // -----------------------------------------

    // if (showViewForm && selectedRequestId !== null) {
    //     return (
    //         <ViewForm
    //             requestId={selectedRequestId}
    //             mode={viewFormMode}
    //             onClose={handleCloseForm}
    //         />
    //     );
    // }

    // -----------------------------------------
    // DISPLAY REQUEST FORM IN EDIT MODE
    // -----------------------------------------

    if (showRequestForm && selectedRequestId !== null) {
        return (
            <RequestForm
                mode={requestFormMode}
                requestId={selectedRequestId}
                onClose={handleCloseForm}
            />
        );
    }

    // -----------------------------------------
    // DASHBOARD UI
    // -----------------------------------------

    return loader ?(<> <Loader
            visible={loader}
            message="Loading dashboard..."
        /></>)
        :
        (
        <div className={styles.dashboard}>
            <div className={styles.dashboardContent}>

                {/* TOOLBAR */}
                <div className={styles.toolbar}>
                    <div className={styles.actions}>

                        {/* ADVANCED FILTER */}
                         <Button
                            type="button"
                            icon="pi pi-filter"
                            title="Advanced filters"
                            aria-label="Advanced filters"
                            aria-pressed={state.showAdvancedFilters}
                            className={`${styles.exportButton} ${styles.iconButton} ${
                                state.showAdvancedFilters ? styles.activeButton : ""
                            }`}
                            outlined
                            onClick={() =>
                                setState(prev => ({
                                    ...prev,
                                    showAdvancedFilters:
                                        !prev.showAdvancedFilters
                                }))
                            }
                        />

                        {/* RESET */}
                        <Button
                            type="button"
                            icon="pi pi-refresh"
                            title="Reset filters"
                            aria-label="Reset filters"
                            className={`${styles.exportButton} ${styles.iconButton}`}
                            outlined
                            onClick={handleResetFilters}
                        />

                        {/* EXPORT */}
                        <Button
                            type="button"
                            label="Export"
                            icon="pi pi-download"
                            className={styles.exportButton}
                            outlined
                            onClick={handleExport}
                        />
                    </div>
                </div>

                {/* ADVANCED FILTERS */}
                {state.showAdvancedFilters && (
                    <div className={styles.advancedFilters}>

                        {/* GLOBAL SEARCH */}
                        <div className={styles.advancedFilterItem}>
                            <label>Global Search</label>
                            <span className={`p-input-icon-left ${styles.globalSearch}`}>
                                <i className="pi pi-search" />
                                <InputText
                                    placeholder="Global search..."
                                    value={state.globalSearch}
                                    onChange={e =>
                                        setState(prev => ({
                                            ...prev,
                                            globalSearch: e.target.value
                                        }))
                                    }
                                />
                            </span>
                        </div>

                        {/* VENDOR SEARCH */}
                        <div className={styles.advancedFilterItem}>
                            <label>Vendor Code / Name</label>
                            <InputText
                                placeholder="Vendor code / name..."
                                value={state.vendorSearch}
                                onChange={e =>
                                    setState(prev => ({
                                        ...prev,
                                        vendorSearch: e.target.value
                                    }))
                                }
                            />
                        </div>

                        {/* NATURE OF SERVICE */}
                        <div className={styles.advancedFilterItem}>
                            <label>Nature of Service</label>
                            <Dropdown
                                value={state.selectedService}
                                options={serviceFilterOptions}
                                onChange={e =>
                                    setState(prev => ({
                                        ...prev,
                                        selectedService: e.value
                                    }))
                                }
                                placeholder="All Services"
                                showClear
                                filter
                            />
                        </div>

                        {/* FROM DATE */}
                        
<div className={styles.advancedFilterItem}>
    <label>From Date</label>
    <Calendar
        value={state.fromDate ? new Date(`${state.fromDate}T00:00:00`) : null}
        maxDate={state.toDate ? new Date(`${state.toDate}T00:00:00`) : undefined}
        onChange={e =>
            setState(prev => ({
                ...prev,
                fromDate: e.value
                    ? `${e.value.getFullYear()}-${String(e.value.getMonth() + 1).padStart(2, "0")}-${String(e.value.getDate()).padStart(2, "0")}`
                    : ""
            }))
        }
        dateFormat="dd-mm-yy"
        showIcon
        placeholder="dd-mm-yy"
    />
</div>

{/* TO DATE */}
<div className={styles.advancedFilterItem}>
    <label>To Date</label>
    <Calendar
        value={state.toDate ? new Date(`${state.toDate}T00:00:00`) : null}
        minDate={state.fromDate ? new Date(`${state.fromDate}T00:00:00`) : undefined}
        onChange={e =>
            setState(prev => ({
                ...prev,
                toDate: e.value
                    ? `${e.value.getFullYear()}-${String(e.value.getMonth() + 1).padStart(2, "0")}-${String(e.value.getDate()).padStart(2, "0")}`
                    : ""
            }))
        }
        dateFormat="dd-mm-yy"
        showIcon
        placeholder="dd-mm-yy"
    />
</div>

                        {/* LOCATION
                        <div className={styles.advancedFilterItem}>
                            <label>Location</label>
                            <Dropdown
                                value={state.selectedLocation}
                                options={locationFilterOptions}
                                onChange={e =>
                                    setState(prev => ({
                                        ...prev,
                                        selectedLocation: e.value
                                    }))
                                }
                                placeholder="All Locations"
                                showClear
                                filter
                                className={styles.filterDropdown}
                            />
                        </div>

                        VERTICAL
                        <div className={styles.advancedFilterItem}>
                            <label>Vertical</label>
                            <Dropdown
                                value={state.selectedVertical}
                                options={verticalFilterOptions}
                                onChange={e =>
                                    setState(prev => ({
                                        ...prev,
                                        selectedVertical: e.value
                                    }))
                                }
                                placeholder="All Verticals"
                                showClear
                                filter
                                className={styles.filterDropdown}
                            />
                        </div>

                        DEPARTMENT
                        <div className={styles.advancedFilterItem}>
                            <label>Department</label>
                            <Dropdown
                                value={state.selectedDepartment}
                                options={departmentFilterOptions}
                                onChange={e =>
                                    setState(prev => ({
                                        ...prev,
                                        selectedDepartment: e.value
                                    }))
                                }
                                placeholder="All Departments"
                                showClear
                                filter
                                className={styles.filterDropdown}
                            />
                        </div> */}

                        {/* ACTIVE / INACTIVE */}
                        <div className={styles.advancedFilterItem}>
                            <label>Active / Inactive</label>
                            <Dropdown
                                value={state.selectedActiveStatus}
                                options={activeStatusOptions}
                                onChange={e =>
                                    setState(prev => ({
                                        ...prev,
                                        selectedActiveStatus: e.value
                                    }))
                                }
                                placeholder="All Status"
                                className={styles.filterDropdown}
                            />
                        </div>
                    </div>
                )}

                {/* ERROR */}
                {state.error && (
                    <div className={styles.error}>
                        {state.error}
                    </div>
                )}

                {/* TABLE */}
                <DataTable
                    ref={tableRef}
                    value={filteredRequests}
                    // loading={state.loading}
                    dataKey="Id"
                    className={styles.dataTable}
                    emptyMessage="No requests found."
                    scrollable
                    scrollHeight="flex"
                    tableStyle={{ minWidth: "1250px" }}
                    resizableColumns
                    columnResizeMode="fit"
                    paginator
                    paginatorPosition="bottom"
                    rows={5}
                    // rowsPerPageOptions={[5,10,20,30]}
                    
                >
                    <Column
                        field="ReqID"
                        header="Request ID"
                        style={{ width: "145px" }}
                    />

                    <Column
                        header="Process Owner"
                        body={processOwnerTemplate}
                        style={{ width: "140px" }}
                    />

                    <Column
                        header="Nature of Service"
                        body={serviceTemplate}
                        style={{ width: "140px" }}
                    />

                    <Column
                        field="VendorCode"
                        header="Vendor Code"
                        style={{ width: "110px" }}
                    />

                    <Column
                        field="VendorFirmName"
                        header="Vendor Name"
                        style={{ width: "130px" }}
                    />

                    <Column
                        header="Period Start Date"
                        body={startDateTemplate}
                        style={{ width: "130px" }}
                    />

                    <Column
                        header="Period End Date"
                        body={endDateTemplate}
                        style={{ width: "130px" }}
                    />

                    <Column
                        header="Commercial"
                        body={commercialTemplate}
                        style={{ width: "130px" }}
                    />

                    <Column
                        header="Details"
                        body={detailsTemplate}
                        style={{ width: "90px" }}
                    />

                    <Column
                        header="Status"
                        body={statusTemplate}
                        style={{ width: "100px" }}
                    />

                    <Column
                        header="Active / Inactive"
                        body={activeStatusTemplate}
                        style={{ width: "130px" }}
                    />
                </DataTable>

                {/* FOOTER */}
                {/* <div className={styles.footer}>
                    <div className={styles.role}>
                        <i className="pi pi-user" />
                        Role

                        <Button
                            label="Initiator"
                            size="small"
                        />

                        <Button
                            label="Management"
                            text
                            size="small"
                        />
                    </div>
                </div> */}

            </div>
        </div>
    );
};

export default Dashboard;