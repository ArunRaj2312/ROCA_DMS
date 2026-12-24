
import { getSP } from "./initService";

export interface IUserNavigationAccess {
  isAdmin: boolean;
  isInitiator: boolean;
  isManagement: boolean;
}

interface IApproverConfigItem {
  Id: number;
  Users?: {
    Id: number;
    Title?: string;
    EMail?: string;
  }[];
  Role?: {
    Id: number;
    Title: string;
  };
}

export const getUserNavigationAccess =
  async (): Promise<IUserNavigationAccess> => {

    const sp = getSP();

    // Get logged-in user
    const currentUser = await sp.web.currentUser();

    const currentUserId = currentUser.Id;

    // Default access
    let isAdmin = false;
    let isInitiator = false;
    let isManagement = false;

    // 1. Check current site Admins group
    try {
      const adminUsers = await sp.web.siteGroups
        .getByName("Admins")
        .users();

      isAdmin = adminUsers.some(
        (user: any) => user.Id === currentUserId
      );
    } catch (error) {
      console.error("Error checking Admins group:", error);
    }

    // 2. Check ApproverConfig list
    try {
      const approverItems: IApproverConfigItem[] =
        await sp.web.lists
          .getByTitle("ApproverConfig")
          .items
          .select(
            "Id",
            "Users/Id",
            "Users/Title",
            "Users/EMail",
            "Role/Id",
            "Role/Title"
          )
          .expand("Users", "Role")
          ();

      // Find the current user's assigned roles
      approverItems.forEach((item) => {

        const assignedUsers = Array.isArray(item.Users)
          ? item.Users
          : item.Users
            ? [item.Users]
            : [];

        const isCurrentUserAssigned = assignedUsers.some(
          (user) => user.Id === currentUserId
        );

        if (!isCurrentUserAssigned) {
          return;
        }

        const roleName = item.Role?.Title
          ?.trim()
          .toLowerCase();

        if (roleName === "initiator") {
          isInitiator = true;
        }

        if (roleName === "management") {
          isManagement = true;
        }
      });

    } catch (error) {
      console.error(
        "Error retrieving ApproverConfig roles:",
        error
      );
    }

    return {
      isAdmin,
      isInitiator,
      isManagement
    };
  };
