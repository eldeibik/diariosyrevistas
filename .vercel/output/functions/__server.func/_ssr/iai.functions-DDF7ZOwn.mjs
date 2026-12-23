import { t as createServerFn } from "./ssr.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/iai.functions-DDF7ZOwn.js
var searchIai_createServerFn_handler = createServerRpc({
	id: "f684613d8ce1c4a8fa3c292d520be1c9bb1c50bd0e637b91684a55a85f332e7b",
	name: "searchIai",
	filename: "src/lib/iai.functions.ts"
}, (opts) => searchIai.__executeServer(opts));
var searchIai = createServerFn({ method: "GET" }).validator((input) => ({
	q: typeof input?.q === "string" ? input.q.slice(0, 80) : "",
	pi: typeof input?.pi === "string" ? input.pi.slice(0, 32) : ""
})).handler(searchIai_createServerFn_handler, async ({ data }) => {
	const { searchIaiRecords } = await import("./iai.server-3jDYUB2v.mjs");
	return searchIaiRecords(data);
});
//#endregion
export { searchIai_createServerFn_handler };
