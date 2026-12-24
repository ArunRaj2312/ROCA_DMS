export interface IRequest {
    Id: number;
    Title: string;
    ReqID: string;

    VendorCode: number;
    VendorFirmName: string;
    VendorContactNumber: number;
    VendorContactName: string;
    VendorEmailID: string;

    ContractPeriodStart: string;
    ContractPeriodEnd: string;

    NatureOfService: {
        Id?: number;
        Title: string;
    };

    Commercial: string | number;

    Location: string;
    Vertical: string;
    Department: string;

    RefID: {
        Id: number;
        Title: string;
    };

    Requestor: {
        Title: string;
    };

    ProcessOwner: {
        Title: string;
        EMail?: string;
    };

    Created: string;

    Author: {
        Title: string;
    };

    Status: string;
    ActiveOrInactive: string;
}

export interface IDashboardState {
    requests: IRequest[];
    filteredRequests: IRequest[];

    loading: boolean;
    error: string;

    globalSearch: string;
    vendorSearch: string;
    selectedService: string | null|number;

    fromDate: string;
    toDate: string;

    selectedLocation: string | null;
    selectedVertical: string | null;
    selectedDepartment: string | null;
    selectedActiveStatus: string | null;

    selectedRequest: IRequest | null;

    showAdvancedFilters: boolean;
}