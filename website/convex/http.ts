import { httpRouter } from "convex/server";
import { helloHttp, inboxHttp, queryHttp } from "./tgc";

const http = httpRouter();

// The connection with the Knowledge Hub and GatherOS (see tgc.ts).
http.route({ path: "/tgc/hello", method: "POST", handler: helloHttp });
http.route({ path: "/tgc/inbox", method: "POST", handler: inboxHttp });
http.route({ path: "/tgc/query", method: "POST", handler: queryHttp });

export default http;
