
import React, { useEffect, useRef, useState } from "react";

import AppPeoplePicker, {
    IPickerEmployee
} from "../AppPeoplePicker/AppPeoplePicker";

import ReopenPopup from "../ReopenPopup/ReopenPopup";
import AuditLog from "../AuditHistory/AuditHistory";

import styles from "../RequestForm/RequestForm.module.scss";

import {
    getBrandMaster,
    getDepartmentMaster,
    getLocationMaster,
    getNatureOfService,
    getRequestDetails,
    getRequestDocuments,
    getEmployeeMaster,
    getRequestList
} from "../../Services/RequestService";

import {
    getDashboardPermissions,
    reopenRequest
} from "../../Services/WorkflowService";

import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { MultiSelect } from "primereact/multiselect";
import { InputNumber } from "primereact/inputnumber";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";

import { useNavigate } from "react-router-dom";

interface IOption {
    label: string;
    value: any;
}

interface IExistingDocument {
    name: string;
    url: string;
    size: number;
}

interface IViewFormProps {
    requestId: number | null;

    // "view" is used by the View icon.
    // "edit" is used by Management's action to show the Reopen button.
    // The fields remain read-only in both modes.
    mode?: "view" | "edit" | "new";

    onClose: () => void;
    
}

interface IViewFormData {
    Title: string;
    NatureOfService: number | null;
    RefID: number | null;
    VendorCode: number | null;
    VendorFirmName: string;
    VendorContactName: string;
    VendorContactNumber: number | null;
    VendorEmailID: string;
    ContractPeriodStart: Date | null;
    ContractPeriodEnd: Date | null;
    Commercial: string;
    Location: string[];
    Vertical: string;
    Department: string;
    ProcessOwnerEmail: string;
    Month: number;
    Year: number;
    Status: string;
}

const initialFormData: IViewFormData = {
    Title: "",
    NatureOfService: null,
    RefID: null,
    VendorCode: null,
    VendorFirmName: "",
    VendorContactName: "",
    VendorContactNumber: null,
    VendorEmailID: "",
    ContractPeriodStart: null,
    ContractPeriodEnd: null,
    Commercial: "",
    Location: [],
    Vertical: "",
    Department: "",
    ProcessOwnerEmail: "",
    Month: new Date().getMonth() + 1,
    Year: new Date().getFullYear(),
    Status: ""
};

const ViewForm: React.FC<IViewFormProps> = ({
    requestId,
    mode = "view" ,
    onClose
}) => {
    const toast = useRef<Toast>(null);

    const [formData, setFormData] =
        useState<IViewFormData>({ ...initialFormData });

    const [natureOptions, setNatureOptions] = useState<IOption[]>([]);
    const [departmentOptions, setDepartmentOptions] = useState<IOption[]>([]);
    const [brandOptions, setBrandOptions] = useState<IOption[]>([]);
    const [locationOptions, setLocationOptions] = useState<IOption[]>([]);
    const [refOptions, setRefOptions] = useState<IOption[]>([]);

    const [employeeOptions, setEmployeeOptions] =
        useState<IPickerEmployee[]>([]);

    const [selectedProcessOwner, setSelectedProcessOwner] =
        useState<IPickerEmployee[]>([]);

    const [existingDocuments, setExistingDocuments] =
        useState<IExistingDocument[]>([]);

    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);

    const [showReopenPopup, setShowReopenPopup] =
        useState<boolean>(false);

    const [auditRefreshKey, setAuditRefreshKey] =
        useState<number>(0);

        const navigate = useNavigate();

    const [permissions, setPermissions] = useState({
        isManagement: false,
        isInitiator: false,
        isAdmin: false,
        canEdit: false,
        canReopen: false
    });

    const showToast = (
        severity: "success" | "error" | "warn" | "info",
        summary: string,
        detail: string
    ): void => {
        toast.current?.show({
            severity,
            summary,
            detail,
            life: 4000
        });
    };

    const loadViewData = async (): Promise<void> => {
        try {
            setLoading(true);

            const [
                natureData,
                departmentData,
                brandData,
                locationData,
                employeeData,
                requestData,
                item,
                documents,
                userPermissions
            ] = await Promise.all([
                getNatureOfService(),
                getDepartmentMaster(),
                getBrandMaster(),
                getLocationMaster(),
                getEmployeeMaster(),
                getRequestList(),
                getRequestDetails(requestId!),
                getRequestDocuments(requestId!),
                getDashboardPermissions()
            ]);

            setNatureOptions(natureData);
            setDepartmentOptions(departmentData);
            setBrandOptions(brandData);
            setLocationOptions(locationData);
            setEmployeeOptions(employeeData);
            setRefOptions(requestData);

            setExistingDocuments(documents || []);

            setPermissions({
                isManagement: userPermissions.isManagement,
                isInitiator: userPermissions.isInitiator,
                isAdmin: userPermissions.isAdmin,
                canEdit: userPermissions.canEdit,
                canReopen: userPermissions.canReopen
            });

            const ownerEmail = item.ProcessOwner?.EMail || "";

            const selectedEmployee = employeeData.find(
                (employee: IPickerEmployee) =>
                    employee.Email?.toLowerCase() === ownerEmail.toLowerCase()
            );

            setSelectedProcessOwner(
                selectedEmployee ? [selectedEmployee] : []
            );

            setFormData({
                Title: item.Title || "",
                NatureOfService: item.NatureOfService?.Id ?? null,
                RefID: item.RefID?.Id ?? null,
                VendorCode: item.VendorCode ?? null,
                VendorFirmName: item.VendorFirmName || "",
                VendorContactName: item.VendorContactName || "",
                VendorContactNumber: item.VendorContactNumber ?? null,
                VendorEmailID: item.VendorEmailID || "",
                ContractPeriodStart: item.ContractPeriodStart
                    ? new Date(item.ContractPeriodStart)
                    : null,
                ContractPeriodEnd: item.ContractPeriodEnd
                    ? new Date(item.ContractPeriodEnd)
                    : null,
                Commercial: item.Commercial != null
                    ? String(item.Commercial)
                    : "",
                Location: item.Location
                    ? Array.isArray(item.Location)
                        ? item.Location
                        : item.Location.split(",").map(
                            (location: string) => location.trim()
                        )
                    : [],
                Vertical: item.Vertical || "",
                Department: item.Department || "",
                ProcessOwnerEmail: ownerEmail,
                Month: item.Month ?? new Date().getMonth() + 1,
                Year: item.Year ?? new Date().getFullYear(),
                Status: item.Status || ""
            });
        } catch (error) {
            console.error("View form loading error:", error);

            showToast(
                "error",
                "Loading Error",
                "Unable to load request details."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if(requestId) {
            void loadViewData();
        }else{
            onClose()
        }

        const fontLink = document.createElement("link");
        fontLink.href =
            "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";
        fontLink.rel = "stylesheet";
        document.head.appendChild(fontLink);

        return () => {
            document.head.removeChild(fontLink);
        };
    }, [requestId]);

    const canReopen =
        mode === "edit" &&
        permissions.isManagement &&
        formData.Status.trim().toLowerCase() === "submitted";

    const handleReopen = async (comments: string): Promise<void> => {
        if (!canReopen) return;

        try {
            setSaving(true);

            await reopenRequest(requestId!, comments);

            setShowReopenPopup(false);

            setFormData(previous => ({
                ...previous,
                Status: "Reopened"
            }));

            setAuditRefreshKey(previous => previous + 1);



            showToast(
                "success",
                "Request Reopened",
                "The request has been reopened successfully."
            );





            navigate("/management/all-requests");


         
           

        } catch (error) {
            console.error("Error reopening request:", error);

            showToast(
                "error",
                "Reopen Failed",
                "Unable to reopen the request. Please try again."
            );

            throw error;
        } finally {
            setSaving(false);
        }
    };

    const formatDate = (value: Date | null): string => {
        if (!value) return "";

        return value.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    };

    return (
        <div className={styles.requestForm}>
            <Toast ref={toast} position="top-right" />

            <div className={styles.card}>
                <div className={styles.cardHeader}>
                    <h2>View Proposal Request</h2>
                </div>


                <div className={styles.cardBody}>
                    {loading ? (
                        <div
                            style={{
                                padding: "30px",
                                textAlign: "center"
                            }}
                        >
                            Loading request details...
                        </div>
                    ) : (
                        <>
                            {/* 1. PROPOSAL OVERVIEW */}
                            <h3 className={styles.sectionTitle}>
                                1. Proposal Overview
                            </h3>

                            <div className={styles.formGrid}>
                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Process Owner</label>
                                    </div>

                                    <div className={styles.peoplePickerWrapper}>
                                        <AppPeoplePicker
                                            isRequired={false}
                                            employees={employeeOptions}
                                            selectedUsers={selectedProcessOwner}
                                            onChange={() => undefined}
                                            personSelectionLimit={1}
                                            disabled={true}
                                            errorMessage=""
                                        />
                                    </div>
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Nature of the Service</label>
                                    </div>

                                    <Dropdown
                                        value={formData.NatureOfService}
                                        options={natureOptions}
                                        optionLabel="label"
                                        optionValue="value"
                                        disabled={true}
                                        placeholder="Nature of service"
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Reference ID</label>
                                    </div>

                                    <Dropdown
                                        value={formData.RefID}
                                        options={refOptions}
                                        optionLabel="label"
                                        optionValue="value"
                                        disabled={true}
                                        placeholder="Reference ID"
                                    />
                                </div>
                            </div>

                            {/* 2. VENDOR DETAILS */}
                            <h3 className={styles.sectionTitle}>
                                2. Vendor Details
                            </h3>

                            <div className={styles.formGrid}>
                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Vendor Code</label>
                                    </div>

                                    <InputNumber
                                        value={formData.VendorCode}
                                        useGrouping={false}
                                        disabled={true}
                                    />
                                </div>

                                <div className={`${styles.formField} ${styles.span2}`}>
                                    <div className={styles.labelRow}>
                                        <label>Vendor Firm Name</label>
                                    </div>

                                    <InputText
                                        value={formData.VendorFirmName}
                                        disabled={true}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Vendor Contact Name</label>
                                    </div>

                                    <InputText
                                        value={formData.VendorContactName}
                                        disabled={true}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Vendor Contact Number</label>
                                    </div>

                                    <div className={styles.prefixGroup}>
                                        <span className={styles.prefix}>+91</span>

                                        <InputNumber
                                            value={formData.VendorContactNumber}
                                            useGrouping={false}
                                            disabled={true}
                                        />
                                    </div>
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Vendor Email ID</label>
                                    </div>

                                    <InputText
                                        value={formData.VendorEmailID}
                                        disabled={true}
                                    />
                                </div>
                            </div>

                            {/* 3. CONTRACT DETAILS */}
                            <h3 className={styles.sectionTitle}>
                                3. Contract Period, Commercial &amp; Classification
                            </h3>

                            <div className={styles.formGrid}>
                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Contract Period Start</label>
                                    </div>

                                    <InputText
                                        value={formatDate(formData.ContractPeriodStart)}
                                        disabled={true}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Contract Period End</label>
                                    </div>

                                    <InputText
                                        value={formatDate(formData.ContractPeriodEnd)}
                                        disabled={true}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Commercial</label>
                                    </div>

                                    <InputText
                                        value={formData.Commercial}
                                        disabled={true}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Location</label>
                                    </div>

                                    <MultiSelect
                                        value={formData.Location}
                                        options={locationOptions}
                                        optionLabel="label"
                                        optionValue="value"
                                        display="chip"
                                        disabled={true}
                                        placeholder="Location"
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Vertical</label>
                                    </div>

                                    <Dropdown
                                        value={formData.Vertical}
                                        options={brandOptions}
                                        optionLabel="label"
                                        optionValue="value"
                                        disabled={true}
                                        placeholder="Vertical"
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <div className={styles.labelRow}>
                                        <label>Department</label>
                                    </div>

                                    <Dropdown
                                        value={formData.Department}
                                        options={departmentOptions}
                                        optionLabel="label"
                                        optionValue="value"
                                        disabled={true}
                                        placeholder="Department"
                                    />
                                </div>
                            </div>

                            {/* 4. ATTACHMENTS */}
                            <div className={styles.sectionTitleRow}>
                                <h3 className={styles.sectionTitle}>
                                    4. Attachments
                                </h3>

                                {/* <span className={styles.hint}>
                                    Existing request documents
                                </span> */}
                            </div>

                            {existingDocuments.length > 0 ? (
                                <div className={styles.fileList}>
                                    {existingDocuments.map((file, index) => (
                                        <span
                                            key={`${file.url}-${index}`}
                                            className={styles.fileChip}
                                        >
                                            <i className="pi pi-paperclip" />

                                            <a
                                                href={file.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title={file.name}
                                            >
                                                {file.name}
                                            </a>
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div
                                    style={{
                                        padding: "12px",
                                        background: "#f8fafb",
                                        borderRadius: "6px",
                                        color: "#8492a5",
                                        fontSize: "11px"
                                    }}
                                >
                                    No attachments available.
                                </div>
                            )}

                            {/* 5. AUDIT HISTORY */}
                            <div className={styles.auditSection}>
                                <AuditLog
                                    key={auditRefreshKey}
                                    requestId={requestId!}
                                />
                            </div>
                        </>
                    )}
                </div>

                {/* FORM ACTIONS */}
                <div className={styles.formActions}>
                    {canReopen && (
                        <Button
                            type="button"
                            label="Reopen"
                            icon="pi pi-refresh"
                            onClick={() => setShowReopenPopup(true)}
                            disabled={loading || saving}
                        />
                    )}

                    <Button
                        type="button"
                        label="Close"
                        outlined
                        severity="secondary"
                        onClick={onClose}
                        disabled={loading || saving}
                    />
                </div>
            </div>

            {/* REOPEN POPUP IS A SEPARATE COMPONENT */}
            <ReopenPopup
                visible={showReopenPopup}
                loading={saving}
                onCancel={() => setShowReopenPopup(false)}
                onConfirm={handleReopen}
            />
        </div>
    );
};

export default ViewForm;
