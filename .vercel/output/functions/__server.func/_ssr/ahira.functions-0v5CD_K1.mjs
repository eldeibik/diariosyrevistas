import { t as createServerFn } from "./ssr.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ahira.functions-0v5CD_K1.js
var searchAhira_createServerFn_handler = createServerRpc({
	id: "052275cd7811bcf48c7fb70a25fd2c1b6e444a7b84d2b85e2301ada73a30f038",
	name: "searchAhira",
	filename: "src/lib/ahira.functions.ts"
}, (opts) => searchAhira.__executeServer(opts));
var searchAhira = createServerFn({ method: "GET" }).validator((input) => input).handler(searchAhira_createServerFn_handler, async ({ data }) => {
	const { searchAhiraIssues } = await import("./ahira.server-B0LDx_Gd.mjs");
	return searchAhiraIssues(data);
});
//#endregion
export { searchAhira_createServerFn_handler };
