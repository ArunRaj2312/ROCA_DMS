import {
    updateRequestActiveOrInactive
} from "./RequestService";
import { getSP } from "./initService";

import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";
import "@pnp/sp/site-users/web";
import { sendWorkflowNotificationEmail } from "./EmailService";

const REQUEST_LIST = "Requests";
const AUDIT_LOG_LIST = "AuditLog";
const APPROVER_CONFIG_LIST = "ApproverConfig";

export type AuditAction = "Submitted" | "Reopened";

export interface IAuditLog {
    Id: number;
    Action: string;
    Comments: string;
    Created: string;
    UserName: string;
    UserEmail: string;
}

/* -----------------------------------------
   GET CURRENT USER ROLES
----------------------------------------- */

export const getCurrentUserRoles = async (): Promise<string[]> => {

    const sp = getSP();

    const currentUser = await sp.web.currentUser();

    const currentEmail =
        (currentUser.Email || "").toLowerCase();

    const configurations: any[] = await sp.web.lists
        .getByTitle(APPROVER_CONFIG_LIST)
        .items
        .select(
            "Id",
            "Role/Title",
            "Users/Id",
            "Users/Title",
            "Users/EMail"
        )
        .expand("Role", "Users")();

    const roles = configurations
        .filter((config: any) =>
            (config.Users || []).some((user: any) =>
                (user.EMail || user.Email || "")
                    .toLowerCase() === currentEmail
            )
        )
        .map((config: any) =>
            (config.Role?.Title || "").trim()
        )
        .filter((role: string) => role !== "");

    return Array.from(new Set(roles));
};


/* -----------------------------------------
   DASHBOARD PERMISSIONS
----------------------------------------- */

export const getDashboardPermissions = async () => {

    const roles = await getCurrentUserRoles();

    const normalizedRoles = roles.map(role =>
        role.toLowerCase()
    );
console.log("normalizedRoles",normalizedRoles);

    const isManagement =
        normalizedRoles.includes("management");

    const isInitiator =
        normalizedRoles.includes("initiator");

    const isAdmin =
        normalizedRoles.includes("admin");

    return {
        roles,
        isManagement,
        isInitiator,
        isAdmin,

        canView:
            isManagement || isInitiator || isAdmin,

        canEdit:
            isInitiator,

        canReopen:
            isManagement
    };
};


/* -----------------------------------------
   ADD AUDIT LOG
----------------------------------------- */

export const addAuditLog = async (
    requestItemId: number,
    action: AuditAction,
    comments: string
): Promise<void> => {

    const sp = getSP();

    const currentUser = await sp.web.currentUser();

    await sp.web.lists
        .getByTitle(AUDIT_LOG_LIST)
        .items.add({

            Action: action,

            UserId: currentUser.Id,

            Comments: comments || "",

            RequestIDId: requestItemId

        });
};


/* -----------------------------------------
   GET REQUEST AUDIT HISTORY
----------------------------------------- */

export const getRequestAuditHistory = async (
    requestItemId: number
): Promise<IAuditLog[]> => {

    const sp = getSP();

    const items: any[] = await sp.web.lists
        .getByTitle(AUDIT_LOG_LIST)
        .items
        .select(
            "Id",
            "Action",
            "Comments",
            "Created",
            "User/Title",
            "User/EMail",
            "RequestID/Id"
        )
        .expand("User", "RequestID")
        .filter(`RequestIDId eq ${requestItemId}`)
        .orderBy("Created", false)();

    return items.map((item: any) => ({

        Id: item.Id,

        Action: item.Action || "",

        Comments: item.Comments || "",

        Created: item.Created || "",

        UserName: item.User?.Title || "Unknown user",

        UserEmail: item.User?.EMail || ""

    }));
};


/* -----------------------------------------
   UPDATE EXISTING REQUEST
----------------------------------------- */

export const updateExistingRequest = async (
    itemId: number,
    formData: any
): Promise<void> => {

    const sp = getSP();

    if (!formData.ProcessOwnerEmail) {
        throw new Error("Please select a Process Owner.");
    }

    const employee = await sp.web.ensureUser(
        formData.ProcessOwnerEmail
    );

    if (!employee?.Id) {
        throw new Error(
            "Unable to resolve the selected Process Owner."
        );
    }

    await sp.web.lists
        .getByTitle(REQUEST_LIST)
        .items
        .getById(itemId)
        .update({

            Title: formData.Title || "",

            NatureOfServiceId:
                formData.NatureOfService || null,

            RefIDId:
                formData.RefID || null,

            VendorCode:
                formData.VendorCode,

            VendorFirmName:
                formData.VendorFirmName,

            VendorContactName:
                formData.VendorContactName,

            VendorContactNumber:
                formData.VendorContactNumber,

            VendorEmailID:
                formData.VendorEmailID,

            ContractPeriodStart:
                formData.ContractPeriodStart
                    ? formData.ContractPeriodStart.toISOString()
                    : null,

            ContractPeriodEnd:
                formData.ContractPeriodEnd
                    ? formData.ContractPeriodEnd.toISOString()
                    : null,

            Commercial:
                formData.Commercial,

            Location:
                Array.isArray(formData.Location)
                    ? formData.Location.join(", ")
                    : formData.Location || "",

            Vertical:
                formData.Vertical,

            Department:
                formData.Department,

            Month:
                formData.Month,

            Year:
                formData.Year,

            // Keep the existing ReqID unchanged.
            // Initiator submission always sets Submitted.
            Status: "Submitted",

            ProcessOwnerId:
                employee.Id


                 // Recalculate Active/Inactive using the updated SharePoint dates
          

        });

            await    updateRequestActiveOrInactive(itemId);
};


/* -----------------------------------------
   INITIATOR SUBMIT / RESUBMIT
----------------------------------------- */

// export const resubmitRequest = async (
//     itemId: number,
//     formData: any,
//     comments: string = ""
// ): Promise<void> => {

//     // Update the existing SharePoint request.
//     await updateExistingRequest(
//         itemId,
//         formData
//     );

//     // Record submission in AuditLog.
//     await addAuditLog(
//         itemId,
//         "Submitted",
//         comments.trim()
//     );
// };



export const resubmitRequest = async (
    itemId: number,
    formData: any,
    comments: string = ""
): Promise<void> => {

    // Update the existing SharePoint request.
    await updateExistingRequest(
        itemId,
        formData
    );

    // Record resubmission in AuditLog.
    await addAuditLog(
        itemId,
        "Submitted",
        comments.trim() || "-"
    );

    // Send notification to Management.
    try {
        await sendWorkflowNotificationEmail(
            itemId,
            "Resubmitted",
            comments.trim()
        );
    } catch (emailError) {
        console.error(
            "Request resubmitted, but Management email failed:",
            emailError
        );
    }
};


/* -----------------------------------------
   MANAGEMENT REOPEN
----------------------------------------- */

// export const reopenRequest = async (
//     requestItemId: number,
//     comments: string
// ): Promise<void> => {

//     const sp = getSP();

//     if (!comments || !comments.trim()) {
//         throw new Error(
//             "Please enter a reason for reopening this request."
//         );
//     }

//     // Update existing request status.
//     await sp.web.lists
//         .getByTitle(REQUEST_LIST)
//         .items
//         .getById(requestItemId)
//         .update({

//             Status: "Reopened"

//         });

//     // Record reopening in AuditLog.
//     await addAuditLog(
//         requestItemId,
//         "Reopened",
//         comments.trim()
//     );
// };


export const reopenRequest = async (
    requestItemId: number,
    comments: string
): Promise<void> => {

    const sp = getSP();

    if (!comments || !comments.trim()) {
        throw new Error(
            "Please enter a reason for reopening this request."
        );
    }

    // Update existing request status.
    await sp.web.lists
        .getByTitle(REQUEST_LIST)
        .items
        .getById(requestItemId)
        .update({
            Status: "Reopened"
        });

    // Record reopening in AuditLog.
    await addAuditLog(
        requestItemId,
        "Reopened",
        comments.trim()
    );

    // Send notification to original Initiator.
    try {

         console.log("Sending Reopened email for Request ID:", requestItemId);
        await sendWorkflowNotificationEmail(
            requestItemId,
            "Reopened",
            comments.trim()
        );

             console.log("Sending Reopened email for Request ID:", requestItemId);
        
    } catch (emailError) {
        console.error(
            "Request reopened, but Initiator email failed:",
            emailError
        );
    }
};