import { A as createLucideIcon, O as Headphones, S as PackageSearch, a as ORDER_TRACKING_STEPS, d as formatPKR, g as Truck, j as require_react, l as fetchWithTimeout, m as X, p as parseApiJson, r as require_jsx_runtime } from "./index-DqCrDXjC.js";
import { t as ArrowLeft } from "./arrow-left-N1OpTqnJ.js";
import { t as Check } from "./check-HbkTkvBb.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleAlert = createLucideIcon("circle-alert", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["line", {
		x1: "12",
		x2: "12",
		y1: "8",
		y2: "12",
		key: "1pkeuh"
	}],
	["line", {
		x1: "12",
		x2: "12.01",
		y1: "16",
		y2: "16",
		key: "4dfq90"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Clock = createLucideIcon("clock", [["path", {
	d: "M12 6v6l4 2",
	key: "mmk7yg"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ExternalLink = createLucideIcon("external-link", [
	["path", {
		d: "M15 3h6v6",
		key: "1q9fwt"
	}],
	["path", {
		d: "M10 14 21 3",
		key: "gplh6r"
	}],
	["path", {
		d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
		key: "a6xqqp"
	}]
]);
// src/components/TrackOrderView.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function safeExternalUrl(raw) {
	if (!raw) return null;
	try {
		const parsed = new URL(raw);
		return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
	} catch {
		return null;
	}
}
function OrderTimeline({ order }) {
	const isException = order.orderStatus === "Cancelled" || order.orderStatus === "Returned" || order.orderStatus === "Delivery Failed";
	const currentIdx = ORDER_TRACKING_STEPS.findIndex((s) => s.status === order.orderStatus);
	const historyMap = /* @__PURE__ */ new Map();
	for (const h of order.statusHistory || []) historyMap.set(h.status, h);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-4",
		children: [
			isException && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-start gap-3 rounded-xl border border-[#F0B4C5] bg-[#FFF0F4] p-4 text-sm text-[#8F1D3F]",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleAlert, { className: "h-5 w-5 shrink-0 mt-0.5" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "font-semibold",
					children: ["Order Status: ", order.orderStatus]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-xs mt-0.5 text-[#6E3B49]",
					children: historyMap.get(order.orderStatus)?.note || "Please contact Customer Support if you need assistance."
				})] })]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "relative pl-1",
				children: ORDER_TRACKING_STEPS.map((step, idx) => {
					const hist = historyMap.get(step.status);
					const completed = !isException && currentIdx >= 0 && idx < currentIdx;
					const isCurrent = !isException && idx === currentIdx;
					const reached = Boolean(hist) || completed || isCurrent;
					const isLast = idx === ORDER_TRACKING_STEPS.length - 1;
					return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "relative flex gap-4 pb-6 last:pb-0",
						children: [
							!isLast && /* @__PURE__ */ import_jsx_runtime.jsx("div", { className: `absolute left-[13px] top-7 bottom-0 w-0.5 transition-colors duration-500 ${completed ? "bg-[#014D40]" : "bg-[#EADCE0]"}` }),
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 bg-white",
								children: completed || isCurrent && step.status === "Delivered" ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "flex h-7 w-7 items-center justify-center rounded-full bg-[#014D40] text-white",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "h-3.5 w-3.5" })
								}) : isCurrent ? /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "relative flex h-7 w-7 items-center justify-center rounded-full bg-[#B76E79] text-white",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { className: "absolute inset-0 rounded-full bg-[#B76E79] animate-ping opacity-40" }), /* @__PURE__ */ import_jsx_runtime.jsx(Clock, { className: "h-3.5 w-3.5 relative z-10" })]
								}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", { className: "h-2.5 w-2.5 rounded-full bg-[#D8C5CC]" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex-1 pt-0.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: `text-sm font-medium ${reached ? "text-[#4A1525]" : "text-[#A08A92]"}`,
										children: step.label
									}), hist && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] font-mono text-[#8C5B69]",
										children: new Date(hist.createdAt).toLocaleString()
									})]
								}), hist?.note && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "mt-0.5 text-xs text-[#6B3C49]",
									children: hist.note
								})]
							})
						]
					}, step.status);
				})
			}),
			order.statusHistory && order.statusHistory.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "border-t border-[#F0CFD8] pt-4",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-[11px] font-medium uppercase tracking-[0.08em] text-[#8C5B69] mb-2",
					children: "Status Update History"
				}), /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
					className: "space-y-1.5 text-xs",
					children: [...order.statusHistory].reverse().map((h) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
						className: "flex flex-wrap justify-between gap-2 rounded-lg bg-[#FFF5F7] px-3 py-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "text-[#4A1525]",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: h.status }),
								" — ",
								h.note || "Updated"
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-[#8C5B69] font-mono",
							children: new Date(h.createdAt).toLocaleString()
						})]
					}, h.id))
				})]
			})
		]
	});
}
function TrackingResultCard({ result, onOpenSupport }) {
	const safeCourierUrl = safeExternalUrl(result.courierTrackingUrl);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-6 rounded-xl border border-[#F0CFD8] bg-white p-5 md:p-6 shadow-xs animate-fade-up",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-wrap items-start justify-between gap-3 border-b border-[#F0CFD8] pb-4",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-[11px] uppercase tracking-[0.1em] text-[#8C5B69]",
							children: "Tracking Number"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "font-mono text-sm sm:text-base font-semibold text-[#4A1525] break-all",
							children: result.trackingId
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-xs text-[#8C5B69] mt-0.5",
							children: ["Order Date: ", new Date(result.createdAt).toLocaleString()]
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "rounded-full bg-[#FAE8EE] px-3.5 py-1 text-xs font-semibold text-[#9E4A5C] shrink-0",
					children: result.orderStatus
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(OrderTimeline, { order: result }),
			(result.courier || result.trackingNumber || result.estimatedDeliveryDate || result.deliveryNotes) && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#FFF5F7] border border-[#F0CFD8] p-4 text-xs",
				children: [
					result.courier && /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "block uppercase tracking-[0.06em] text-[#8C5B69]",
						children: "Courier Name"
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "font-medium text-[#4A1525] inline-flex items-center gap-1.5 mt-0.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Truck, { className: "h-3.5 w-3.5 text-[#B76E79]" }), result.courier]
					})] }),
					result.trackingNumber && /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "block uppercase tracking-[0.06em] text-[#8C5B69]",
						children: "Courier Tracking Number"
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "font-mono font-medium text-[#4A1525] mt-0.5 inline-flex items-center gap-1.5",
						children: [result.trackingNumber, safeCourierUrl && /* @__PURE__ */ import_jsx_runtime.jsxs("a", {
							href: safeCourierUrl,
							target: "_blank",
							rel: "noopener noreferrer",
							className: "inline-flex items-center gap-1 text-[#014D40] hover:underline",
							children: ["Open ", /* @__PURE__ */ import_jsx_runtime.jsx(ExternalLink, { className: "h-3 w-3" })]
						})]
					})] }),
					result.estimatedDeliveryDate && /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "block uppercase tracking-[0.06em] text-[#8C5B69]",
						children: "Estimated Delivery Date"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "font-medium text-[#4A1525] mt-0.5 block",
						children: result.estimatedDeliveryDate
					})] }),
					result.deliveryNotes && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "sm:col-span-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "block uppercase tracking-[0.06em] text-[#8C5B69]",
							children: "Delivery Notes"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-[#4A1525] mt-0.5 block",
							children: result.deliveryNotes
						})]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "space-y-2 border-t border-[#F0CFD8] pt-4 text-sm",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]",
						children: "Items in Parcel"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("ul", {
						className: "divide-y divide-[#F6E4E9]",
						children: result.items.map((item, idx) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							className: "flex items-center gap-3 py-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("img", {
									src: item.image || "/src/assets/images/product_lumen_serum_1798095319655.jpg",
									alt: item.name,
									loading: "lazy",
									decoding: "async",
									className: "h-11 w-11 rounded object-cover border border-[#F0CFD8] shrink-0"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex-1 min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "font-medium text-[#4A1525] truncate",
										children: item.name
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-xs text-[#8C5B69]",
										children: [
											"Qty ",
											item.quantity,
											item.selectedShade ? ` · ${item.selectedShade}` : "",
											item.selectedSize ? ` · ${item.selectedSize}` : ""
										]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "tabular-nums font-medium text-[#4A1525]",
									children: formatPKR(item.lineTotal)
								})
							]
						}, idx))
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex justify-between border-t border-[#F0CFD8] pt-3 font-semibold text-[#4A1525]",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							"Total (",
							result.paymentMethod,
							")"
						] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "tabular-nums",
							children: formatPKR(result.totalAmount)
						})]
					})
				]
			}),
			onOpenSupport && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				onClick: () => onOpenSupport(`Order Tracking Enquiry: ${result.trackingId}`),
				className: "inline-flex items-center gap-2 rounded-lg border border-[#B76E79] bg-white px-4 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#4A1525] hover:bg-[#FFF5F7] cursor-pointer",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Headphones, { className: "h-3.5 w-3.5 text-[#B76E79]" }), "Contact Customer Support"]
			})
		]
	});
}
function TrackOrderPage({ initialTrackingId = "", onBack, onOpenSupport }) {
	const [trackingId, setTrackingId] = import_react.useState(initialTrackingId);
	const [busy, setBusy] = import_react.useState(false);
	const [error, setError] = import_react.useState("");
	const [result, setResult] = import_react.useState(null);
	const performLookup = import_react.useCallback(async (idVal) => {
		const cleaned = idVal.trim();
		if (!cleaned) {
			setError("Please enter your tracking number.");
			return;
		}
		setError("");
		setResult(null);
		setBusy(true);
		try {
			const qs = new URLSearchParams({ trackingId: cleaned });
			const res = await fetchWithTimeout(`/api/orders/track?${qs.toString()}`, {}, 1e4);
			const data = await parseApiJson(res);
			if (!res.ok || !data.order) throw new Error(data.error || "Order not found.");
			setResult(data.order);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to track order.");
		} finally {
			setBusy(false);
		}
	}, []);
	import_react.useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const qId = initialTrackingId || params.get("trackingId") || params.get("id") || "";
		if (qId) {
			setTrackingId(qId);
			performLookup(qId);
		}
	}, [initialTrackingId, performLookup]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "mx-auto max-w-3xl px-5 py-10 md:py-14 space-y-6",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				onClick: onBack,
				className: "inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[#8C5B69] hover:text-[#4A1525] cursor-pointer",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "h-3.5 w-3.5" }), "Back to Storefront"]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "rounded-2xl border border-[#F0CFD8] bg-gradient-to-br from-white via-[#FFF5F7] to-[#FAE8EE]/50 p-6 md:p-8 shadow-sm",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-3 mb-2",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "flex h-10 w-10 items-center justify-center rounded-full bg-[#4A1525] text-[#DFB0A8] shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(PackageSearch, { className: "h-5 w-5" })
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
						className: "font-serif text-2xl md:text-3xl text-[#4A1525]",
						children: "Track My Order"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs text-[#8C5B69]",
						children: "Enter your unique tracking number below — no phone number or login required."
					})] })]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: (e) => {
						e.preventDefault();
						performLookup(trackingId);
					},
					className: "mt-6 space-y-3.5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
							htmlFor: "track-number-input",
							className: "block text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C5B69] mb-1.5",
							children: "Enter Your Tracking Number"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							id: "track-number-input",
							required: true,
							value: trackingId,
							onChange: (e) => setTrackingId(e.target.value),
							placeholder: "ORF-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX",
							className: "w-full rounded-lg border border-[#F0CFD8] bg-white px-4 py-3 text-sm font-mono uppercase focus:outline-none focus:border-[#B76E79]"
						})] }),
						error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#B4234E]",
							children: error
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "submit",
							disabled: busy,
							className: "w-full rounded-lg bg-[#4A1525] py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer disabled:opacity-60",
							children: busy ? "Checking Order Status..." : "Track My Order"
						})
					]
				})]
			}),
			result && /* @__PURE__ */ import_jsx_runtime.jsx(TrackingResultCard, {
				result,
				onOpenSupport: (s) => onOpenSupport(s)
			})
		]
	});
}
function TrackOrderModal({ open, onClose, onOpenFullPage }) {
	const [trackingId, setTrackingId] = import_react.useState("");
	const [busy, setBusy] = import_react.useState(false);
	const [error, setError] = import_react.useState("");
	const [result, setResult] = import_react.useState(null);
	if (!open) return null;
	async function handleTrack(e) {
		e.preventDefault();
		setError("");
		setResult(null);
		setBusy(true);
		try {
			const qs = new URLSearchParams({ trackingId: trackingId.trim() });
			const res = await fetchWithTimeout(`/api/orders/track?${qs.toString()}`, {}, 1e4);
			const data = await parseApiJson(res);
			if (!res.ok || !data.order) throw new Error(data.error || "Order not found.");
			setResult(data.order);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to track order.");
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-[#380D1B]/65 p-4 backdrop-blur-[2px]",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Track My Order",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white border border-[#F0CFD8] shadow-2xl",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between bg-[#4A1525] px-6 py-4 text-[#FFF5F7]",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(PackageSearch, { className: "h-4 w-4 text-[#DFB0A8]" }), /* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-serif text-lg",
						children: "Track My Order"
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onClose,
					"aria-label": "Close order tracker",
					className: "cursor-pointer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: handleTrack,
				className: "p-6 space-y-4",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
						className: "block text-xs uppercase tracking-[0.06em] text-[#8C5B69] mb-1",
						children: "Enter Your Tracking Number"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
						required: true,
						value: trackingId,
						onChange: (e) => setTrackingId(e.target.value),
						placeholder: "ORF-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX",
						className: "w-full rounded-lg border border-[#F0CFD8] bg-white px-3 py-2.5 text-sm font-mono uppercase"
					})] }),
					error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs text-[#B4234E]",
						children: error
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "submit",
						disabled: busy,
						className: "w-full rounded-lg bg-[#4A1525] py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer",
						children: busy ? "Checking..." : "Track My Order"
					}),
					onOpenFullPage && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => {
							onClose();
							onOpenFullPage(trackingId);
						},
						className: "w-full text-center text-xs text-[#9E4A5C] hover:underline cursor-pointer",
						children: "Open Full Order Tracking Page"
					}),
					result && /* @__PURE__ */ import_jsx_runtime.jsx(TrackingResultCard, { result })
				]
			})]
		})
	});
}
export { TrackOrderModal, TrackOrderPage, OrderTimeline as t };
