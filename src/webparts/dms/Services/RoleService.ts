import "@pnp/sp/lists"
import "@pnp/sp/items";
import "@pnp/sp/webs";
import "@pnp/sp/folders";
import "@pnp/sp/files";
import { getSP } from "./initService";
import { IRole } from "../components/Admin/Roles/IRoles";


const ROLES_LIST = "Roles";
// Fetch all roles
export const getRoles = async (): Promise<IRole[]> => {
    try {
        const sp = getSP();

       

        

        const roles: IRole[] = await sp.web.lists
            .getByTitle(ROLES_LIST)
            .items
            .select("Id", "Title")
            .orderBy("Id", true)();

        console.log("Fetched Roles:", roles);


        return roles;

    } catch (error) {
        console.error("Error fetching roles:", error);
        throw error;
    }
};
