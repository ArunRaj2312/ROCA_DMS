import React, { useEffect, useRef, useState } from "react";

import AppPeoplePicker, {
  IPickerEmployee,
} from "../AppPeoplePicker/AppPeoplePicker";

import styles from "./RequestForm.module.scss";

import { addAuditLog } from "../../Services/AuditService";

import {
  getBrandMaster,
  getDepartmentMaster,
  getLocationMaster,
  getNatureOfService,
  getRequestList,
  getRequestDetails,
  getRequestDocuments,
  addRequest,
  generateNextRequestID,
  updateRequestID,
  uploadRequestFiles,
  copyRequestDocuments,
  getEmployeeMaster,
  updateRequestActiveOrInactive,
} from "../../Services/RequestService";

import { resubmitRequest } from "../../Services/WorkflowService";

import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { MultiSelect } from "primereact/multiselect";
import { Calendar } from "primereact/calendar";
import { InputNumber } from "primereact/inputnumber";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";
import Loader from "../Loader/Loader";
import { sendNewRequestEmail } from "../../Services/EmailService";

export interface IRequestFormData {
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

interface IOption {
  label: string;
  value: any;
}

interface IExistingDocument {
  name: string;
  url: string;
  size: number;
}

interface IRequestFormProps {
  mode: "new" | "edit" | "view";
  requestId: number | null;
  onClose: () => void;
}

const MAX_FILE_SIZE = 31 * 1024 * 1024;

const initialFormData: IRequestFormData = {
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
  Status: "",
};

const RequestForm: React.FC<IRequestFormProps> = ({
  mode,
  requestId,
  onClose,
}) => {
  const toast = useRef<Toast>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<IRequestFormData>({
    ...initialFormData,
  });

  const isReopenedEdit =
    isEditMode && formData.Status?.trim().toLowerCase() === "reopened";

  const [natureOptions, setNatureOptions] = useState<IOption[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<IOption[]>([]);
  const [brandOptions, setBrandOptions] = useState<IOption[]>([]);
  const [locationOptions, setLocationOptions] = useState<IOption[]>([]);
  const [refOptions, setRefOptions] = useState<IOption[]>([]);

  const [employeeOptions, setEmployeeOptions] = useState<IPickerEmployee[]>([]);

  const [selectedProcessOwner, setSelectedProcessOwner] = useState<
    IPickerEmployee[]
  >([]);

  // Documents selected from a reference request in New mode,
  // or documents already attached to the current request in Edit mode.
  const [existingDocuments, setExistingDocuments] = useState<
    IExistingDocument[]
  >([]);

  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChanged, setIsChanged] = useState<boolean>(false);

  const showToast = (
    severity: "success" | "error" | "warn" | "info",
    summary: string,
    detail: string,
  ): void => {
    toast.current?.show({
      severity,
      summary,
      detail,
      life: 4000,
    });
  };

  const updateField = <K extends keyof IRequestFormData>(
    field: K,
    value: IRequestFormData[K],
  ): void => {
    setIsChanged(true);
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleProcessOwnerChange = (selectedUsers: IPickerEmployee[]): void => {
    setIsChanged(true);
    setSelectedProcessOwner(selectedUsers);

    updateField("ProcessOwnerEmail", selectedUsers[0]?.Email || "");
  };

  const populateForm = (item: any, employeeData: IPickerEmployee[]): void => {
    const ownerEmail = item?.ProcessOwner?.EMail || "";

    const selectedEmployee = employeeData.find(
      (employee) => employee.Email?.toLowerCase() === ownerEmail.toLowerCase(),
    );

    setSelectedProcessOwner(selectedEmployee ? [selectedEmployee] : []);

    setFormData({
      Title: item?.Title || "",
      NatureOfService: item?.NatureOfService?.Id ?? null,
      RefID: item?.RefID?.Id ?? null,
      VendorCode: item?.VendorCode ?? null,
      VendorFirmName: item?.VendorFirmName || "",
      VendorContactName: item?.VendorContactName || "",
      VendorContactNumber: item?.VendorContactNumber ?? null,
      VendorEmailID: item.VendorEmailID || "",
      ContractPeriodStart: item.ContractPeriodStart
        ? new Date(item.ContractPeriodStart)
        : null,
      ContractPeriodEnd: item.ContractPeriodEnd
        ? new Date(item.ContractPeriodEnd)
        : null,
      Commercial: item.Commercial !== null ? String(item.Commercial) : "",
      Location: item.Location
        ? Array.isArray(item.Location)
          ? item.Location
          : item.Location.split(",").map((location: string) => location.trim())
        : [],
      Vertical: item.Vertical || "",
      Department: item.Department || "",
      ProcessOwnerEmail: ownerEmail,
      Month: item.Month ?? new Date().getMonth() + 1,
      Year: item.Year ?? new Date().getFullYear(),
      Status: item.Status || "",
    });
  };

  const getData = async (): Promise<void> => {
    try {
      setLoading(true);

      const [
        natureData,
        departmentData,
        brandData,
        locationData,
        requestData,
        employeeData,
      ] = await Promise.all([
        getNatureOfService(),
        getDepartmentMaster(),
        getBrandMaster(),
        getLocationMaster(),
        getRequestList(),
        getEmployeeMaster(),
      ]);

      setNatureOptions(natureData);
      setDepartmentOptions(departmentData);
      setBrandOptions(brandData);
      setLocationOptions(locationData);
      setRefOptions(requestData);
      setEmployeeOptions(employeeData);

      if (isEditMode) {
        if (!requestId) {
          throw new Error("Request ID is required in edit mode.");
        }

        const [item, documents] = await Promise.all([
          getRequestDetails(requestId),
          getRequestDocuments(requestId),
        ]);

        populateForm(item, employeeData);
        setExistingDocuments(documents || []);
        setIsChanged(false);
      }
    } catch (error) {
      console.error("Error loading request form:", error);

      showToast("error", "Loading Error", "Unable to load request details.");
    } finally {
      setLoading(false);
    }
  };

  // Reference ID auto-population is used when creating a new request
  // or editing a request with Reopened status.
  const handleChange = async (
    field: keyof IRequestFormData,
    value: any,
  ): Promise<void> => {
    // Handle other fields normally.
    if (field !== "RefID" || (isEditMode && !isReopenedEdit)) {
      setIsChanged(true);
      setFormData((previous) => ({
        ...previous,
        [field]: value,
      }));
      return;
    }

    setIsChanged(true);

    // Reference ID cleared.
    if (value === null || value === undefined || value === "") {
      setFormData((previous) => ({
        ...previous,
        RefID: null,

        // Clear all auto-populated fields.
        NatureOfService: null,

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

        Status: isReopenedEdit ? previous.Status : "",
      }));

      // Clear selected Process Owner.
      setSelectedProcessOwner([]);

      // Clear documents populated from the reference.
      setExistingDocuments([]);

      // Keep manually selected new files.
      return;
    }

    // Reference ID selected.
    try {
      setFormData((previous) => ({
        ...previous,
        RefID: value,
      }));

      const [item, documents] = await Promise.all([
        getRequestDetails(value),
        getRequestDocuments(value),
      ]);

      setExistingDocuments(documents || []);

      const ownerEmail = item.ProcessOwner?.EMail || "";

      const selectedEmployee = employeeOptions.find(
        (employee) =>
          employee.Email?.toLowerCase() === ownerEmail.toLowerCase(),
      );

      setSelectedProcessOwner(selectedEmployee ? [selectedEmployee] : []);

      setFormData((previous) => ({
        ...previous,

        RefID: value,
        NatureOfService: item.NatureOfService?.Id ?? null,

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

        Commercial: item.Commercial !== null ? String(item.Commercial) : "",

        Location: item.Location
          ? Array.isArray(item.Location)
            ? item.Location
            : item.Location.split(",").map((location: string) =>
                location.trim(),
              )
          : [],

        Vertical: item.Vertical || "",
        Department: item.Department || "",
        ProcessOwnerEmail: ownerEmail,

        Month: item.Month ?? new Date().getMonth() + 1,
        Year: item.Year ?? new Date().getFullYear(),

        Status: isReopenedEdit ? previous.Status : "",
      }));

      showToast(
        "success",
        "Reference Loaded",
        "Request details and documents populated successfully.",
      );
    } catch (error) {
      console.error("Reference loading error:", error);

      showToast(
        "error",
        "Reference Error",
        "Unable to load reference request.",
      );
    }
  };

  const clearReferenceData = (referenceId: number | null): void => {
    setFormData((previous) => ({
      ...previous,
      RefID: referenceId,
      NatureOfService: null,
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
      Status: "",
    }));

    setSelectedProcessOwner([]);

    // Remove documents populated from the previous reference.
    setExistingDocuments([]);

    // Do not clear files: these are documents manually selected by the user.
  };

  const validateForm = (): boolean => {
    // 1. Process Owner - People Picker
    if (!selectedProcessOwner[0]?.Email) {
      showToast("warn", "Validation Warning", "Please select Process Owner.");
      return false;
    }

    // 2. Nature of Service
    if (!formData.NatureOfService) {
      showToast(
        "warn",
        "Validation Warning",
        "Please select Nature of Service.",
      );
      return false;
    }

    // 3. Vendor Code
    if (formData.VendorCode === null || formData.VendorCode === undefined) {
      showToast("warn", "Validation Warning", "Please enter Vendor Code.");
      return false;
    }

    // 4. Vendor Firm Name
    if (!formData.VendorFirmName.trim()) {
      showToast("warn", "Validation Warning", "Please enter Vendor Firm Name.");
      return false;
    }

    // 5. Vendor Contact Name
    if (!formData.VendorContactName.trim()) {
      showToast(
        "warn",
        "Validation Warning",
        "Please enter Vendor Contact Name.",
      );
      return false;
    }

    // Vendor Contact Number
    if (!formData.VendorContactNumber) {
      showToast("warn", "Validation Warning", "Please enter the phone number.");
      return false;
    }

    const phoneNumber = String(formData.VendorContactNumber);

    if (!/^[0-9]{10}$/.test(phoneNumber)) {
      showToast(
        "warn",
        "Validation Warning",
        "Please enter a valid 10-digit phone number.",
      );
      return false;
    }

    // 7. Vendor Email ID
    if (!formData.VendorEmailID.trim()) {
      showToast("warn", "Validation Warning", "Please enter Vendor Email ID.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.VendorEmailID.trim())) {
      showToast(
        "warn",
        "Validation Warning",
        "Please enter a valid Vendor Email ID.",
      );
      return false;
    }

    // 8. Contract Period Start Date
    if (!formData.ContractPeriodStart) {
      showToast(
        "warn",
        "Validation Warning",
        "Please select Contract Period Start Date.",
      );
      return false;
    }

    // 9. Contract Period End Date
    if (!formData.ContractPeriodEnd) {
      showToast(
        "warn",
        "Validation Warning",
        "Please select Contract Period End Date.",
      );
      return false;
    }

    // 10. End Date validation
    const startDate = new Date(formData.ContractPeriodStart);
    const endDate = new Date(formData.ContractPeriodEnd);

    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    if (endDate < startDate) {
      showToast(
        "warn",
        "Validation Warning",
        "Contract Period End Date cannot be before Start Date.",
      );
      return false;
    }

    // 11. Commercial
    if (!formData.Commercial.trim()) {
      showToast("warn", "Validation Warning", "Please enter Commercial.");
      return false;
    }

    // 12. Location
    if (!formData.Location || formData.Location.length === 0) {
      showToast("warn", "Validation Warning", "Please select Location.");
      return false;
    }

    // 13. Vertical
    if (!formData.Vertical) {
      showToast("warn", "Validation Warning", "Please select Vertical.");
      return false;
    }

    // 14. Department
    if (!formData.Department) {
      showToast("warn", "Validation Warning", "Please select Department.");
      return false;
    }

    // Document Validation
    if (existingDocuments.length === 0 && files.length === 0) {
      showToast(
        "warn",
        "Validation Warning",
        "Please upload at least one document.",
      );
      return false;
    }

    return true;
  };

  const addFiles = (fileList: FileList | null): void => {
    if (!fileList) return;

    const incoming = Array.from(fileList);
    const tooBig = incoming.filter((file) => file.size > MAX_FILE_SIZE);
    const valid = incoming.filter((file) => file.size <= MAX_FILE_SIZE);

    if (tooBig.length) {
      showToast(
        "error",
        "File Size Error",
        `${tooBig.map((file) => file.name).join(", ")} exceed(s) the 30 MB limit.`,
      );
    }

    if (valid.length) {
      setIsChanged(true);
      setFiles((previous) => [...previous, ...valid]);

      // showToast(
      //   "success",
      //   "Files Added",
      //   `${valid.length} file(s) selected successfully.`,
      // );
    }
  };

  const removeFile = (index: number): void => {
    setIsChanged(true);
    setFiles((previous) => previous.filter((_, i) => i !== index));
  };

  const removeReferenceDocument = (index: number): void => {
    // This removes the file only from the copy selection.
    // The original reference document is not deleted.
    setIsChanged(true);
    setExistingDocuments((previous) => previous.filter((_, i) => i !== index));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();

    if (isEditMode && !isChanged) return;
    if (loading || isSubmitting || !validateForm()) return;
    setIsSubmitting(true);

    try {
      // setLoading(true);

      const submitData: IRequestFormData = {
        ...formData,
        Title: "",
        ProcessOwnerEmail: selectedProcessOwner[0]?.Email || "",
        Status: "Submitted",
      };

      if (isEditMode) {
        if (!requestId) {
          throw new Error("Request ID is missing.");
        }

        // Update the existing request. Do not create a new item
        // or generate a new Request ID during resubmission.
        await resubmitRequest(requestId, submitData, "");

        // // Create a NEW AuditLog entry for every resubmission.
        // await addAuditLog(requestId, "Submitted", "-");

        // Upload only newly selected files to this existing request.
        if (files.length > 0) {
          await uploadRequestFiles(requestId, files);
        }

        showToast(
          "success",
          "Request Submitted",
          "The reopened request has been updated successfully.",
        );
      } else {
        // Create a new request.
        const itemId = await addRequest(submitData);

        // Calculate and save Active/Inactive status.
        await updateRequestActiveOrInactive(itemId);

        // Generate and save the Request ID.
        const reqID = await generateNextRequestID();

        await updateRequestID(itemId, reqID);

        // Create AuditLog entry.
        await addAuditLog(itemId, "Submitted", "-");

        // Copy selected reference documents.
        if (existingDocuments.length > 0) {
          await copyRequestDocuments(existingDocuments, itemId);
        }

        // Upload newly selected files.
        if (files.length > 0) {
          await uploadRequestFiles(itemId, files);
        }

        // Send email to Management.
        // Email failure should not undo the saved request.
        try {
          await sendNewRequestEmail(itemId);
        } catch (emailError) {
          console.error(
            "Request saved, but new request email failed:",
            emailError,
          );

          showToast(
            "warn",
            "Email Notification",
            "Request saved successfully, but the email notification could not be sent.",
          );
        }

        showToast(
          "success",
          "Request Submitted",
          `Request ${reqID} saved successfully.`,
        );
      }

      // Display toast before closing the form
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (error) {
      console.error("Request submission error:", error);

      const message =
        error instanceof Error ? error.message : "Unable to submit request.";

      showToast("error", "Submission Error", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = (): void => {
    setFormData({ ...initialFormData });
    setSelectedProcessOwner([]);
    setExistingDocuments([]);
    setFiles([]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  useEffect(() => {
    populateForm(initialFormData, []);
    setExistingDocuments([]);
    void getData();

    const fontLink = document.createElement("link");
    fontLink.href =
      "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";
    fontLink.rel = "stylesheet";
    document.head.appendChild(fontLink);

    return () => {
      document.head.removeChild(fontLink);
    };
  }, [requestId, mode]);

  return (
    <div className={styles.requestForm}>
      <Toast ref={toast} position="top-right" />

      <Loader visible={isSubmitting} message="Submitting request..." />

      <form className={styles.card} onSubmit={handleSubmit}>
        <div className={styles.cardHeader}>
          <h2>
            {isEditMode ? "Edit Proposal Request" : "New Proposal Request"}
          </h2>
        </div>

        <div className={styles.cardBody}>
          {loading && (
            <div style={{ padding: "15px", textAlign: "center" }}>
              Loading request details...
            </div>
          )}

          {!loading && (
            <>
              <h3 className={styles.sectionTitle}>1. Proposal Overview</h3>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Process Owner <span>*</span>
                    </label>
                  </div>

                  <div className={styles.peoplePickerWrapper}>
                    <AppPeoplePicker
                      isRequired={true}
                      employees={employeeOptions}
                      selectedUsers={selectedProcessOwner}
                      onChange={handleProcessOwnerChange}
                      personSelectionLimit={1}
                      disabled={false}
                      errorMessage=""
                    />
                  </div>
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Nature of the Service <span>*</span>
                    </label>
                  </div>

                  <Dropdown
                    value={formData.NatureOfService}
                    options={natureOptions}
                    onChange={(e) =>
                      void handleChange("NatureOfService", e.value)
                    }
                    placeholder="Select service..."
                    optionLabel="label"
                    optionValue="value"
                    filter
                    showClear
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>Reference ID</label>
                    {/* <em>Optional</em> */}
                  </div>

                  <Dropdown
                    value={formData.RefID}
                    options={
                      isReopenedEdit && requestId !== null
                        ? refOptions.filter(
                            (option) =>
                              Number(option.value) !== Number(requestId),
                          )
                        : refOptions
                    }
                    onChange={(e) => void handleChange("RefID", e.value)}
                    placeholder="Select Request ID"
                    optionLabel="label"
                    optionValue="value"
                    filter
                    showClear={true}
                    disabled={isEditMode && !isReopenedEdit}
                  />
                </div>
              </div>

              <h3 className={styles.sectionTitle}>2. Vendor Details</h3>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Vendor Code <span>*</span>
                    </label>
                  </div>

                  <InputNumber
                    value={formData.VendorCode}
                    onValueChange={(e) =>
                      updateField("VendorCode", e.value ?? null)
                    }
                    placeholder="e.g., 2111"
                    useGrouping={false}
                  />
                </div>

                <div className={`${styles.formField} ${styles.span2}`}>
                  <div className={styles.labelRow}>
                    <label>
                      Vendor Firm Name <span>*</span>
                    </label>
                  </div>

                  <InputText
                    value={formData.VendorFirmName}
                    onChange={(e) =>
                      updateField("VendorFirmName", e.target.value)
                    }
                    placeholder="e.g., Jay&Co"
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Vendor Contact Name <span>*</span>
                    </label>
                  </div>

                  <InputText
                    value={formData.VendorContactName}
                    onChange={(e) =>
                      updateField("VendorContactName", e.target.value)
                    }
                    placeholder="Contact name"
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Vendor Contact Number <span>*</span>
                    </label>
                    {/* <em>10-digit</em> */}
                  </div>

                  <div className={styles.prefixGroup}>
                    <span className={styles.prefix}>+91</span>

                    <InputNumber
                      value={formData.VendorContactNumber}
                      onValueChange={(e) =>
                        updateField("VendorContactNumber", e.value ?? null)
                      }
                      placeholder="Please Enter"
                      useGrouping={false}
                      max={9999999999}
                      maxLength={10}
                    />
                  </div>
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Vendor Email ID <span>*</span>
                    </label>
                  </div>

                  <InputText
                    value={formData.VendorEmailID}
                    onChange={(e) =>
                      updateField("VendorEmailID", e.target.value)
                    }
                    placeholder="Vendor email"
                  />
                </div>
              </div>

              <h3 className={styles.sectionTitle}>
                3. Contract Period, Commercial &amp; Classification
              </h3>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Contract Period Start <span>*</span>
                    </label>
                  </div>

                  <Calendar
                    value={formData.ContractPeriodStart}
                    onChange={(e) => {
                      const startDate = (e.value as Date) ?? null;

                      setFormData((previous) => ({
                        ...previous,
                        ContractPeriodStart: startDate,
                      }));

                      // Check whether the existing End Date is valid.
                      if (startDate && formData.ContractPeriodEnd) {
                        const selectedStart = new Date(startDate);
                        const selectedEnd = new Date(
                          formData.ContractPeriodEnd,
                        );

                        selectedStart.setHours(0, 0, 0, 0);
                        selectedEnd.setHours(0, 0, 0, 0);

                        if (selectedEnd < selectedStart) {
                          showToast(
                            "warn",
                            "Invalid Contract Period",
                            "End Date cannot be earlier than Start Date. Please select a valid End Date.",
                          );

                          setFormData((previous) => ({
                            ...previous,
                            ContractPeriodStart: startDate,
                            ContractPeriodEnd: null,
                          }));
                        }
                      }
                    }}
                    placeholder="dd-mm-yyyy"
                    showIcon
                    dateFormat="dd-mm-yy"
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Contract Period End <span>*</span>
                    </label>
                  </div>

                  <Calendar
                    value={formData.ContractPeriodEnd}
                    onChange={(e) => {
                      const endDate = (e.value as Date) ?? null;

                      if (endDate && formData.ContractPeriodStart) {
                        const selectedStart = new Date(
                          formData.ContractPeriodStart,
                        );
                        const selectedEnd = new Date(endDate);

                        selectedStart.setHours(0, 0, 0, 0);
                        selectedEnd.setHours(0, 0, 0, 0);

                        if (selectedEnd < selectedStart) {
                          showToast(
                            "warn",
                            "Invalid Contract Period",
                            "End Date cannot be earlier than Start Date.",
                          );

                          return;
                        }
                      }

                      updateField("ContractPeriodEnd", endDate);
                    }}
                    placeholder="dd-mm-yyyy"
                    showIcon
                    dateFormat="dd-mm-yy"
                    minDate={formData.ContractPeriodStart ?? undefined}
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Commercial <span>*</span>
                    </label>
                  </div>

                  <InputText
                    value={formData.Commercial}
                    onChange={(e) => updateField("Commercial", e.target.value)}
                    placeholder="e.g., 100000"
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Location <span>*</span>
                    </label>
                  </div>

                  <MultiSelect
                    value={formData.Location}
                    options={locationOptions}
                    onChange={(e) => updateField("Location", e.value || [])}
                    placeholder="Select locations..."
                    optionLabel="label"
                    optionValue="value"
                    panelClassName="dmsMultiPanel"
                    display="chip"
                    filter
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Vertical <span>*</span>
                    </label>
                  </div>

                  <Dropdown
                    value={formData.Vertical}
                    options={brandOptions}
                    onChange={(e) => updateField("Vertical", e.value)}
                    placeholder="Select vertical..."
                    optionLabel="label"
                    optionValue="value"
                    filter
                  />
                </div>

                <div className={styles.formField}>
                  <div className={styles.labelRow}>
                    <label>
                      Department <span>*</span>
                    </label>
                  </div>

                  <Dropdown
                    value={formData.Department}
                    options={departmentOptions}
                    onChange={(e) => updateField("Department", e.value)}
                    placeholder="Select department..."
                    optionLabel="label"
                    optionValue="value"
                    filter
                  />
                </div>
              </div>

              <div className={styles.sectionTitleRow}>
                <h3 className={styles.sectionTitle}>4. Attachments</h3>
                <span className={styles.hint}>
                  All formats · Max 30 MB per file
                </span>
              </div>

              <div
                className={`${styles.uploadArea} ${dragOver ? styles.dragOver : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(false);
                  addFiles(event.dataTransfer.files);
                }}
              >
                <span className={styles.uploadIcon}>
                  <i className="pi pi-upload" />
                </span>

                <div className={styles.uploadText}>
                  <strong>
                    Drop files here or click to attach multiple files
                  </strong>
                  <small>PDF, Excel, Word, images, archives up to 30 MB</small>
                </div>

                <Button
                  type="button"
                  label="Browse Files"
                  outlined
                  className={styles.browseBtn}
                  onClick={(event) => {
                    event.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                />

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  hidden
                  onChange={(event) => {
                    addFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>

              {(files.length > 0 || existingDocuments.length > 0) && (
                <div className={styles.fileList}>
                  {files.map((file, index) => (
                    <span key={`new-${index}`} className={styles.fileChip}>
                      <i className="pi pi-paperclip" />
                      <span title={file.name}>{file.name}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => removeFile(index)}
                      >
                        <i className="pi pi-times" />
                      </button>
                    </span>
                  ))}

                  {existingDocuments.map((file, index) => (
                    <span
                      key={`existing-${file.url}-${index}`}
                      className={styles.fileChip}
                    >
                      <i className="pi pi-paperclip" />

                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={file.name}
                        onClick={(event) => event.stopPropagation()}
                      >
                        {file.name}
                      </a>

                      {!isEditMode && (
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          title="Remove from this request"
                          onClick={() => removeReferenceDocument(index)}
                        >
                          <i className="pi pi-times" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className={styles.formActions}>
          <Button
            type="button"
            label="Cancel"
            outlined
            severity="secondary"
            onClick={(event) => {
              event.preventDefault();
              onClose();
            }}
            disabled={loading}
          />

          {/* {!isEditMode && (
                        <Button
                            type="button"
                            label="Reset"
                            outlined
                            severity="secondary"
                            onClick={handleReset}
                            disabled={loading}
                        />
                    )} */}

          {/* <Button
                        type="submit"
                        label={isEditMode ? "Submit" : "Submit"}
                        icon="pi pi-check-circle"
                        loading={loading}
                        disabled={loading}
                    /> */}

          <Button
            type="submit"
            label={
              isSubmitting
                ? "Submitting..."
                : formData.Status == "Reopened"
                  ? "Re-submit"
                  : "Submit"
            }
            icon={isSubmitting ? "pi pi-spin pi-spinner" : "pi pi-check"}
            disabled={loading || isSubmitting || (isEditMode && !isChanged)}
            style={
              isEditMode && !isChanged
                ? { cursor: "not-allowed", pointerEvents: "auto" }
                : undefined
            }
          />
        </div>
      </form>
    </div>
  );
};

export default RequestForm;
