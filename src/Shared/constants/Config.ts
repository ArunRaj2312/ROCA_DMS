

export const findEmployeeMasterUrl = (_siteUrl: string): string => {
  let _rocaSiteUrl: string = "";
 
  if (window.location.origin == "https://chandrudemo.sharepoint.com") {
    _rocaSiteUrl = "https://chandrudemo.sharepoint.com/sites/Roca";
  } else if (window.location.origin == "https://rocasanitario.sharepoint.com") {
    if ((_siteUrl || "").toLowerCase().includes("rindmsdev")) {
      _rocaSiteUrl = "https://rocasanitario.sharepoint.com/sites/RINMASTERDEV";
    } else if ((_siteUrl || "").toLowerCase().includes("rindms")) {
      _rocaSiteUrl = "https://rocasanitario.sharepoint.com/sites/RBPPLWOW";
    }
  }
  return _rocaSiteUrl;
};
 