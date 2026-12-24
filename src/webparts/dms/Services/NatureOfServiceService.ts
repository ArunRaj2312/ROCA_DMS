
import { getSP } from "./initService";

import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";

const NATURE_OF_SERVICE_LIST = "NatureOfService";


// Fetch Nature of Service
export const getNatureOfServices = async () => {

    try {

        const sp = getSP();

        const response = await sp.web.lists
            .getByTitle(NATURE_OF_SERVICE_LIST)
            .items
            .select("Id", "Title")
            .orderBy("Title", true)();

        return response;

    }
    catch (error) {

        console.error(
            "Error fetching Nature of Service:",
            error
        );

        throw error;

    }

};


// Add New Nature of Service
export const addNatureOfService = async (
    natureOfServiceName: string
) => {

    try {

        const sp = getSP();

        const response = await sp.web.lists
            .getByTitle(NATURE_OF_SERVICE_LIST)
            .items
            .add({
                Title: natureOfServiceName
            });

        return response;

    }
    catch (error) {

        console.error(
            "Error adding Nature of Service:",
            error
        );

        throw error;

    }

};


// Update Existing Nature of Service
export const updateNatureOfService = async (
    id: number,
    natureOfServiceName: string
) => {

    try {

        const sp = getSP();

        const response = await sp.web.lists
            .getByTitle(NATURE_OF_SERVICE_LIST)
            .items
            .getById(id)
            .update({
                Title: natureOfServiceName
            });

        return response;

    }
    catch (error) {

        console.error(
            "Error updating Nature of Service:",
            error
        );

        throw error;

    }

};
