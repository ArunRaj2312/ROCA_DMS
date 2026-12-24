import { getCurrentSiteUrl, getMSGraphClient, getSP } from "../Services/initService";

import "@pnp/sp/items";
import "@pnp/sp/lists";
import "@pnp/sp/folders";
import "@pnp/sp/files";
import "@pnp/sp/fields";
import "@pnp/sp/site-users/web";

import { Web } from "@pnp/sp/webs";
import { findEmployeeMasterUrl } from "../../../Shared/constants/Config";


// const remoteSiteUrl =
//     "https://chandrudemo.sharepoint.com/sites/roca";

    



const REQUEST_LIST = "Requests";

// Use the same library for reading, copying and uploading documents.
const DOCUMENT_LIBRARY = "NDMSDocuments";

const EMPLOYEE_LIST = "EmployeeMaster";

const NATURE_OF_SERVICE_LIST = "NatureOfService";


// Remote site connection
// Remote site connection
const getRemoteWeb = () => {

    const remoteSiteUrl = findEmployeeMasterUrl(getCurrentSiteUrl());
    

    console.log("Current Site URL:", getCurrentSiteUrl());
    console.log("Remote Site URL:", remoteSiteUrl);



    if (!remoteSiteUrl) {
        throw new Error(
            "Unable to identify the Employee Master SharePoint site."
        );
    }

    const sp = getSP();

    return Web([sp.web, remoteSiteUrl]);
};

// Get or create the folder for a request item
const getOrCreateRequestFolder = async (itemId: number) => {

    const library = getSP()
        .web.lists.getByTitle(DOCUMENT_LIBRARY);

    const folderName = String(itemId);

    let folder = library.rootFolder
        .folders.getByUrl(folderName);

    try {

        // Check whether the folder already exists
        await folder.select("ServerRelativeUrl")();

    } catch {

        // Create the folder if it does not exist
        await library.rootFolder.folders.addUsingPath(folderName);

        folder = library.rootFolder
            .folders.getByUrl(folderName);
    }

    const folderDetails = await folder
        .select("ServerRelativeUrl")();

    return {
        folder,
        serverRelativeUrl: folderDetails.ServerRelativeUrl
    };
};


// 1. Nature of Service
export const getNatureOfService = async () => {

    const response = await getSP()
        .web.lists.getByTitle(NATURE_OF_SERVICE_LIST)
        .items
        .select("Id", "Title")();

    return response.map((item: any) => ({
        label: item.Title,
        value: item.Id
    }));
};


// 2. Department Master
export const getDepartmentMaster = async () => {

    const response = await getRemoteWeb()
        .lists.getByTitle("DepartmentMaster")
        .items
        .select("Id", "Title")();

    return response.map((item: any) => ({
        label: item.Title,
        value: item.Title
    }));
};


// 3. Brand Master
export const getBrandMaster = async () => {

    const response = await getRemoteWeb()
        .lists.getByTitle("BrandMaster")
        .items
        .select("Id", "Title")();

    return response.map((item: any) => ({
        label: item.Title,
        value: item.Title
    }));
};


// 4. Location Master
export const getLocationMaster = async () => {

    const response = await getRemoteWeb()
        .lists.getByTitle("LocationMaster")
        .items
        .select("Id", "Title")();

    return response.map((item: any) => ({
        label: item.Title,
        value: item.Title
    }));
};


// 5. Employee Master
export const getEmployeeMaster = async () => {

    try {

        const response = await getRemoteWeb()
            .lists.getByTitle(EMPLOYEE_LIST)
            .items
            .select(
                "Id",
                "EmployeeName",
                "EmployeeEmail",
                "IsActive"
            ).filter("IsActive eq 1")();

        console.log("Employee Master:", response);

        return response.map((item: any) => ({
            Id: item.Id,
            Name: item.EmployeeName,
            Title: item.EmployeeName,
            Email: item.EmployeeEmail
        }));

    } catch (error) {

        console.error(
            "Error fetching Employee Master:",
            error
        );

        throw error;
    }
};


// 6. Status Choice Values
export const getRequestStatusChoices = async () => {

    const field: any = await getSP()
        .web.lists.getByTitle(REQUEST_LIST)
        .fields
        .getByInternalNameOrTitle("Status")
        .select("Choices")();

    return (field.Choices || []).map((choice: string) => ({
        label: choice,
        value: choice
    }));
};


// 7. Request List
export const getRequestList = async () => {

    const items = await getSP()
        .web.lists.getByTitle(REQUEST_LIST)
        .items
        .select(
            "Id",
            "ReqID",
            "Month",
            "Year",
            "Status"
        )();

    return items.map((item: any) => ({
        label: item.ReqID,
        value: item.Id,
        month: item.Month,
        year: item.Year,
        status: item.Status
    }));
};


// 8. Request Details
export const getRequestDetails = async (itemId: number) => {

    const item = await getSP()
        .web.lists.getByTitle(REQUEST_LIST)
        .items.getById(itemId)
        .select(
            "Id",
            "Title",
            "ReqID",
            "VendorCode",
            "VendorFirmName",
            "VendorContactName",
            "VendorContactNumber",
            "VendorEmailID",
            "ContractPeriodStart",
            "ContractPeriodEnd",
            "Commercial",
            "Location",
            "Vertical",
            "Department",
            "Month",
            "Year",
            "Status",
            "NatureOfService/Id",
            "ProcessOwner/Id",
            "ProcessOwner/Title",
            "ProcessOwner/EMail",
            "RefID/Id",
            "Requestor/Title",
            "Requestor/EMail"
        )
        .expand(
            "NatureOfService",
            "ProcessOwner",
            "RefID",
            "Requestor"
        )();

    return item;
};


// 9. Get Documents from a Request Folder
export const getRequestDocuments = async (itemId: number) => {

    try {

        const library = getSP()
            .web.lists.getByTitle(DOCUMENT_LIBRARY);

        // Folder name is the SharePoint Request Item ID
        const folder = library.rootFolder
            .folders.getByUrl(String(itemId));

        const files = await folder.files
            .select(
                "Name",
                "ServerRelativeUrl",
                "Length"
            )();

        return files.map((file: any) => ({
            name: file.Name,
            url: file.ServerRelativeUrl,
            size: file.Length
        }));

    } catch (error) {

        console.error(
            "Error fetching request documents:",
            error
        );

        return [];
    }
};


// 10. Get All Requests
export const getAllRequests = async () => {

    return await getSP()
        .web.lists
        .getByTitle(REQUEST_LIST)
        .items
        .select(
            "Id",
            "Title",
            "ReqID",
            "VendorCode",
            "VendorFirmName",
            "VendorContactName",
            "VendorContactNumber",
            "VendorEmailID",
            "ContractPeriodStart",
            "ContractPeriodEnd",
            "Commercial",
            "Location",
            "Vertical",
            "Department",
            "Month",
            "Year",
            "Status",
            "NatureOfService/Id",
            "NatureOfService/Title",
            "RefID/Id",
            "RefID/ReqID",
            "ProcessOwner/Id",
            "ProcessOwner/Title",
            "ProcessOwner/EMail"
        )
        .expand(
            "NatureOfService",
            "RefID",
            "ProcessOwner"
        )();
};


// 11. Add Request


export const addRequest = async (
    formData: any
): Promise<number> => {

    try {

        // Resolve selected Process Owner into SharePoint user
        const employee = await getSP()
            .web.ensureUser(formData.ProcessOwnerEmail);

        if (!employee?.Id) {
            throw new Error(
                "Unable to resolve the selected Process Owner."
            );
        }

        // Get logged-in user using Microsoft Graph Client Factory
        const graphClient = await getMSGraphClient();

        const currentUser = await graphClient
            .api("/me")
            .select("id,displayName,mail,userPrincipalName")
            .get();

        const requestorEmail =
            currentUser.mail || currentUser.userPrincipalName;

        if (!requestorEmail) {
            throw new Error(
                "Unable to retrieve the current user's email."
            );
        }

        // Resolve Graph user's email into SharePoint user
        const requestor = await getSP()
            .web.ensureUser(requestorEmail);

        if (!requestor?.Id) {
            throw new Error(
                "Unable to resolve the Requestor in SharePoint."
            );
        }

        const currentDate = new Date();

        console.log(
            "Status sent to SharePoint:",
            formData.Status
        );

        const result: any = await getSP()
            .web.lists.getByTitle(REQUEST_LIST)
            .items.add({

                Title: formData.Title || "",

                NatureOfServiceId:
                    formData.NatureOfService,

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
                    formData.Location.join(", "),

                Vertical:
                    formData.Vertical,

                Department:
                    formData.Department,

                Month:
                    formData.Month ??
                    currentDate.getMonth() + 1,

                Year:
                    formData.Year ??
                    currentDate.getFullYear(),

                Status:
                    formData.Status,

                // SharePoint Person columns
                ProcessOwnerId:
                    employee.Id,

                RequestorId:
                    requestor.Id
            });

        console.log(
            "Add Request Result:",
            result
        );

        // PnPjs v4 result handling
        let itemId =
            result?.data?.Id ??
            result?.Id;

        if (!itemId && result?.item) {

            const createdItem = await result.item
                .select("Id")();

            itemId = createdItem.Id;
        }

        if (!itemId) {
            throw new Error(
                "Unable to retrieve the created request item ID."
            );
        }

        console.log(
            "Created Request Item ID:",
            itemId
        );

        return itemId;

    } catch (error) {

        console.error(
            "Error adding request:",
            error
        );

        throw error;
    }
};


// 12. Update Request ID
export const updateRequestID = async (
    itemId: number,
    reqID: string
): Promise<void> => {

    await getSP()
        .web.lists.getByTitle(REQUEST_LIST)
        .items.getById(itemId)
        .update({
            ReqID: reqID
        });
};


// 13. Copy Reference Documents to the New Request Folder
export const copyRequestDocuments = async (
    selectedDocuments: {
        name: string;
        url: string;
        size: number;
    }[],
    targetItemId: number
): Promise<void> => {

    try {

        if (!selectedDocuments || selectedDocuments.length === 0) {
            return;
        }


        const sp = getSP();


        // Create or get the destination folder.
        // The folder name is the new SharePoint item ID.
        const destinationFolder =
            await getOrCreateRequestFolder(targetItemId);


        // Copy each selected reference document.
        for (const document of selectedDocuments) {

            const destinationUrl =
                `${destinationFolder.serverRelativeUrl}/${document.name}`;


            console.log(
                "Copying document:",
                document.name
            );


            // Copy the file.
            // true means overwrite if the same filename exists.
            // The source file is NOT deleted or moved.
            await sp.web
                .getFileByServerRelativePath(document.url)
                .copyTo(destinationUrl, true);

        }


        console.log(
            "Reference documents copied successfully."
        );

    } catch (error) {

        console.error(
            "Error copying reference documents:",
            error
        );

        throw error;
    }
};


// 14. Upload Newly Selected Documents
export const uploadRequestFiles = async (
    itemId: number,
    selectedFiles: File[]
): Promise<void> => {

    try {

        if (!selectedFiles || selectedFiles.length === 0) {
            return;
        }


        // Get or create the same request folder
        const destinationFolder =
            await getOrCreateRequestFolder(itemId);


        // Upload newly selected files into that folder
        for (const file of selectedFiles) {

            await destinationFolder.folder.files.addUsingPath(
                file.name,
                file,
                {
                    Overwrite: true
                }
            );

        }


        console.log(
            "New documents uploaded successfully."
        );

    } catch (error) {

        console.error(
            "File upload error:",
            error
        );

        throw error;
    }
};


// 15. Generate Next Request ID
export const generateNextRequestID = async (): Promise<string> => {

    const year = new Date().getFullYear();

    const prefix = `NDMS-${year}-`;


    const items = await getSP()
        .web.lists.getByTitle(REQUEST_LIST)
        .items
        .select("ReqID")
        .filter(`startswith(ReqID,'${prefix}')`)();


    let maxNumber = 0;


    items.forEach((item: any) => {

        if (item.ReqID) {

            const number = Number(
                item.ReqID.replace(prefix, "")
            );

            if (!isNaN(number) && number > maxNumber) {
                maxNumber = number;
            }
        }
    });


    const nextNumber = maxNumber + 1;

     // Always generate at least 5 digits.
    const formattedNumber = String(nextNumber).padStart(5, "0");


    return `${prefix}${formattedNumber}`;
};



// Calculate and save Active/Inactive status using saved SharePoint dates
export const updateRequestActiveOrInactive = async (
    itemId: number
): Promise<void> => {

    try {

        const sp = getSP();

        // Read the dates saved in SharePoint
        const item: any = await sp.web
            .lists.getByTitle(REQUEST_LIST)
            .items.getById(itemId)
            .select(
                "Id",
                "ContractPeriodStart",
                "ContractPeriodEnd"
            )();

        let activeOrInactive = "Inactive";

        if (item.ContractPeriodStart && item.ContractPeriodEnd) {

            const startDate = new Date(item.ContractPeriodStart);
            const endDate = new Date(item.ContractPeriodEnd);

            if (
                !isNaN(startDate.getTime()) &&
                !isNaN(endDate.getTime())
            ) {

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                startDate.setHours(0, 0, 0, 0);
                endDate.setHours(0, 0, 0, 0);

                if (startDate <= endDate && today <= endDate) {
                    activeOrInactive = "Active";
                }
            }
        }

        // Save the calculated value in the same Requests item
        await sp.web
            .lists.getByTitle(REQUEST_LIST)
            .items.getById(itemId)
            .update({
                ActiveOrInactive: activeOrInactive
            });

        console.log(
            "Request Active/Inactive status saved:",
            activeOrInactive
        );

    } catch (error) {

        console.error(
            "Error updating Active/Inactive status:",
            error
        );

        throw error;
    }
};