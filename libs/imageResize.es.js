// src/image-resize/worker.js?worker&inline
var e = "(function(){let e={START:`START`,END:`END`,ERROR:`ERROR`};Object.freeze({width:320,height:void 0,format:`jpg`,outputType:`base64`,quality:.75,reSample:2,sharpen:0,bgColor:`transparent`});async function t(e){let t=await fetch(e);if(!t.ok)throw Error(`Image request failed: HTTP ${t.status}`);return t.blob()}function n(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=e=>t(e.target?.result),r.onerror=()=>n(r.error||/* @__PURE__ */ Error(`File read failed.`)),r.onabort=()=>n(/* @__PURE__ */ Error(`File read aborted.`)),r.readAsDataURL(e)})}async function r(e){let n=typeof e==`string`?await t(e):e;if(typeof createImageBitmap!=`function`)throw Error(`Worker lacks createImageBitmap.`);try{return await createImageBitmap(n)}catch(e){throw Error(`Cannot decode image: unsupported or damaged data.`,{cause:e})}}function i(e,t){if(![e,t].every(e=>Number.isFinite(e)&&e>=1&&e<=32767)||e*t>268435456)throw RangeError(`Unsupported canvas size: ${e} × ${t}`)}function a(e){let t=e.getContext(`2d`);if(!t||t.isContextLost?.())throw Error(`Canvas context unavailable or lost.`);return t}function o(e,t,n,r){let i=e,a=t;return n&&r&&(n>r?r=void 0:n=void 0),n?(i=n,a=n/e*t):r&&(i=r/t*e,a=r),{width:Math.max(1,i),height:Math.max(1,a)}}function s(e,t){return i(e,t),new OffscreenCanvas(e,t)}function c(e,t){let n=e;try{let r=o(e.width,e.height,t.width,t.height),i=2**t.reSample;for(;i>1&&(r.width*i>=e.width||r.height*i>=e.height);)i/=2;for(;i>=1;){let o=s(Math.floor(r.width*i),Math.floor(r.height*i)),c=a(o);i===1&&t.bgColor!==`transparent`&&(c.fillStyle=t.bgColor,c.fillRect(0,0,o.width,o.height)),c.drawImage(n,0,0,o.width,o.height),n===e?e.close():n.width=0,n=o,i/=2}return n}catch(t){throw n===e?e.close():n.width=0,t}}function l(e,t){let{width:n,height:r}=e,i=a(e),o=i.getImageData(0,0,n,r).data,c=i.createImageData(n,r),l=c.data,u=n*4;for(let e=0;e<r;e++){let t=e*u,n=t+u;for(let i=t;i<n;i++)l[i]=5*o[i]-(i>=t+4?o[i-4]:0)-(i<n-4?o[i+4]:0)-(e>0?o[i-u]:0)-(e+1<r?o[i+u]:0)}let d=s(n,r);i.save();try{a(d).putImageData(c,0,0),i.globalAlpha=t,i.drawImage(d,0,0)}finally{i.restore(),d.width=0}}async function u(e,{outputType:t,format:r,quality:i}){if(a(e),t===`canvas`)return e.transferToImageBitmap();let o=r===`jpg`?`image/jpeg`:`image/${r}`,s=await e.convertToBlob({type:o,quality:i});return t===`blob`?s:n(s)}self.addEventListener(`messageerror`,()=>{postMessage({key:e.ERROR,error:/* @__PURE__ */ Error(`Cannot deserialize main thread message.`)})}),self.onmessage=async({data:t})=>{let n;try{let{src:i,options:a}=t;n=c(await r(i),a),a.sharpen>0&&l(n,a.sharpen);let o=await u(n,a),s=a.outputType===`canvas`?[o]:[];try{postMessage({key:e.END,output:o},s)}catch(e){throw s[0]?.close(),e}}catch(t){postMessage({key:e.ERROR,error:t instanceof Error||t instanceof DOMException?t:Error(String(t))})}finally{n&&(n.width=0)}}})();\n//# sourceMappingURL=worker-BfWURkc5.js.map", t = typeof self < "u" && self.Blob && new Blob(["(self.URL || self.webkitURL).revokeObjectURL(self.location.href);", e], { type: "text/javascript;charset=utf-8" });
function n(n) {
	let r;
	try {
		if (!(r = t && (self.URL || self.webkitURL).createObjectURL(t))) throw "";
		let e = new Worker(r, { name: n?.name });
		return e.addEventListener("error", () => {
			(self.URL || self.webkitURL).revokeObjectURL(r);
		}), e;
	} catch {
		return new Worker("data:text/javascript;charset=utf-8," + encodeURIComponent(e), { name: n?.name });
	}
}
// src/image-resize/libs/consts.js
var r = {
	START: "START",
	END: "END",
	ERROR: "ERROR"
}, i = Object.freeze({
	width: 320,
	height: void 0,
	format: "jpg",
	outputType: "base64",
	quality: .75,
	reSample: 2,
	sharpen: 0,
	bgColor: "transparent"
});
// src/image-resize/libs/checks.js
function a(e = {}) {
	if (!e || typeof e != "object" || Array.isArray(e)) throw TypeError("Expected an options object.");
	let t = {};
	for (let n of Object.keys(i)) t[n] = e[n] === void 0 ? i[n] : e[n];
	e.height !== void 0 && e.width === void 0 && (t.width = void 0);
	for (let e of [
		"width",
		"height",
		"quality",
		"sharpen",
		"reSample"
	]) {
		let n = t[e];
		if (n === void 0) continue;
		if (typeof n != "number" && !(typeof n == "string" && n.trim())) throw TypeError(`Invalid ${e}.`);
		let r = Number(n), i = e === "quality" || e === "sharpen", a = i ? 1 : e === "reSample" ? 4 : 2 ** 53 - 1;
		if (!Number.isFinite(r) || r < 0 || r > a || !i && !Number.isInteger(r)) throw RangeError(`Invalid ${e}. Expected ${i ? "a number" : "an integer"} from 0 to ${a}.`);
		t[e] = r;
	}
	if (![
		"jpg",
		"jpeg",
		"png",
		"webp"
	].includes(t.format)) throw TypeError("Invalid format.");
	if (![
		"base64",
		"blob",
		"canvas"
	].includes(t.outputType)) throw TypeError("Invalid outputType.");
	if (typeof t.bgColor != "string" || !t.bgColor.trim()) throw TypeError("Invalid bgColor.");
	return t;
}
function o(e) {
	let t = e.getContext("2d");
	if (!t || t.isContextLost?.()) throw Error("Canvas context unavailable or lost.");
	return t;
}
// src/image-resize/index.js
async function s(e, t) {
	let i = a(t);
	(function() {
		for (let e of [
			"Worker",
			"OffscreenCanvas",
			"createImageBitmap",
			"ImageBitmap",
			"HTMLCanvasElement",
			"Blob",
			"FileReader"
		]) if (typeof globalThis[e] != "function") throw Error(`Unsupported browser API: ${e}`);
	})(), function(e) {
		if (!(typeof e == "string" && e.trim()) && !(e instanceof Blob && e.size > 0) && !(e instanceof HTMLCanvasElement && e.width && e.height)) throw TypeError("Invalid image data.");
	}(e), e instanceof HTMLCanvasElement && (e = await function(e) {
		return new Promise((t, n) => {
			e.toBlob((e) => e ? t(e) : n(/* @__PURE__ */ Error("Canvas encoding failed.")));
		});
	}(e));
	let s = new n();
	try {
		let t = await new Promise((t, n) => {
			s.onerror = (e) => n(e.error || Error(e.message || "Worker failed.")), s.addEventListener("messageerror", () => n(/* @__PURE__ */ Error("Cannot deserialize worker message."))), s.onmessage = ({ data: e }) => {
				e.key === r.END ? t(e.output) : e.key === r.ERROR ? n(e.error) : n(/* @__PURE__ */ Error("Unexpected worker message."));
			}, s.postMessage({
				key: r.START,
				src: e,
				options: i
			});
		});
		if (i.outputType !== "canvas") return t;
		try {
			let e = document.createElement("canvas");
			return e.width = t.width, e.height = t.height, o(e).drawImage(t, 0, 0), e;
		} finally {
			t.close();
		}
	} finally {
		s.terminate();
	}
}
export { s as default };

//# sourceMappingURL=imageResize.es.js.map