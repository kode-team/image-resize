// src/image-resize/worker.js?worker&inline
var e = "(function(){let e={START:`START`,END:`END`,ERROR:`ERROR`};Object.freeze({width:320,height:void 0,format:`jpg`,outputType:`base64`,quality:.75,resample:2,fit:`legacy`,withoutEnlargement:!1,sharpen:0,bgColor:`transparent`});async function t(e,t){let n=await fetch(e,{signal:t});if(!n.ok)throw Error(`Image request failed: HTTP ${n.status}`);return n.blob()}function n(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=e=>t(e.target?.result),r.onerror=()=>n(r.error||/* @__PURE__ */ Error(`File read failed.`)),r.onabort=()=>n(/* @__PURE__ */ Error(`File read aborted.`)),r.readAsDataURL(e)})}async function r(e){if(typeof createImageBitmap!=`function`)throw Error(`Worker lacks createImageBitmap.`);try{return await createImageBitmap(e)}catch(e){throw Error(`Cannot decode image: unsupported or damaged data.`,{cause:e})}}function i(e,t){if(![e,t].every(e=>Number.isFinite(e)&&e>=1&&e<=32767)||e*t>268435456)throw RangeError(`Unsupported canvas size: ${e} × ${t}`)}function a(e){let t=e.getContext(`2d`);if(!t||t.isContextLost?.())throw Error(`Canvas context unavailable or lost.`);return t}function o(e,t,n,r){let i=e,a=t;return n&&r&&(n>r?r=void 0:n=void 0),n?(i=n,a=n/e*t):r&&(i=r/t*e,a=r),{width:Math.max(1,i),height:Math.max(1,a)}}function s(e,t,n){let r=n.crop?{...n.crop}:{x:0,y:0,width:e,height:t};if(r.x+r.width>e||r.y+r.height>t)throw RangeError(`Crop rectangle exceeds source bounds.`);let{width:i,height:a}=r,{width:s,height:c,fit:l,withoutEnlargement:u}=n,d=o(i,a,s,c);if(s&&c&&(l===`contain`&&(d=s/i<=c/a?o(i,a,s):o(i,a,0,c)),l===`fill`&&(d={width:s,height:c}),l===`cover`)){let e=Math.max(s/i,c/a);r.width=Math.min(i,s/e),r.height=Math.min(a,c/e),r.x+=(i-r.width)/2,r.y+=(a-r.height)/2,d={width:s,height:c},u&&e>1&&(d={width:r.width,height:r.height})}return u&&(d.width=Math.min(d.width,i),d.height=Math.min(d.height,a)),d.width=Math.max(1,d.width),d.height=Math.max(1,d.height),{region:r,size:d}}function c(e,t){return i(e,t),new OffscreenCanvas(e,t)}function l(e,t){let n=e;try{let{size:r,region:i}=s(e.width,e.height,t),o=2**t.resample;for(;o>1&&(r.width*o>=i.width||r.height*o>=i.height);)o/=2;for(;o>=1;){let s=c(Math.floor(r.width*o),Math.floor(r.height*o)),l=a(s);o===1&&t.bgColor!==`transparent`&&(l.fillStyle=t.bgColor,l.fillRect(0,0,s.width,s.height)),n===e?(l.drawImage(e,i.x,i.y,i.width,i.height,0,0,s.width,s.height),e.close()):(l.drawImage(n,0,0,s.width,s.height),n.width=0),n=s,o/=2}return n}catch(t){throw n===e?e.close():n.width=0,t}}function u(e,t){let{width:n,height:r}=e,i=a(e),o=i.getImageData(0,0,n,r).data,s=i.createImageData(n,r),l=s.data,u=n*4;for(let e=0;e<r;e++){let t=e*u,n=t+u;for(let i=t;i<n;i++)l[i]=5*o[i]-(i>=t+4?o[i-4]:0)-(i<n-4?o[i+4]:0)-(e>0?o[i-u]:0)-(e+1<r?o[i+u]:0)}let d=c(n,r);i.save();try{a(d).putImageData(s,0,0),i.globalAlpha=t,i.drawImage(d,0,0)}finally{i.restore(),d.width=0}}async function d(e,{outputType:t,format:r,quality:i}){if(a(e),t===`canvas`)return e.transferToImageBitmap();let o=r===`jpg`?`image/jpeg`:`image/${r}`,s=await e.convertToBlob({type:o,quality:i});return t===`blob`?s:n(s)}self.addEventListener(`messageerror`,()=>{postMessage({key:e.ERROR,error:/* @__PURE__ */ Error(`Cannot deserialize main thread message.`)})}),self.onmessage=async({data:n})=>{let i,a=`FETCH_FAILED`;try{let{src:o,options:s}=n,c=typeof o==`string`?await t(o):o;a=`DECODE_FAILED`;let f=c instanceof ImageBitmap?c:await r(c);a=`RESIZE_FAILED`,i=l(f,s),s.sharpen>0&&u(i,s.sharpen),a=`ENCODE_FAILED`;let p=await d(i,s),m=s.outputType===`canvas`?[p]:[];try{postMessage({key:e.END,output:p},m)}catch(e){throw m[0]?.close(),e}}catch(t){postMessage({key:e.ERROR,code:a,error:t instanceof Error||t instanceof DOMException?t:Error(String(t))})}finally{i&&(i.width=0)}}})();\n//# sourceMappingURL=worker-vu2FUqcj.js.map", t = typeof self < "u" && self.Blob && new Blob(["(self.URL || self.webkitURL).revokeObjectURL(self.location.href);", e], { type: "text/javascript;charset=utf-8" });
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
	resample: 2,
	fit: "legacy",
	withoutEnlargement: !1,
	sharpen: 0,
	bgColor: "transparent"
});
// src/image-resize/libs/checks.js
function a(e = {}) {
	if (!e || typeof e != "object" || Array.isArray(e)) throw TypeError("Expected an options object.");
	let t = {};
	for (let n of Object.keys(i)) t[n] = e[n] === void 0 ? i[n] : e[n];
	if (e.height !== void 0 && e.width === void 0 && (t.width = void 0), e.resample === void 0 && e.reSample !== void 0 && (t.resample = e.reSample), ![
		"legacy",
		"contain",
		"cover",
		"fill"
	].includes(t.fit)) throw TypeError("Invalid fit.");
	if (typeof t.withoutEnlargement != "boolean") throw TypeError("Invalid withoutEnlargement.");
	if (e.signal !== void 0 && !(e.signal instanceof AbortSignal)) throw TypeError("Invalid signal.");
	if (e.crop !== void 0) {
		let { x: n, y: r, width: i, height: a } = e.crop ?? {};
		if (![
			n,
			r,
			i,
			a
		].every(Number.isSafeInteger) || n < 0 || r < 0 || i < 1 || a < 1) throw RangeError("Invalid crop rectangle.");
		t.crop = {
			x: n,
			y: r,
			width: i,
			height: a
		};
	}
	for (let e of [
		"width",
		"height",
		"quality",
		"sharpen",
		"resample"
	]) {
		let n = t[e];
		if (n === void 0) continue;
		if (typeof n != "number" && !(typeof n == "string" && n.trim())) throw TypeError(`Invalid ${e}.`);
		let r = Number(n), i = e === "quality" || e === "sharpen", a = i ? 1 : e === "resample" ? 4 : 2 ** 53 - 1;
		if (!Number.isFinite(r) || r < 0 || r > a || !i && !Number.isInteger(r)) throw RangeError(`Invalid ${e === "resample" ? "resample (reSample)" : e}. Expected ${i ? "a number" : "an integer"} from 0 to ${a}.`);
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
	if (!(typeof e == "string" && e.trim()) && !(e instanceof Blob && e.size > 0) && !(e instanceof HTMLImageElement && (e.currentSrc || e.src)) && !((e instanceof HTMLCanvasElement || e instanceof ImageBitmap || e instanceof OffscreenCanvas) && e.width && e.height)) throw TypeError("Invalid image data.");
}
function s() {
	for (let e of [
		"Worker",
		"OffscreenCanvas",
		"createImageBitmap",
		"ImageBitmap",
		"HTMLCanvasElement",
		"Blob",
		"FileReader"
	]) if (typeof globalThis[e] != "function") throw Error(`Unsupported browser API: ${e}`);
}
function c(e) {
	let t = e.getContext("2d");
	if (!t || t.isContextLost?.()) throw Error("Canvas context unavailable or lost.");
	return t;
}
// src/image-resize/index.js
function l(e, t) {
	let n = Error(t.message, { cause: t });
	return n.name = e === "ABORTED" ? "AbortError" : "ImageResizeError", n.code = e, n;
}
async function u(e) {
	return typeof e == "string" || e instanceof Blob ? e : e instanceof HTMLCanvasElement ? function(e) {
		return new Promise((t, n) => {
			e.toBlob((e) => e ? t(e) : n(/* @__PURE__ */ Error("Canvas encoding failed.")));
		});
	}(e) : (e instanceof HTMLImageElement && await e.decode(), createImageBitmap(e));
}
async function d(e, t, i) {
	let a, o;
	try {
		return await new Promise((s, c) => {
			if (o = () => c(l("ABORTED", /* @__PURE__ */ Error("Resize aborted."))), i?.aborted) return o();
			i?.addEventListener("abort", o, { once: !0 }), u(e).then((e) => {
				let o = e instanceof ImageBitmap ? e : null;
				if (i?.aborted) o?.close();
				else try {
					a = new n(), a.onerror = (e) => c(l("WORKER_FAILED", e.error || Error(e.message || "Worker failed."))), a.addEventListener("messageerror", () => {
						c(l("WORKER_FAILED", /* @__PURE__ */ Error("Cannot deserialize worker message.")));
					}), a.onmessage = ({ data: e }) => {
						e.key === r.END ? s(e.output) : c(l(e.code || "WORKER_FAILED", e.error || /* @__PURE__ */ Error("Unexpected worker message.")));
					}, a.postMessage({
						key: r.START,
						src: e,
						options: t
					}, o ? [o] : []);
				} catch (e) {
					o?.close(), c(l("WORKER_FAILED", e));
				}
			}, (e) => c(l("INVALID_SOURCE", e)));
		});
	} finally {
		i?.removeEventListener("abort", o), a?.terminate();
	}
}
async function f(e, t) {
	let n = "INVALID_OPTIONS";
	try {
		let r = a(t);
		n = "UNSUPPORTED", s(), n = "INVALID_SOURCE", o(e);
		let i = await d(e, r, t?.signal);
		if (r.outputType !== "canvas") return i;
		n = "RESIZE_FAILED";
		try {
			let e = document.createElement("canvas");
			return e.width = i.width, e.height = i.height, c(e).drawImage(i, 0, 0), e;
		} finally {
			i.close();
		}
	} catch (e) {
		throw typeof e.code == "string" ? e : l(n, e);
	}
}
export { f as default };

//# sourceMappingURL=imageResize.es.js.map