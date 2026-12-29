
import { getSP } from "./initService";
import { IRequest } from "../components/Dashboard/IDashboard";

import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";

const REQUEST_LIST = "Requests";

export const getDashboardRequests = async (): Promise<IRequest[]> => {
  try {
    const sp = getSP();

    const items = await sp.web.lists
      .getByTitle(REQUEST_LIST)
      .items.select(
        "Id",
        "Title",
        "ReqID",
        "VendorCode",
        "VendorFirmName",
        "VendorContactNumber",
        "VendorContactName",
        "VendorEmailID",
        "ContractPeriodStart",
        "ContractPeriodEnd",
        "NatureOfService/Id",
        "NatureOfService/Title",
        "Commercial",
        "Location",
        "Vertical",
        "Department",
        "RefID/Id",
        "RefID/Title",
        "ProcessOwner/Title",
        "ProcessOwner/EMail",
        "Requestor/Title",
        "Created",
        "Author/Title",
        "Author/EMail",
        "Status",
        "ActiveOrInactive"
      )
      .expand(
        "NatureOfService",
        "RefID",
        "ProcessOwner",
        "Requestor",
        "Author"
      )
      .orderBy("Modified", false)();

    return items as IRequest[];
  } catch (error) {
    console.error("Error fetching Requests list:", error);
    throw error;
  }
};

export const getCurrentUserEmail = async (): Promise<string> => {
  try {
    const sp = getSP();
    const currentUser = await sp.web.currentUser.select("Email")();

    return currentUser.Email || "";
  } catch (error) {
    console.error("Error fetching current user:", error);
    throw error;
  }
};
