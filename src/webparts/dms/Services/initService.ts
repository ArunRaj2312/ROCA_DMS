
import { MSGraphClientV3 } from "@microsoft/sp-http";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import { graphfi, GraphFI, SPFx as graphSPFx } from "@pnp/graph";
import { ISPFXContext, spfi, SPFI, SPFx as spSPFx } from "@pnp/sp";
 
let _sp: SPFI;
let _graph: GraphFI;
let _context:WebPartContext;
 
export const initService = (context: WebPartContext): void => {
  _sp = spfi().using(spSPFx(context as ISPFXContext));
  _graph = graphfi().using(graphSPFx(context as ISPFXContext));

   _context=context;
};
 
export const getSP = (): SPFI => {
  if (!_sp) throw new Error("SP not initialized");
  return _sp;
};
 
export const getGraph = (): GraphFI => {
  if (!_graph) throw new Error("Graph not initialized");
  return _graph;
};


// New Microsoft Graph Client Factory method
export const getMSGraphClient = async (): Promise<MSGraphClientV3> => {

    if (!_context) {
        throw new Error("SPFx context not initialized");
    }

    return await _context.msGraphClientFactory.getClient("3");
};


export const getCurrentSiteUrl = (): string => {
    if (!_context) {
        throw new Error("SPFx context not initialized");
    }

    return _context.pageContext.web.absoluteUrl;

    
};