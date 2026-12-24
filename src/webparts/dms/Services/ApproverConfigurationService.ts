
import { getCurrentSiteUrl, getSP } from "./initService";

import { Web } from "@pnp/sp/webs";

import "@pnp/sp/items";
import "@pnp/sp/lists";
import "@pnp/sp/site-users/web";
import "@pnp/sp/site-groups/web";

import { IPickerEmployee } from "../components/AppPeoplePicker/AppPeoplePicker";
import { findEmployeeMasterUrl } from "../../../Shared/constants/Config";

const APPROVER_CONFIG_LIST = "ApproverConfig";
const PERMISSION_MASTER_LIST = "PermissionMaster";




// Remote site connection
const getRemoteWeb = () => {

    // Get the current SharePoint site URL from SPFx context
    const currentSiteUrl = getCurrentSiteUrl();

    // Identify the remote site based on the current site URL
    const remoteSiteUrl = findEmployeeMasterUrl(currentSiteUrl);

    if (!remoteSiteUrl) {
        throw new Error(
            "Unable to identify the remote SharePoint site."
        );
    }

    const sp = getSP();

    return Web([sp.web, remoteSiteUrl]);
};


// Get users from ApproverConfig
export const getApproverConfigurations = async () => {

    try {

        const response: any[] = await getSP()
            .web.lists
            .getByTitle(APPROVER_CONFIG_LIST)
            .items
            .select(
                "Id",
                "Role/Id",
                "Role/Title",
                "Users/Id",
                "Users/Title",
                "Users/EMail"
            )
            .expand("Role", "Users")
            .orderBy("Id", true)();

        return response.map((item: any) => {

            const users = Array.isArray(item.Users)
                ? item.Users
                : [];

            return {
                Id: item.Id,
                RoleId: item.Role?.Id || 0,
                RoleTitle: item.Role?.Title || "",
                Users: users.map((user: any) => ({
                    Id: user.Id,
                    Name: user.Title,
                    Title: user.Title,
                    Email: user.EMail || user.Email || ""
                }))
            };
        });

    } catch (error) {

        console.error("Error fetching Approver Configurations:", error);
        throw error;
    }
};


// Convert selected users into SharePoint IDs
const getUserIds = async (
    web: any,
    selectedUsers: IPickerEmployee[]
): Promise<number[]> => {

    const userIds: number[] = [];

    for (const user of selectedUsers) {

        if (!user.Email) {
            continue;
        }

        const employee = await web.ensureUser(user.Email);

        if (employee?.Id) {
            userIds.push(employee.Id);
        }
    }

    return Array.from(new Set(userIds));
};


// Update PermissionMaster in remote site
const updatePermissionMaster = async (
    selectedUsers: IPickerEmployee[]
): Promise<void> => {

    const remoteWeb = getRemoteWeb();

    // Get user IDs in the REMOTE site
    const userIds = await getUserIds(
        remoteWeb,
        selectedUsers
    );

    if (userIds.length === 0) {
        return;
    }

    const permissionList = remoteWeb.lists.getByTitle(
        PERMISSION_MASTER_LIST
    );

    // Find the existing DMS / Members item
    const existingItems: any[] = await permissionList.items
        .select(
            "Id",
            "Application",
            "Role",
            "Users/Id"
        )
        .expand("Users")
        .filter(
            "Application eq 'DMS' and Role eq 'Members'"
        )
        .top(1)();

    if (existingItems.length > 0) {

        // Existing PermissionMaster item
        const existingItem = existingItems[0];

        const existingUserIds: number[] =
            (existingItem.Users || []).map(
                (user: any) => user.Id
            );

        // Merge existing and new users without duplicates
        const mergedUserIds = Array.from(
            new Set([
                ...existingUserIds,
                ...userIds
            ])
        );

        await permissionList.items
            .getById(existingItem.Id)
            .update({
                UsersId: mergedUserIds
            });

    } else {

        // Create the default DMS / Members item
        await permissionList.items.add({

            Application: "DMS",
            Role: "Members",
            UsersId: userIds

        });
    }
};


// Add users to current site's associated Members group
const addUsersToSiteMembers = async (
    selectedUsers: IPickerEmployee[]
): Promise<void> => {

    const sp = getSP();

    // Get the current site's default Members group
    const memberGroup = await sp.web.associatedMemberGroup();

    const group = sp.web.siteGroups.getById(
        memberGroup.Id
    );

    // Get existing group members
    const existingMembers: any[] = await group.users
        .select(
            "Id",
            "Title",
            "Email",
            "LoginName"
        )();

    // Add only users who are not already members
    for (const user of selectedUsers) {

        if (!user.Email) {
            continue;
        }

        const email = user.Email.toLowerCase();

        const alreadyMember = existingMembers.some(
            (member: any) =>
                (member.Email || "").toLowerCase() === email ||
                (member.LoginName || "")
                    .toLowerCase()
                    .includes(email)
        );

        if (alreadyMember) {
            continue;
        }

        // Ensure user in current site
        const siteUser = await sp.web.ensureUser(
            user.Email
        );

        // Add user to Members group
        await group.users.add(
            siteUser.LoginName
        );
    }
};


// Save Approver Configuration
export const saveApproverConfiguration = async (
    roleId: number,
    selectedUsers: IPickerEmployee[],
    itemId?: number
): Promise<void> => {

    try {

        const sp = getSP();

        // STEP 1: Get users in current site
        const userIds = await getUserIds(
            sp.web,
            selectedUsers
        );

        if (userIds.length === 0) {
            throw new Error(
                "Please select at least one valid user."
            );
        }

        // STEP 2: Save ApproverConfig
        const saveData = {
            RoleId: roleId,
            UsersId: userIds
        };

        const list = sp.web.lists.getByTitle(
            APPROVER_CONFIG_LIST
        );

        if (itemId) {

            await list.items
                .getById(itemId)
                .update(saveData);

        } else {

            await list.items.add(saveData);
        }

        // STEP 3: Update PermissionMaster in remote site
        await updatePermissionMaster(selectedUsers);

        // STEP 4: Add users to current site's Members group
        await addUsersToSiteMembers(selectedUsers);

    } catch (error) {

        console.error(
            "Error saving Approver Configuration:",
            error
        );

        throw error;
    }
};
