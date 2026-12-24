
import React, { useEffect, useState, useRef } from "react";

import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";

import styles from "./Roles.module.scss";

import { getSP } from "../../../Services/initService";

import { IRole, IRolesState } from "./IRoles";

import { getRoles } from "../../../Services/RoleService";

import "@pnp/sp/webs";
import "@pnp/sp/items";
import "@pnp/sp/lists";
import "@pnp/sp/folders";
import "@pnp/sp/files";
import Loader from "../../Loader/Loader";

const Roles: React.FC = () => {

    // Toast Reference
    const toast = useRef<Toast>(null);
    const [isChanged, setIsChanged] = useState(false);

    // Initial State
    const [state, setState] = useState<IRolesState>({
        roles: [],
        loading: false,
        saving: false,
        error: "",
        searchText: "",
        showDialog: false,
        roleName: "",
        selectedRoleId: null
    });

    // Update State
    const updateState = (updatedValues: Partial<IRolesState>) => {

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

    // Fetch Roles
    const fetchRoles = async () => {

        try {

            updateState({
                loading: true
            });

            const response = await getRoles();

            updateState({
                roles: response,
                loading: false
            });

        }
        catch (error) {

            console.error("Error fetching roles:", error);

            updateState({
                loading: false
            });

            showToast(
                "error",
                "Error",
                "Unable to fetch roles."
            );

        }

    };

    // Search Roles
    const filteredRoles = state.roles.filter((role: IRole) => {

        return (role.Title || "")
            .toLowerCase()
            .includes(state.searchText.toLowerCase());

    });

    // Open Dialog for Adding New Role
    const openDialog = () => {

        setIsChanged(false);

        updateState({
            showDialog: true,
            roleName: "",
            selectedRoleId: null,
            error: ""
        });

    };

    // Open Dialog for Editing Role
    const editRole = (role: IRole) => {

        setIsChanged(false);

        updateState({
            showDialog: true,
            roleName: role.Title,
            selectedRoleId: role.Id,
            error: ""
        });

    };

    // Close Dialog
    const closeDialog = () => {

        setIsChanged(false);

        updateState({
            showDialog: false,
            roleName: "",
            selectedRoleId: null,
            error: ""
        });

    };

    // Add or Update Role
    const saveRole = async () => {

        if (state.selectedRoleId !== null && !isChanged) {
            return;
        }

        const roleName = state.roleName.trim();

        // Validation
        if (!roleName) {

            showToast(
                "warn",
                "Validation",
                "Please enter role name."
            );

            return;

        }

         const roleNameRegex = /^[A-Za-z\s]+$/;

    if (!roleNameRegex.test(roleName)) {
        showToast(
            "warn",
            "Invalid Role Name",
            "Only letters and spaces are allowed."
        );
        return;
    }


        // Check Duplicate Role
        const isDuplicate = state.roles.some(
            role =>
                role.Title.toLowerCase() === roleName.toLowerCase() &&
                role.Id !== state.selectedRoleId
        );

        if (isDuplicate) {

            showToast(
                "warn",
                "Duplicate Role",
                "This role already exists."
            );

            return;

        }

        try {

            updateState({
                saving: true
            });

            const sp = getSP();

            const isEditing = state.selectedRoleId !== null;

            if (isEditing) {

                // Update Existing Role
                await sp.web.lists
                    .getByTitle("Roles")
                    .items
                    .getById(state.selectedRoleId!)
                    .update({
                        Title: roleName
                    });

            }
            else {

                // Add New Role
                await sp.web.lists
                    .getByTitle("Roles")
                    .items
                    .add({
                        Title: roleName
                    });

            }

            // Close Dialog after Save
            updateState({
                showDialog: false,
                roleName: "",
                selectedRoleId: null,
                saving: false,
                error: ""
            });

            // Success Toast
            showToast(
                "success",
                "Success",
                isEditing
                    ? "Role updated successfully."
                    : "Role added successfully."
            );

            // Refresh Roles List
            await fetchRoles();

        }
        catch (error) {

            console.error("Error saving role:", error);

            updateState({
                saving: false
            });

            showToast(
                "error",
                "Error",
                "Unable to save role. Please try again."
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

    // Fetch Roles on Component Load
    useEffect(() => {

     void   fetchRoles();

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
                    state.selectedRoleId !== null
                        ? "Update"
                        : "Add"
                }
                className={styles.addButton}
                onClick={saveRole}
                loading={state.saving}
                disabled={state.saving || (state.selectedRoleId !== null && !isChanged)}
                style={
                    state.selectedRoleId !== null && !isChanged
                        ? { cursor: "not-allowed", pointerEvents: "auto" }
                        : undefined
                }
            />

        </div>

    );

    return (

        <div className={styles.rolesContainer}>

             

            {/* Toast Notification */}
            <Toast
                ref={toast}
                position="top-right"
            />


            <Loader
        visible={state.loading || state.saving}
        message={
            state.saving
                ? (state.selectedRoleId !== null
                    ? "Updating role..."
                    : "Adding role...")
                : "Loading roles..."
        }
    />

            {/* Header */}
            <div className={styles.header}>

                <div className={styles.titleSection}>

                    <h3>Roles</h3>

                </div>

                <div className={styles.headerActions}>

                    {/* Search */}
                    <span className={`p-input-icon-left ${styles.searchContainer}`}>

                        <i className={`pi pi-search ${styles.searchIcon}`}></i>

                        <InputText
                            placeholder="Search roles..."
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

            {/* Roles List */}
            
            {/* Roles Table */}
<div className={styles.tableContainer}>

    {state.loading ? (

        <div className={styles.emptyMessage}>
            Loading roles...
        </div>

    ) : (

        <table className={styles.rolesTable}>

            <thead>
                <tr>
                    <th>Role</th>
                    <th className={styles.actionsHeader}>
                        Actions
                    </th>
                </tr>
            </thead>

            <tbody>

                {filteredRoles.length > 0 ? (

                    filteredRoles.map((role: IRole) => (

                        <tr key={role.Id}>

                            {/* Role Name */}
                            <td className={styles.roleName}>
                                {role.Title || "-"}
                            </td>

                            {/* Actions */}
                            <td className={styles.actionsCell}>

                                <button
                                    type="button"
                                    className={styles.editButton}
                                    onClick={() => editRole(role)}
                                    // aria-label="Edit Role"
                                >
                                    <i className="pi pi-pencil" />
                                </button>

                            </td>

                        </tr>

                    ))

                ) : (

                    <tr>
                        <td
                            colSpan={2}
                            className={styles.noData}
                        >
                            {state.searchText
                                ? "No matching roles found."
                                : "No roles available. Add a new role."}
                        </td>
                    </tr>

                )}

            </tbody>

        </table>

    )}

</div>

            {/* Add / Edit Role Dialog */}
            <Dialog
                header={
                    state.selectedRoleId !== null
                        ? "Edit Role"
                        : "Add New Role"
                }
                visible={state.showDialog}
                onHide={closeDialog}
                footer={dialogFooter}
                modal
                draggable={false}
                resizable={false}
                className={styles.roleDialog}
                style={{
                    width: "400px"
                }}
            >

                <div className={styles.dialogBody}>

                    {/* Role Name Label */}
                    <label htmlFor="roleName">

                        Role Name

                        <span className={styles.required}>
                            {" "}*
                        </span>

                    </label>

                    {/* Role Name Input */}
                   


                    <InputText
    value={state.roleName}
    onChange={(e) => {
        const value = e.target.value;

        if (/^[A-Za-z\s]*$/.test(value)) {
            updateState({ roleName: value });
            setIsChanged(true);
        }
    }}
    placeholder="Enter Role Name"
    className={styles.roleInput}
     disabled={state.saving}
    onKeyDown={(e) => {

                            if (
                                e.key === "Enter" &&
                                !state.saving &&
                                (state.selectedRoleId === null || isChanged)
                            ) {
                               void saveRole();
                            }

                        }}
/>

                </div>

            </Dialog>

        </div>

    );

};

export default Roles;
