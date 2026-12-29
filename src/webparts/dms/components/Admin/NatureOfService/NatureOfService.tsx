
import React, { useEffect, useState, useRef } from "react";

import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";

import styles from "./NatureOfService.module.scss";

import {
    INatureOfService,
    INatureOfServiceState
} from "./INatureOfService";

import {
    getNatureOfServices,
    addNatureOfService,
    updateNatureOfService
} from "../../../Services/NatureOfServiceService";
import Loader from "../../Loader/Loader";


const NatureOfService: React.FC = () => {

    // Toast Reference
    const toast = useRef<Toast>(null);
    const [isChanged, setIsChanged] = useState(false);


    // Initial State
    const [state, setState] = useState<INatureOfServiceState>({
        natureOfServices: [],
        loading: false,
        saving: false,
        searchText: "",
        showDialog: false,
        natureOfServiceName: "",
        selectedNatureOfServiceId: null
    });


    // Update State
    const updateState = (
        updatedValues: Partial<INatureOfServiceState>
    ) => {

        setState(prevState => ({
            ...prevState,
            ...updatedValues
        }));

    };


    // Show Toast Message
    const showToast = (
        severity: "success" | "error" | "warn" | "info",
        summary: string,
        detail: string
    ) => {

        toast.current?.show({
            severity: severity,
            summary: summary,
            detail: detail,
            life: 3000
        });

    };


    // Fetch Nature of Service
    const fetchNatureOfServices = async () => {

        try {

            updateState({
                loading: true
            });

            const response = await getNatureOfServices();

            updateState({
                natureOfServices: response,
                loading: false
            });

        }
        catch (error) {

            console.error(
                "Error fetching Nature of Service:",
                error
            );

            updateState({
                loading: false
            });

            showToast(
                "error",
                "Error",
                "Unable to fetch Nature of Service."
            );

        }

    };


    // Search Nature of Service
    const filteredNatureOfServices = state.natureOfServices.filter(
        (nature: INatureOfService) => {

            return (nature.Title || "")
                .toLowerCase()
                .includes(state.searchText.toLowerCase());

        }
    );


    // Open Dialog for Adding New Nature of Service
    const openDialog = () => {

        setIsChanged(false);

        updateState({
            showDialog: true,
            natureOfServiceName: "",
            selectedNatureOfServiceId: null
        });

    };


    // Open Dialog for Editing Nature of Service
    const editNatureOfService = (
        nature: INatureOfService
    ) => {

        setIsChanged(false);

        updateState({
            showDialog: true,
            natureOfServiceName: nature.Title,
            selectedNatureOfServiceId: nature.Id
        });

    };


    // Close Dialog
    const closeDialog = () => {

        setIsChanged(false);

        updateState({
            showDialog: false,
            natureOfServiceName: "",
            selectedNatureOfServiceId: null
        });

    };


    // Add or Update Nature of Service
    const saveNatureOfService = async () => {

        if (state.selectedNatureOfServiceId !== null && !isChanged) {
            return;
        }

        const natureOfServiceName =
            state.natureOfServiceName.trim();


        // Empty Validation
        if (!natureOfServiceName) {

            showToast(
                "warn",
                "Validation",
                "Please enter Nature of Service."
            );

            return;

        }


         // Only letters and spaces validation
    //  const natureNameRegex = /^[A-Za-z\s]+$/;

    // if (!natureNameRegex.test(natureOfServiceName)) {
    //     showToast(
    //         "warn",
    //         "Invalid Nature of Service",
    //         "Only letters and spaces are allowed."
    //     );
    //     return;
    // }


        // Duplicate Validation
        const isDuplicate = state.natureOfServices.some(
            nature =>
                nature.Title.toLowerCase() ===
                    natureOfServiceName.toLowerCase() &&
                nature.Id !== state.selectedNatureOfServiceId
        );


        if (isDuplicate) {

            showToast(
                "warn",
                "Duplicate Nature of Service",
                "This Nature of Service already exists."
            );

            return;

        }


        try {

            updateState({
                saving: true,
                loading: true
            });


            const isEditing =
                state.selectedNatureOfServiceId !== null;


            if (isEditing) {

                // Update Existing Nature of Service
                await updateNatureOfService(
                    state.selectedNatureOfServiceId!,
                    natureOfServiceName
                );

            }
            else {

                // Add New Nature of Service
                await addNatureOfService(
                    natureOfServiceName
                );

            }


            // Close Dialog
            updateState({
                showDialog: false,
                natureOfServiceName: "",
                selectedNatureOfServiceId: null,
                saving: false
            });


            // Success Toast
            showToast(
                "success",
                "Success",
                isEditing
                    ? "Nature of Service updated successfully."
                    : "Nature of Service added successfully."
            );


            // Refresh List
            await fetchNatureOfServices();

        }
        catch (error) {

            console.error(
                "Error saving Nature of Service:",
                error
            );

            updateState({
                saving: false
            });

            showToast(
                "error",
                "Error",
                "Unable to save Nature of Service. Please try again."
            );

        }

    };


    // Load Poppins Font
    useEffect(() => {

        const fontLink = document.createElement("link");

        fontLink.href =
            "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";

        fontLink.rel = "stylesheet";

        document.head.appendChild(fontLink);

        return () => {
            document.head.removeChild(fontLink);
        };

    }, []);


    // Fetch Data on Component Load
    useEffect(() => {

      void  fetchNatureOfServices();

    }, []);


    // Dialog Footer
    const dialogFooter = (

        <div className={styles.dialogFooter}>

            <Button
                label="Cancel"
                className={styles.cancelButton}
                onClick={closeDialog}
                disabled={state.saving}
            />

            <Button
                label={
                    state.selectedNatureOfServiceId !== null
                        ? "Update"
                        : "Add"
                }
                className={styles.addButton}
                onClick={saveNatureOfService}
                loading={state.saving}
                disabled={
                    state.saving ||
                    (state.selectedNatureOfServiceId !== null && !isChanged)
                }
                style={
                    state.selectedNatureOfServiceId !== null && !isChanged
                        ? { cursor: "not-allowed", pointerEvents: "auto" }
                        : undefined
                }
            />

        </div>

    );


    return (

        <div className={styles.natureContainer}>

            {/* Toast Notification */}
            <Toast
                ref={toast}
                position="top-right"
            />

        <Loader
    visible={state.loading || state.saving}
    message={
        state.saving
            ? (state.selectedNatureOfServiceId !== null
                ? "Updating nature of service..."
                : "Adding nature of service...")
            : "Loading nature of service..."
    }
/>

            {/* Header */}
            <div className={styles.header}>

                <div className={styles.titleSection}>

                    <h3>Nature of Service</h3>

                </div>


                <div className={styles.headerActions}>

                    {/* Search */}
                   <span className={`p-input-icon-left ${styles.searchContainer}`}>

    <i className={`pi pi-search ${styles.searchIcon}`}></i>

    <InputText
        placeholder="Search Nature of Service..."
        value={state.searchText}
        onChange={(e) =>
            updateState({
                searchText: e.target.value
            })
        }
        className={styles.searchInput}
    />

</span>


                    {/* Add New Button */}
                    <Button
                        label="Add New"
                        icon="pi pi-plus"
                        className={styles.addNewButton}
                        onClick={openDialog}
                    />

                </div>

            </div>


            {/* Nature of Service List */}
           
           {/* Nature of Service Table */}
<div className={styles.tableContainer}>

    {state.loading ? (

        <div className={styles.emptyMessage}>
            Loading nature of service...
        </div>

    ) : (

        <table className={styles.natureTable}>

            <thead>
                <tr>
                    <th>Nature of Service</th>

                    <th className={styles.actionsHeader}>
                        Actions
                    </th>
                </tr>
            </thead>

            <tbody>

                {filteredNatureOfServices.length > 0 ? (

                    filteredNatureOfServices.map(
                        (nature: INatureOfService) => (

                            <tr key={nature.Id}>

                                {/* Nature of Service Name */}
                                <td className={styles.natureName}>
                                    {nature.Title || "-"}
                                </td>

                                {/* Actions */}
                                <td className={styles.actionsCell}>

                                    <button
                                        type="button"
                                        className={styles.editButton}
                                        onClick={() =>
                                            editNatureOfService(nature)
                                        }
                                        // aria-label="Edit Nature of Service"
                                    >
                                        <i className="pi pi-pencil" />
                                    </button>

                                </td>

                            </tr>

                        )

                    )

                ) : (

                    <tr>
                        <td
                            colSpan={2}
                            className={styles.noData}
                        >
                            {state.searchText
                                ? "No matching nature of service found."
                                : "No nature of service available. Add a new one."}
                        </td>
                    </tr>

                )}

            </tbody>

        </table>

    )}

</div>


            {/* Add / Edit Dialog */}
            <Dialog
                header={
                    state.selectedNatureOfServiceId !== null
                        ? "Edit Nature of Service"
                        : "Add New Nature of Service"
                }
                visible={state.showDialog}
                onHide={closeDialog}
                footer={dialogFooter}
                modal
                draggable={false}
                resizable={false}
                className={styles.natureDialog}
                style={{
                    width: "400px"
                }}
            >

                <div className={styles.dialogBody}>

                    {/* Label */}
                    <label htmlFor="natureOfServiceName">

                        Nature of Service

                        <span className={styles.required}>
                            {" "}*
                        </span>

                    </label>


                    {/* Input */}
                    <InputText
    value={state.natureOfServiceName}
    onChange={(e) => {
        const value = e.target.value;

        if (/^[A-Za-z\s]*$/.test(value)) {
            updateState({ natureOfServiceName: value });
            setIsChanged(true);
        }
    }}
    placeholder="Enter Nature of Service"
    className={styles.natureInput}

    disabled={state.saving}
    onKeyDown={(e) => {

                            if (
                                e.key === "Enter" &&
                                !state.saving &&
                                (state.selectedNatureOfServiceId === null || isChanged)
                            ) {
                              void  saveNatureOfService();
                            }

                        }}
/>

                </div>

            </Dialog>

        </div>

    );

};

export default NatureOfService;
