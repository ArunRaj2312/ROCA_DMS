
import { getSP, getMSGraphClient,getCurrentSiteUrl } from "./initService";

import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";

import "@pnp/graph/users";
import "@pnp/graph/mail/messages";

const REQUEST_LIST = "Requests";
const APPROVER_CONFIG_LIST = "ApproverConfig";
// const APPLICATION_BASE_URL =
//     "https://chandrudemo.sharepoint.com/sites/ROCADMS";



export type WorkflowEmailAction = "Reopened" | "Resubmitted";

interface IRequestEmailDetails {
    Id: number;
    ReqID: string;
    VendorCode: string;
    VendorFirmName: string;
    ContractPeriodStart: string;
    ContractPeriodEnd: string;
    Commercial: string;
    NatureOfService?: {
        Title?: string;
    };
    ProcessOwner?: {
        Title?: string;
    };
    Requestor?: {
        Title?: string;
        EMail?: string;
    };
}

/* -----------------------------------------
   HTML HELPERS
----------------------------------------- */

const escapeHtml = (value: any): string => {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

const formatDate = (dateValue?: string): string => {
    if (!dateValue) {
        return "-";
    }

    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
};

/* -----------------------------------------
   GET REQUEST DETAILS
----------------------------------------- */

export const getRequestEmailDetails = async (
    requestItemId: number
): Promise<IRequestEmailDetails> => {

    const item: any = await getSP()
        .web.lists
        .getByTitle(REQUEST_LIST)
        .items
        .getById(requestItemId)
        .select(
            "Id",
            "ReqID",
            "VendorCode",
            "VendorFirmName",
            "ContractPeriodStart",
            "ContractPeriodEnd",
            "Commercial",
            "NatureOfService/Title",
            "ProcessOwner/Title",
            "Requestor/Id",
            "Requestor/Title",
            "Requestor/EMail"
        )
        .expand(
            "NatureOfService",
            "ProcessOwner",
            "Requestor"
        )();

    console.log("Request email details:", item);
    console.log("Original Requestor:", item.Requestor);
    console.log("Requestor email:", item.Requestor?.EMail);

    console.log("current site url:", getCurrentSiteUrl());

    return item as IRequestEmailDetails;


};
/* -----------------------------------------
   GET ALL MANAGEMENT EMAIL ADDRESSES
----------------------------------------- */

export const getManagementEmails = async (): Promise<string[]> => {

    const configurations: any[] = await getSP()
        .web.lists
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

    const managementConfiguration = configurations.filter(
        (configuration: any) =>
            (configuration.Role?.Title || "")
                .trim()
                .toLowerCase() === "management"
    );

    const emails: string[] = [];

    managementConfiguration.forEach((configuration: any) => {

        const users = Array.isArray(configuration.Users)
            ? configuration.Users
            : [];

        users.forEach((user: any) => {

            const email = (
                user.EMail ||
                user.Email ||
                ""
            ).trim().toLowerCase();

            if (email && !emails.includes(email)) {
                emails.push(email);
            }
        });
    });

    if (emails.length === 0) {
        throw new Error(
            "No Management email addresses found in ApproverConfig."
        );
    }

    return emails;
};

/* -----------------------------------------
   COMMON REQUEST DETAILS HTML
----------------------------------------- */

const getRequestDetailsTable = (
    request: IRequestEmailDetails
): string => {

    return `
        <table
            cellpadding="8"
            cellspacing="0"
            border="1"
            style="
                border-collapse: collapse;
                width: 100%;
                max-width: 650px;
                font-family: Arial, sans-serif;
                font-size: 13px;
                border-color: #dddddd;
            "
        >
            <tr>
                <td style="background-color:#f2f6f7;"><b>Reference ID</b></td>
                <td>${escapeHtml(request.ReqID || "-")}</td>
                <td style="background-color:#f2f6f7;"><b>Process Owner</b></td>
                <td>${escapeHtml(request.ProcessOwner?.Title || "-")}</td>
            </tr>

            <tr>
                <td style="background-color:#f2f6f7;"><b>Vendor Code</b></td>
                <td>${escapeHtml(request.VendorCode || "-")}</td>
                <td style="background-color:#f2f6f7;"><b>Vendor Firm Name</b></td>
                <td>${escapeHtml(request.VendorFirmName || "-")}</td>
            </tr>

            <tr>
                <td style="background-color:#f2f6f7;"><b>Nature of Service</b></td>
                <td>${escapeHtml(request.NatureOfService?.Title || "-")}</td>
                <td style="background-color:#f2f6f7;"><b>Contract Period</b></td>
                <td>
                    ${escapeHtml(formatDate(request.ContractPeriodStart))}
                    to
                    ${escapeHtml(formatDate(request.ContractPeriodEnd))}
                </td>
            </tr>

            <tr>
                <td style="background-color:#f2f6f7;"><b>Commercial Value</b></td>
                <td colspan="3">${escapeHtml(request.Commercial || "-")}</td>
            </tr>
        </table>
    `;
};

/* -----------------------------------------
   COMMON EMAIL SENDER
----------------------------------------- */

const sendGraphEmail = async (
    subject: string,
    content: string,
    recipientEmails: string[]
): Promise<void> => {

    const uniqueEmails = Array.from(
        new Set(
            recipientEmails
                .filter(email => !!email)
                .map(email => email.trim())
        )
    );

    if (uniqueEmails.length === 0) {
        throw new Error("No valid recipient email addresses found.");
    }

    const graphClient = await getMSGraphClient();

    const emailMessage = {
        message: {
            subject: subject,

            body: {
                contentType: "HTML",
                content: content
            },

            toRecipients: uniqueEmails.map(email => ({
                emailAddress: {
                    address: email
                }
            }))
        },

        saveToSentItems: true
    };

    await graphClient
        .api("/me/sendMail")
        .post(emailMessage);
};

/* -----------------------------------------
   EMAIL TEMPLATE 1
   NEW REQUEST SUBMITTED
----------------------------------------- */

export const sendNewRequestEmail = async (
    requestItemId: number
): Promise<void> => {

    try {

        const [request, managementEmails] = await Promise.all([
            getRequestEmailDetails(requestItemId),
            getManagementEmails()
        ]);

        const requestTable = getRequestDetailsTable(request);

        // const applicationLink = window.location.href;

        

        

        const subject =
            `New Agreement Request Submitted – ${request.ReqID || ""}`;

        const content = `
            <div style="
                font-family: Arial, sans-serif;
                font-size: 14px;
                color: #333333;
                line-height: 1.6;
            ">

                <p>Dear Management User,</p>

                <p>
                    A new Agreement Request has been submitted by the Initiator.
                </p>

                <p><b>Request Details:</b></p>

                ${requestTable}

                <p>
                    Please log in to the DMS – Agreement Workflow application
                    to review the request details.
                </p>

               <p>
    <a
        href="${getCurrentSiteUrl()}"
        target="_blank"
    >
        Login to the Application
    </a>
</p>

                <p>
                    Regards,<br/>
                    DMS – Agreement Workflow System
                </p>

            </div>
        `;

        await sendGraphEmail(
            subject,
            content,
            managementEmails
        );

    } catch (error) {

        console.error(
            "New request email notification failed:",
            error
        );

        throw error;
    }
};

/* -----------------------------------------
   EMAIL TEMPLATE 2
   REOPEN / RESUBMISSION
----------------------------------------- */

export const sendWorkflowNotificationEmail = async (
    requestItemId: number,
    action: WorkflowEmailAction,
    comments: string = ""
): Promise<void> => {

    try {

        const request = await getRequestEmailDetails(requestItemId);

        const requestTable = getRequestDetailsTable(request);

        // const applicationLink = window.location.href;

        const applicationLink =
    action === "Reopened"
        ? `${getCurrentSiteUrl()
        }#/initiator/reopened-requests?requestId=${requestItemId}`
        : getCurrentSiteUrl();


        let subject = "";
        let recipientEmails: string[] = [];
        let emailContent = "";


        if (action === "Reopened") {

            

    console.log("Preparing Reopened email...");

    const initiatorEmail =
        (request.Requestor?.EMail || "").trim();

    const initiatorName =
        request.Requestor?.Title || "Initiator";

    console.log("Initiator Name:", initiatorName);
    console.log("Initiator Email:", initiatorEmail);

    if (!initiatorEmail) {
        throw new Error(
            "Original Initiator email is missing. Please check the Requestor Person column in the Requests list."
        );
    }

    if (!comments.trim()) {
        throw new Error(
            "Reopening comments are required for the email."
        );
    }

    recipientEmails = [initiatorEmail];

    subject =
        `Agreement Request Reopened – ${request.ReqID || ""}`;

    emailContent = `
        <p>Dear ${escapeHtml(initiatorName)},</p>

        <p>
            Your Agreement Request has been reopened by Management,
            as certain modifications or additional information are required.
        </p>

        <p><b>Request Details:</b></p>

        ${requestTable}

        <p><b>Reason for Reopening:</b></p>

        <div style="
           
            padding: 12px;
            margin: 12px 0;
        ">
            ${escapeHtml(comments).replace(/\n/g, "<br/>")}
        </div>

        <p>
            Kindly log in to the DMS – Agreement Workflow application,
            review the comments, make the necessary modifications,
            and resubmit the request.
        </p>
    `;
}
        
        
        else {

            recipientEmails = await getManagementEmails();

            subject =
                `Agreement Request Resubmitted – ${request.ReqID || ""}`;

            emailContent = `
                <p>Dear Management User,</p>

                <p>
                    An Agreement Request that was previously reopened by the
                    Management has been successfully resubmitted by the Initiator.
                </p>

                <p>
                    The Initiator has addressed the requested modifications
                    and resubmitted the Agreement Request.
                </p>

                <p><b>Updated Request Details:</b></p>

                ${requestTable}

                <p>
                    Please log in to the DMS – Agreement Workflow application
                    to review the updated request.
                </p>
            `;
        }

        const content = `
            <div style="
                font-family: Arial, sans-serif;
                font-size: 14px;
                color: #333333;
                line-height: 1.6;
            ">

                ${emailContent}

                <p>
                    <a
                        href="${applicationLink}"
                         target="_blank"
                    >
                        Login to Application
                    </a>
                </p>

                <p>
                    Regards,<br/>
                    DMS – Agreement Workflow System
                </p>

            </div>
        `;

        await sendGraphEmail(
            subject,
            content,
            recipientEmails
        );

    } catch (error) {

        console.error(
            `${action} email notification failed:`,
            error
        );

        throw error;
    }
};
