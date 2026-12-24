
import { getSP } from "./initService";

import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";
import "@pnp/sp/site-users/web";

const AUDIT_LOG_LIST = "AuditLog";

export type AuditAction = "Submitted" | "Reopened";

export interface IAuditLog {
    Id: number;
    Action: string;
    Comments: string;
    Created: string;
    UserName: string;
    UserEmail: string;
}

/**
 * Add an audit log entry for a request.
 */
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

/**
 * Get audit history for a particular request.
 * Latest audit entry appears first.
 */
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
