import { C as MessageCircle, S as PackageSearch, d as formatPKR, f as getEffectivePrice, g as Truck, j as require_react, l as fetchWithTimeout, n as buildOrderWhatsAppUrl, p as parseApiJson, r as require_jsx_runtime } from "./index-DqCrDXjC.js";
import { t as ArrowLeft } from "./arrow-left-N1OpTqnJ.js";
import { t as Check } from "./check-HbkTkvBb.js";
import { n as CircleCheck, t as Copy } from "./copy-B4LAJbI7.js";
import { t as Printer } from "./printer-B7F4bvn7.js";
import { t as ShieldCheck } from "./shield-check-BMX-IEib.js";
// src/components/CheckoutView.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function validatePakistanMobileClient(raw) {
	const cleaned = raw.replace(/[\s\-()]/g, "");
	return /^(\+92|0092|92|0)3\d{9}$/.test(cleaned);
}
function CheckoutView({ items, products, deliverySettings, websiteSettings, currentCustomer, onBack, onOrderComplete, onTrackOrder }) {
	const [customerName, setCustomerName] = import_react.useState(currentCustomer?.name || "");
	const [mobile, setMobile] = import_react.useState(currentCustomer?.phone || "");
	const [city, setCity] = import_react.useState(currentCustomer?.addresses?.[0]?.city || currentCustomer?.city || "");
	const [address, setAddress] = import_react.useState(currentCustomer?.addresses?.[0]?.address || "");
	const [copiedMsg, setCopiedMsg] = import_react.useState("");
	const [submitError, setSubmitError] = import_react.useState("");
	const [busy, setBusy] = import_react.useState(false);
	const [confirmedOrder, setConfirmedOrder] = import_react.useState(null);
	const [confirmedProducts, setConfirmedProducts] = import_react.useState([]);
	const idempotencyKeyRef = import_react.useRef(`idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
	const copyTimerRef = import_react.useRef(null);
	import_react.useEffect(() => {
		return () => {
			if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
		};
	}, []);
	import_react.useEffect(() => {
		if (!currentCustomer) return;
		setCustomerName((prev) => prev || currentCustomer.name || "");
		setMobile((prev) => prev || currentCustomer.phone || "");
		const def = currentCustomer.addresses?.find((a) => a.isDefault) || currentCustomer.addresses?.[0];
		if (def) {
			setCity((prev) => prev || def.city || currentCustomer.city || "");
			setAddress((prev) => prev || def.address || "");
		} else if (currentCustomer.city) setCity((prev) => prev || currentCustomer.city || "");
	}, [currentCustomer]);
	const resolvedItems = items.map((item) => {
		const product = products.find((p) => p.id === item.productId);
		if (!product) return null;
		const unitPrice = getEffectivePrice(product);
		const originalUnitPrice = product.originalPrice > unitPrice ? product.originalPrice : unitPrice;
		return {
			...item,
			product,
			unitPrice,
			originalUnitPrice,
			itemSavings: (originalUnitPrice - unitPrice) * item.quantity,
			lineTotal: unitPrice * item.quantity
		};
	}).filter((x) => x !== null);
	const subtotal = resolvedItems.reduce((s, i) => s + i.lineTotal, 0);
	const productSavings = resolvedItems.reduce((s, i) => s + i.itemSavings, 0);
	const deliveryFee = subtotal === 0 ? 0 : subtotal >= deliverySettings.freeShippingMin ? 0 : deliverySettings.standardFee;
	const grandTotal = subtotal + deliveryFee;
	async function handlePlaceOrder(e) {
		e.preventDefault();
		if (busy || confirmedOrder) return;
		setSubmitError("");
		const trimmedName = customerName.trim();
		const trimmedMobile = mobile.trim();
		const trimmedCity = city.trim();
		const trimmedAddress = address.trim();
		if (trimmedName.length < 2) {
			setSubmitError("Please enter your full name.");
			return;
		}
		if (!validatePakistanMobileClient(trimmedMobile)) {
			setSubmitError("Please enter a valid Pakistani mobile number (e.g. 0300-1234567).");
			return;
		}
		if (trimmedCity.length < 2) {
			setSubmitError("Please enter your city.");
			return;
		}
		if (trimmedAddress.length < 6) {
			setSubmitError("Please enter your complete delivery address.");
			return;
		}
		if (resolvedItems.length === 0) {
			setSubmitError("Your shopping bag is empty.");
			return;
		}
		setBusy(true);
		try {
			const res = await fetchWithTimeout("/api/orders", {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					"X-Requested-With": "ORIFLAME-Store"
				},
				body: JSON.stringify({
					idempotencyKey: idempotencyKeyRef.current,
					customerName: trimmedName,
					mobile: trimmedMobile,
					city: trimmedCity,
					address: trimmedAddress,
					paymentMethod: "COD",
					items: resolvedItems.map((i) => ({
						productId: i.productId,
						quantity: i.quantity,
						selectedShade: i.selectedShade,
						selectedSize: i.selectedSize
					}))
				})
			}, 15e3);
			const data = await parseApiJson(res);
			if (!res.ok || !data.order) throw new Error(data.error || "Could not place order.");
			const savedOrder = data.order;
			const snapshotProducts = resolvedItems.map((i) => i.product);
			setConfirmedProducts(snapshotProducts);
			setConfirmedOrder(savedOrder);
			onOrderComplete(savedOrder);
		} catch (err) {
			setSubmitError(err instanceof Error ? err.message : "Order submission failed. Please try again.");
		} finally {
			setBusy(false);
		}
	}
	if (confirmedOrder) {
		const trackingId = confirmedOrder.trackingId || confirmedOrder.orderNumber;
		const whatsappOrderUrl = buildOrderWhatsAppUrl(confirmedOrder, websiteSettings.whatsappNumber, confirmedProducts.length > 0 ? confirmedProducts : products);
		const copyTrackingNumber = () => {
			navigator.clipboard?.writeText(trackingId).then(() => {
				setCopiedMsg("Tracking number copied!");
				if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
				copyTimerRef.current = window.setTimeout(() => setCopiedMsg(""), 2500);
			}).catch(() => {
				setCopiedMsg("Copy failed — please select and copy the number above.");
			});
		};
		return /* @__PURE__ */ import_jsx_runtime.jsx("section", {
			className: "mx-auto max-w-3xl px-5 py-10 md:py-14",
			children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-[#FFFBF7] border border-[#E2D3C4] p-6 md:p-10 shadow-sm animate-fade-up",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "text-center border-b border-[#E2D3C4] pb-6",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#014D40]/10",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { className: "absolute inset-0 rounded-full border-2 border-[#014D40]/25 animate-ping [animation-iteration-count:2]" }), /* @__PURE__ */ import_jsx_runtime.jsx(CircleCheck, { className: "relative h-10 w-10 text-[#014D40]" })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
								className: "mt-4 font-serif text-2xl md:text-3xl text-[#2A0E12]",
								children: "Your Order Has Been Placed Successfully"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "mt-2 text-sm text-[#6C4D52]",
								children: [
									"Thank you, ",
									/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
										className: "text-[#2A0E12]",
										children: confirmedOrder.customerName
									}),
									"! Your Cash on Delivery order is safely saved."
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "mt-5 rounded-lg border-2 border-[#D4AF37]/60 bg-[#FFF5F7] px-5 py-4 text-center",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-xs font-semibold uppercase tracking-[0.12em] text-[#9E4A5C]",
										children: "Please save your tracking number"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "mt-1 text-xs text-[#6C4D52]",
										children: "You can track your order anytime using this number."
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "mt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "break-all rounded border border-[#F0CFD8] bg-white px-3.5 py-2 font-mono text-xs sm:text-sm font-semibold text-[#4A1525] select-all",
											children: trackingId
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: copyTrackingNumber,
											className: "inline-flex items-center gap-1.5 bg-[#4A0F16] px-4 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#F7EFE6] hover:bg-[#24060A] cursor-pointer whitespace-nowrap",
											children: [copiedMsg === "Tracking number copied!" ? /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Copy, { className: "h-3.5 w-3.5" }), "Copy Tracking Number"]
										})]
									}),
									copiedMsg && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "mt-2 text-xs font-medium text-[#014D40]",
										children: copiedMsg
									})
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-white py-3.5 px-4 border border-[#E2D3C4]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "block text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]",
									children: "Order ID"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-mono font-semibold text-[#4A1525]",
									children: confirmedOrder.orderNumber
								})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "block text-[11px] uppercase tracking-[0.08em] text-[#8C5B69]",
									children: "Payment Method"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-medium text-[#4A1525]",
									children: "Cash on Delivery"
								})] })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "no-print mt-5 rounded-lg border border-[#25D366]/40 bg-[#25D366]/8 p-4",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#2A0E12] mb-2.5",
									children: "Your order is already saved in our system. Optionally, you can also share a copy of your order details with us on WhatsApp:"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("a", {
									href: whatsappOrderUrl,
									target: "_blank",
									rel: "noopener noreferrer",
									className: "inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-6 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-[#15803D] transition-colors",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(MessageCircle, { className: "h-4 w-4" }), "Send Order Details on WhatsApp (Optional)"]
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "py-6 space-y-4 text-sm",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "font-serif text-lg text-[#2A0E12]",
								children: "Purchased Product Summary"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-xs text-[#6C4D52]",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
										className: "text-[#2A0E12]",
										children: "Deliver to:"
									}),
									" ",
									confirmedOrder.customerName,
									" · ",
									confirmedOrder.mobile,
									" · ",
									confirmedOrder.address,
									", ",
									confirmedOrder.city
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("ul", {
								className: "divide-y divide-[#E2D3C4] border-t border-b border-[#E2D3C4]",
								children: confirmedOrder.items.map((item, idx) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
									className: "flex items-center gap-3 py-3",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("img", {
											src: item.image || "/src/assets/images/product_lumen_serum_1798095319655.jpg",
											alt: item.name,
											loading: "lazy",
											decoding: "async",
											className: "h-14 w-14 object-cover bg-[#EFE5DA] border border-[#E2D3C4] shrink-0"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex-1 min-w-0",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx("p", {
													className: "font-medium text-[#2A0E12] truncate",
													children: item.name
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
													className: "text-xs text-[#6C4D52]",
													children: [
														"Code: ",
														item.sku,
														" · Qty ",
														item.quantity,
														item.selectedShade ? ` · ${item.selectedShade}` : "",
														item.selectedSize ? ` · ${item.selectedSize}` : ""
													]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
													className: "text-xs text-[#8C5B69] tabular-nums",
													children: ["Unit Price: ", formatPKR(item.unitPrice)]
												})
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "tabular-nums font-semibold text-[#2A0E12] shrink-0",
											children: formatPKR(item.lineTotal)
										})
									]
								}, idx))
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1.5 pt-2 text-sm",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex justify-between text-[#6C4D52]",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Subtotal" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "tabular-nums",
											children: formatPKR(confirmedOrder.subtotal)
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex justify-between text-[#6C4D52]",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Delivery Charges" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "tabular-nums",
											children: confirmedOrder.deliveryFee === 0 ? "Free" : formatPKR(confirmedOrder.deliveryFee)
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex justify-between text-[#014D40]",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Discount" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "tabular-nums",
											children: confirmedOrder.discountAmount > 0 ? `−${formatPKR(confirmedOrder.discountAmount)}` : "Rs. 0"
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex justify-between border-t border-[#E2D3C4] pt-2 text-base font-semibold text-[#2A0E12]",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Total Payable Amount (COD)" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "tabular-nums",
											children: formatPKR(confirmedOrder.totalAmount)
										})]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "no-print flex flex-wrap gap-2.5 pt-4 border-t border-[#E2D3C4]",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => {
									if (onTrackOrder) onTrackOrder(trackingId, confirmedOrder.trackingToken);
								},
								className: "inline-flex items-center gap-2 bg-[#014D40] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-white hover:bg-[#01382E] cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(PackageSearch, { className: "h-3.5 w-3.5" }), "Track My Order"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => window.print(),
								className: "inline-flex items-center gap-2 border border-[#4A0F16] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-[#3A0C12] hover:bg-[#F7EFE6] cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Printer, { className: "h-3.5 w-3.5" }), "Print Invoice"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: onBack,
								className: "ml-auto bg-[#4A0F16] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.1em] text-[#F7EFE6] hover:bg-[#24060A] cursor-pointer",
								children: "Continue Shopping"
							})
						]
					})
				]
			})
		});
	}
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "mx-auto max-w-6xl px-5 py-10",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				onClick: onBack,
				className: "mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-[#6C4D52] hover:text-[#2A0E12] cursor-pointer",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "h-4 w-4" }), "Back to Store"]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
				className: "font-serif text-3xl md:text-4xl text-[#2A0E12] mb-2",
				children: "Fast Cash on Delivery Checkout"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "text-sm text-[#6C4D52] mb-8",
				children: "No account required. Just enter 4 quick details below to place your order and send it on WhatsApp."
			}),
			resolvedItems.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-[#FFFBF7] border border-[#E2D3C4] p-12 text-center",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "font-serif text-xl",
					children: "Your shopping bag is currently empty."
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onBack,
					className: "mt-5 bg-[#4A0F16] px-6 py-2.5 text-xs uppercase tracking-[0.12em] text-[#F7EFE6] cursor-pointer",
					children: "Browse Products"
				})]
			}) : /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: handlePlaceOrder,
				className: "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "lg:col-span-7 space-y-6",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-[#FFFBF7] border border-[#E2D3C4] p-6 md:p-7 space-y-5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "font-serif text-xl text-[#2A0E12] border-b border-[#E2D3C4] pb-3",
								children: "Delivery Details"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "checkout-name",
									className: "block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5",
									children: "Full Name *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "checkout-name",
									required: true,
									value: customerName,
									onChange: (e) => setCustomerName(e.target.value),
									placeholder: "Ayesha Khan",
									autoComplete: "name",
									className: "w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
								})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "checkout-phone",
									className: "block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5",
									children: "Phone Number *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "checkout-phone",
									required: true,
									type: "tel",
									value: mobile,
									onChange: (e) => setMobile(e.target.value),
									placeholder: "0300-1234567",
									autoComplete: "tel",
									className: "w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
								})] })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "checkout-city",
								className: "block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5",
								children: "City *"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								id: "checkout-city",
								required: true,
								value: city,
								onChange: (e) => setCity(e.target.value),
								placeholder: "Lahore, Karachi, Islamabad...",
								autoComplete: "address-level2",
								className: "w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
							})] }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "checkout-address",
								className: "block text-xs font-medium uppercase tracking-[0.06em] text-[#6C4D52] mb-1.5",
								children: "Complete Delivery Address *"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
								id: "checkout-address",
								required: true,
								rows: 3,
								value: address,
								onChange: (e) => setAddress(e.target.value),
								placeholder: "House / Flat #, Street, Area / Block / Sector",
								autoComplete: "street-address",
								className: "w-full border border-[#E2D3C4] bg-white px-3.5 py-3 text-sm focus:border-[#4A0F16] focus:outline-none"
							})] }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-wrap items-center gap-4 border-t border-[#E2D3C4] pt-4 text-xs text-[#4C3236]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "inline-flex items-center gap-2 font-medium text-[#014D40]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(ShieldCheck, { className: "h-4 w-4" }), "Cash on Delivery (Default)"]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "inline-flex items-center gap-2 text-[#6C4D52]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Truck, { className: "h-4 w-4 text-[#B76E79]" }), deliverySettings.estimatedDays]
								})]
							})
						]
					})
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "lg:col-span-5 bg-[#FFFBF7] border border-[#E2D3C4] p-6 space-y-5 lg:sticky lg:top-24",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							className: "font-serif text-xl text-[#2A0E12] border-b border-[#E2D3C4] pb-3",
							children: "Order Summary"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("ul", {
							className: "divide-y divide-[#E2D3C4] max-h-80 overflow-y-auto pr-1",
							children: resolvedItems.map((item) => {
								const variation = [item.selectedShade, item.selectedSize].filter(Boolean).join(" / ");
								return /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
									className: "flex gap-3 py-3",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("img", {
											src: item.product.image || "/src/assets/images/product_lumen_serum_1798095319655.jpg",
											alt: item.product.name,
											loading: "lazy",
											decoding: "async",
											referrerPolicy: "no-referrer",
											className: "h-16 w-16 object-cover bg-[#EFE5DA] border border-[#E2D3C4]/70 shrink-0"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex-1 min-w-0",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx("p", {
													className: "font-serif text-sm text-[#2A0E12] truncate",
													children: item.product.name
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
													className: "text-xs text-[#6C4D52]",
													children: [
														"Qty: ",
														item.quantity,
														variation ? ` · ${variation}` : ""
													]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
													className: "text-xs text-[#8C5B69] tabular-nums",
													children: [formatPKR(item.unitPrice), " each"]
												})
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-sm font-semibold tabular-nums text-[#2A0E12] shrink-0",
											children: formatPKR(item.lineTotal)
										})
									]
								}, item.key);
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2 border-t border-[#E2D3C4] pt-4 text-sm",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex justify-between text-[#6C4D52]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Subtotal" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "tabular-nums text-[#2A0E12]",
										children: formatPKR(subtotal)
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex justify-between text-[#6C4D52]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Delivery Charges" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "tabular-nums text-[#2A0E12]",
										children: deliveryFee === 0 ? "Free" : formatPKR(deliveryFee)
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex justify-between text-[#014D40]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["Discount ", productSavings > 0 ? "(included in prices)" : ""] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "tabular-nums",
										children: productSavings > 0 ? `−${formatPKR(productSavings)}` : "Rs. 0"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex justify-between border-t border-[#E2D3C4] pt-3 text-lg font-semibold text-[#2A0E12]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "font-serif",
										children: "Total Amount"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "tabular-nums",
										children: formatPKR(grandTotal)
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] text-[#8C5B69]",
									children: "Payment Method: Cash on Delivery"
								})
							]
						}),
						submitError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "border border-[#661720]/30 bg-[#FCE4EC]/60 px-3.5 py-2.5 text-xs text-[#661720]",
							children: submitError
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "submit",
							disabled: busy,
							className: "w-full inline-flex items-center justify-center gap-2 bg-[#4A0F16] py-4 text-xs font-semibold tracking-[0.16em] text-[#F7EFE6] uppercase hover:bg-[#24060A] disabled:opacity-50 transition-colors cursor-pointer shadow-sm",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(MessageCircle, { className: "h-4 w-4 text-[#25D366]" }), busy ? "Placing Order..." : `Place Order · ${formatPKR(grandTotal)}`]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-[11px] text-[#6C4D52] text-center",
							children: "Your order is saved instantly with a secure tracking number, then opens WhatsApp so you can press Send."
						})
					]
				})]
			})
		]
	});
}
export { CheckoutView };
