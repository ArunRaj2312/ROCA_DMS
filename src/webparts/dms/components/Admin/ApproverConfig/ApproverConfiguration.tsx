
import React, { useEffect, useRef, useState } from "react";

import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { Toast } from "primereact/toast";

import AppPeoplePicker, {
    IPickerEmployee
} from "../../AppPeoplePicker/AppPeoplePicker";

import styles from "./ApproverConfiguration.module.scss";

import { getRoles } from "../../../Services/RoleService";
import { getEmployeeMaster } from "../../../Services/RequestService";

import {
    getApproverConfigurations,
    saveApproverConfiguration
} from "../../../Services/ApproverConfigurationService";

import {
    IApproverConfiguration,
    IApproverConfigurationState
} from "./IApproverConfiguration";
import Loader from "../../Loader/Loader";


const ApproverConfiguration: React.FC = () => {

    const toast = useRef<Toast>(null);

    const [state, setState] = useState<IApproverConfigurationState>({

        configurations: [],
        roles: [],
        employeeOptions: [],

        loading: false,
        saving: false,
        error: "",

        searchText: "",

        showDialog: false,
        selectedRoleId: null,
        selectedUsers: [],

        selectedConfigId: null
    });


    // Update state
    const updateState = (
        values: Partial<IApproverConfigurationState>
    ): void => {

        setState(prev => ({
            ...prev,
            ...values
        }));
    };


    // Toast message
    const showToast = (
        severity: "success" | "error" | "warn" | "info",
        summary: string,
        detail: string
    ): void => {

        toast.current?.show({
            severity,
            summary,
            detail,
            life: 3000
        });
    };


    // Fetch all data
    const fetchData = async (): Promise<void> => {

        try {

            updateState({
                loading: true,
                error: ""
            });

            const [
                roleData,
                employeeData,
                configData
            ] = await Promise.all([

                getRoles(),
                getEmployeeMaster(),
                getApproverConfigurations()

            ]);

            updateState({

                roles: roleData,
                employeeOptions: employeeData,
                configurations: configData,
                loading: false

            });

        } catch (error) {

            console.error(
                "Error loading Approver Configuration:",
                error
            );

            updateState({
                loading: false,
                error: "Unable to load Approver Configurations."
            });

            showToast(
                "error",
                "Error",
                "Unable to load Approver Configurations."
            );
        }
    };


    // Initial load
    useEffect(() => {

       void fetchData();

    }, []);


    // Load Poppins font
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


    // Filter configurations
    const filteredConfigurations = state.configurations.filter(
        (item: IApproverConfiguration) => {

            const search = state.searchText.toLowerCase();

            const roleMatch = (item.RoleTitle || "")
                .toLowerCase()
                .includes(search);

            const userMatch = item.Users.some(user =>

                (user.Name || user.Title || "")
                    .toLowerCase()
                    .includes(search)

                ||

                (user.Email || "")
                    .toLowerCase()
                    .includes(search)

            );

            return roleMatch || userMatch;
        }
    );


    // Open Add Dialog
    const openAddDialog = (): void => {

        updateState({

            showDialog: true,
            selectedConfigId: null,
            selectedRoleId: null,
            selectedUsers: []

        });
    };


    // Open Edit Dialog
    const openEditDialog = (
        item: IApproverConfiguration
    ): void => {

        updateState({

            showDialog: true,

            selectedConfigId: item.Id,

            selectedRoleId: item.RoleId,

            selectedUsers: item.Users.map(user => {

                const employee = state.employeeOptions.find(
                    option =>
                        option.Email?.toLowerCase() ===
                        user.Email?.toLowerCase()
                );

                return employee || user;
            })

        });
    };


    // Close Dialog
    const closeDialog = (): void => {

        if (state.saving) {
            return;
        }

        updateState({

            showDialog: false,
            selectedConfigId: null,
            selectedRoleId: null,
            selectedUsers: []

        });
    };


    // People Picker Change
    const handleUsersChange = (
        users: IPickerEmployee[]
    ): void => {

        updateState({
            selectedUsers: users
        });
    };


    // Save Configuration
    const handleSave = async (): Promise<void> => {

        if (!state.selectedRoleId) {

            showToast(
                "warn",
                "Validation",
                "Please select a Role."
            );

            return;
        }

        if (state.selectedUsers.length === 0) {

            showToast(
                "warn",
                "Validation",
                "Please select at least one User."
            );

            return;
        }

        try {

            updateState({
                saving: true
            });

            await saveApproverConfiguration(

                state.selectedRoleId,

                state.selectedUsers,

                state.selectedConfigId || undefined

            );

            showToast(
                "success",
                "Success",
                state.selectedConfigId
                    ? "Approver Configuration updated successfully."
                    : "Approver Configuration added successfully."
            );

            updateState({

                saving: false,
                showDialog: false,
                selectedConfigId: null,
                selectedRoleId: null,
                selectedUsers: []

            });

            await fetchData();

        } catch (error) {

            console.error(
                "Error saving configuration:",
                error
            );

            updateState({
                saving: false
            });

            showToast(
                "error",
                "Error",
                "Unable to save Approver Configuration."
            );
        }
    };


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
                    state.saving
                        ? "Saving..."
                        : state.selectedConfigId
                            ? "Update"
                            : "Add"
                }
                className={styles.addButton}
                onClick={handleSave}
                disabled={state.saving}
            />

        </div>
    );


    return (

        <div className={styles.rolesContainer}>

            <Toast ref={toast} />


            <Loader
    visible={state.loading || state.saving}
    message={
        state.saving
            ? (state.selectedConfigId !== null
                ? "Updating Approver Configuration..."
                : "Adding Approver Configuration...")
            : "Loading Approver Configurations..."
    }
/>

            {/* Header */}
            <div className={styles.header}>

                <div className={styles.titleSection}>
                    <span>Approver Configuration</span>
                </div>

                <div className={styles.headerActions}>

                    {/* Search */}
                    <div className={styles.searchContainer}>

                        <i className={`pi pi-search ${styles.searchIcon}`} />

                        <InputText
                            value={state.searchText}
                            onChange={(e) =>
                                updateState({
                                    searchText: e.target.value
                                })
                            }
                            placeholder="Search..."
                            className={styles.searchInput}
                        />

                    </div>

                    {/* Add New */}
                    <Button
                        label="Add New"
                        icon="pi pi-plus"
                        className={styles.addNewButton}
                        onClick={openAddDialog}
                    />

                </div>

            </div>


            {/* Configuration Table */}
            <div className={styles.tableContainer}>

                {state.loading ? (

                    <div className={styles.emptyMessage}>
                        Loading...
                    </div>

                ) : state.error ? (

                    <div className={styles.emptyMessage}>
                        {state.error}
                    </div>

                ) : (

                    <table className={styles.approverTable}>

                        <thead>
                            <tr>
                                <th>Role</th>
                                <th>Users</th>
                                <th className={styles.actionsHeader}>
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody>

                            {filteredConfigurations.length > 0 ? (

                                filteredConfigurations.map(
                                    (item: IApproverConfiguration) => (

                                        <tr key={item.Id}>

                                            {/* Role */}
                                            <td className={styles.roleCell}>
                                                {item.RoleTitle || "-"}
                                            </td>

                                            {/* Users */}
                                            <td className={styles.usersCell}>
                                                {item.Users.length > 0

                                                    ? item.Users
                                                        .map(user =>
                                                            user.Name || user.Title
                                                        )
                                                        .filter(Boolean)
                                                        .join(", ")

                                                    : "-"
                                                }
                                            </td>

                                            {/* Actions */}
                                            <td className={styles.actionsCell}>

                                                <button
                                                    
                                                    type="button"
                                                    className={styles.editButton}
                                                    onClick={() =>
                                                        openEditDialog(item)
                                                    }
                                                    // title="Edit"
                                                    aria-label="Edit Approver Configuration"
                                                >

                                                    <i className="pi pi-pencil"   />

                                                </button>

                                            </td>

                                        </tr>

                                    )

                                )

                            ) : (

                                <tr>
                                    <td
                                        colSpan={3}
                                        className={styles.noData}
                                    >
                                        No Approver Configurations Found.
                                    </td>
                                </tr>

                            )}

                        </tbody>

                    </table>

                )}

            </div>


            {/* Add / Edit Dialog */}
            <Dialog
                visible={state.showDialog}
                onHide={closeDialog}
                header={
                    state.selectedConfigId
                        ? "Edit Approver Configuration"
                        : "Add Approver Configuration"
                }
                footer={dialogFooter}
                className={styles.roleDialog}
                modal
                draggable={false}
                resizable={false}
                closable={!state.saving}
            >

                <div className={styles.dialogBody}>

                    {/* Role Dropdown */}
                    <div className={styles.formField}>

                        <label>
                            Role <span className={styles.required}>*</span>
                        </label>

                        <Dropdown
                            value={state.selectedRoleId}
                            options={state.roles.map((role: any) => ({
                                label: role.Title,
                                value: role.Id
                            }))}
                            onChange={(e) =>
                                updateState({
                                    selectedRoleId: e.value
                                })
                            }
                            placeholder="Select Role"
                            className={styles.roleDropdown}
                            filter
                            disabled={state.saving}
                        />

                    </div>


                    {/* Users People Picker */}
                    <div className={styles.formField}>

                        <label>
                            Users <span className={styles.required}>*</span>
                        </label>

                        <AppPeoplePicker
                            employees={state.employeeOptions}
                            selectedUsers={state.selectedUsers}
                            onChange={handleUsersChange}
                            personSelectionLimit={100}
                            isRequired={true}
                            disabled={state.saving}
                        />

                    </div>

                </div>

            </Dialog>

        </div>

    );
};

export default ApproverConfiguration;
