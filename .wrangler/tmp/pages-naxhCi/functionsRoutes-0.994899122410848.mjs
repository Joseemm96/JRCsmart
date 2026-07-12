import { onRequest as __api_lead_js_onRequest } from "/Users/mav/Documents/Worksthings/JRC/Proyecto-final-cloudflare/functions/api/lead.js"

export const routes = [
    {
      routePath: "/api/lead",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api_lead_js_onRequest],
    },
  ]