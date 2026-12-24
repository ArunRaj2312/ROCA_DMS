export interface IRequestFormData {

    Title: string;
    NatureOfService: number | null;
    RefID: number | null;

    VendorCode: number | null;
    VendorFirmName: string;
    VendorContactName: string;
    VendorContactNumber: number | null;
    VendorEmailID: string;

    ContractPeriodStart: Date | null;
    ContractPeriodEnd: Date | null;

    Commercial: number | null;
    Location: string[];
    Vertical: string;
    Department: string;

}


