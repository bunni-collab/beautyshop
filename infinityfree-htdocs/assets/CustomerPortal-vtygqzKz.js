import { A as createLucideIcon, D as Heart, E as LayoutDashboard, O as Headphones, S as PackageSearch, T as LogOut, _ as Trash2, b as RotateCcw, c as checkPasswordStrength, d as formatPKR, f as getEffectivePrice, h as User, j as require_react, k as Eye, l as fetchWithTimeout, o as PAKISTAN_PROVINCES, p as parseApiJson, r as require_jsx_runtime, x as Plus, y as ShoppingBag } from "./index-DqCrDXjC.js";
import { t as ArrowLeft } from "./arrow-left-N1OpTqnJ.js";
import { n as Lock, r as EyeOff, t as Package } from "./package-1H2AnIsJ.js";
import { t as Printer } from "./printer-B7F4bvn7.js";
import { t as Send } from "./send-_GqZwytT.js";
import { t as OrderTimeline } from "./TrackOrderView-Ci1H63Pc.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var MapPin = createLucideIcon("map-pin", [["path", {
	d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",
	key: "1r0f0z"
}], ["circle", {
	cx: "12",
	cy: "10",
	r: "3",
	key: "ilqhr7"
}]]);
// src/components/CustomerPortal.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function CustomerAuthPage({ mode, onChangeMode, onAuthenticated, onContinueGuest, onOpenSupport }) {
	const [name, setName] = import_react.useState("");
	const [email, setEmail] = import_react.useState("");
	const [phone, setPhone] = import_react.useState("");
	const [city, setCity] = import_react.useState("");
	const [identifier, setIdentifier] = import_react.useState("");
	const [password, setPassword] = import_react.useState("");
	const [confirmPassword, setConfirmPassword] = import_react.useState("");
	const [showPass, setShowPass] = import_react.useState(false);
	const [rememberMe, setRememberMe] = import_react.useState(true);
	const [busy, setBusy] = import_react.useState(false);
	const [error, setError] = import_react.useState("");
	const [infoMsg, setInfoMsg] = import_react.useState("");
	const strength = checkPasswordStrength(password);
	async function handleSubmit(e) {
		e.preventDefault();
		setError("");
		setInfoMsg("");
		if (mode === "register") {
			if (password !== confirmPassword) {
				setError("Passwords do not match.");
				return;
			}
			if (password.length < 8) {
				setError("Password must be at least 8 characters long.");
				return;
			}
		}
		setBusy(true);
		try {
			if (mode === "forgot") {
				const res = await fetchWithTimeout("/api/auth/forgot-password", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ email })
				});
				const json = await parseApiJson(res);
				if (!res.ok) throw new Error(json.error || "Request failed.");
				setInfoMsg(json.message || "Recovery request received.");
				return;
			}
			const res = await fetchWithTimeout(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					"X-Requested-With": "ORIFLAME-Store"
				},
				body: JSON.stringify(mode === "login" ? {
					identifier,
					password,
					rememberMe
				} : {
					name,
					email,
					phone,
					city,
					password
				})
			});
			const json = await parseApiJson(res);
			if (!res.ok) throw new Error(json.error || "Authentication failed.");
			onAuthenticated(json.customer);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Something went wrong.");
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ import_jsx_runtime.jsx("section", {
		className: "mx-auto max-w-md px-5 py-12 md:py-16",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "rounded-2xl border border-[#F0CFD8] bg-white p-7 md:p-9 shadow-sm",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "text-center mb-6",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "font-serif text-2xl tracking-[0.18em] text-[#4A1525] uppercase",
						children: "ORIFLAME"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "mt-1 text-xs uppercase tracking-[0.14em] text-[#B76E79]",
						children: mode === "login" ? "Customer Sign In" : mode === "register" ? "Create Account" : "Password Recovery"
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleSubmit,
					className: "space-y-3.5 text-sm",
					children: [
						mode === "register" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								required: true,
								value: name,
								onChange: (e) => setName(e.target.value),
								placeholder: "Full Name *",
								className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								required: true,
								value: phone,
								onChange: (e) => setPhone(e.target.value),
								placeholder: "Mobile Number (0300-1234567) *",
								className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								required: true,
								type: "email",
								value: email,
								onChange: (e) => setEmail(e.target.value),
								placeholder: "Email Address *",
								className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								value: city,
								onChange: (e) => setCity(e.target.value),
								placeholder: "City (Optional)",
								className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
							})
						] }),
						mode === "login" && /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							required: true,
							value: identifier,
							onChange: (e) => setIdentifier(e.target.value),
							placeholder: "Email Address or Mobile Number",
							className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
						}),
						mode === "forgot" && /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							required: true,
							type: "email",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "Registered Email Address",
							className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
						}),
						mode !== "forgot" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "relative",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									required: true,
									type: showPass ? "text" : "password",
									value: password,
									onChange: (e) => setPassword(e.target.value),
									placeholder: "Password (min. 8 characters)",
									className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 pr-10 focus:outline-none focus:border-[#B76E79]"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setShowPass((s) => !s),
									className: "absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer",
									"aria-label": "Toggle password visibility",
									children: showPass ? /* @__PURE__ */ import_jsx_runtime.jsx(EyeOff, { className: "h-4 w-4" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Eye, { className: "h-4 w-4" })
								})]
							}),
							mode === "register" && password && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2 text-[11px]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "flex-1 h-1.5 rounded-full bg-[#FAE8EE] overflow-hidden",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: `h-full transition-all ${strength.score <= 1 ? "bg-[#B4234E]" : strength.score <= 3 ? "bg-[#D8A49B]" : "bg-[#014D40]"}`,
										style: { width: `${Math.min(100, strength.score * 20)}%` }
									})
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#8C5B69] font-medium",
									children: strength.label
								})]
							}),
							mode === "register" && /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								required: true,
								type: showPass ? "text" : "password",
								value: confirmPassword,
								onChange: (e) => setConfirmPassword(e.target.value),
								placeholder: "Confirm Password",
								className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 focus:outline-none focus:border-[#B76E79]"
							})
						] }),
						mode === "login" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between text-xs text-[#8C5B69]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
								className: "inline-flex items-center gap-2 cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "checkbox",
									checked: rememberMe,
									onChange: (e) => setRememberMe(e.target.checked)
								}), "Remember me"]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onChangeMode("forgot"),
								className: "text-[#9E4A5C] hover:underline cursor-pointer",
								children: "Forgot Password?"
							})]
						}),
						error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#B4234E]",
							children: error
						}),
						infoMsg && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "rounded-lg border border-[#CDE6DC] bg-[#F4FBF8] p-3 text-xs text-[#014D40] space-y-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", { children: infoMsg }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: onOpenSupport,
								className: "underline font-medium cursor-pointer",
								children: "Contact Customer Support →"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "submit",
							disabled: busy,
							className: "w-full rounded-lg bg-[#4A1525] py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer disabled:opacity-60",
							children: busy ? "Please wait..." : mode === "login" ? "Sign In" : mode === "register" ? "Create Account" : "Request Recovery"
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "mt-5 space-y-2.5 text-center text-xs text-[#8C5B69]",
					children: [
						mode === "login" && /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
							"New to ORIFLAME?",
							" ",
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onChangeMode("register"),
								className: "text-[#9E4A5C] font-medium hover:underline cursor-pointer",
								children: "Create Account"
							})
						] }),
						mode === "register" && /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
							"Already have an account?",
							" ",
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onChangeMode("login"),
								className: "text-[#9E4A5C] font-medium hover:underline cursor-pointer",
								children: "Sign In"
							})
						] }),
						mode === "forgot" && /* @__PURE__ */ import_jsx_runtime.jsxs("p", { children: [
							"Remember your password?",
							" ",
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onChangeMode("login"),
								className: "text-[#9E4A5C] font-medium hover:underline cursor-pointer",
								children: "Back to Sign In"
							})
						] }),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "border-t border-[#F0CFD8] pt-3",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: onContinueGuest,
								className: "text-[#4A1525] hover:underline cursor-pointer",
								children: "Continue Shopping as Guest →"
							})
						})
					]
				})
			]
		})
	});
}
function CustomerDashboardPage({ initialTab = "overview", products, wishlistIds, onToggleWishlist, onAddToBag, onReorder, onTrackOrder, onOpenSupport, onCustomerUpdated, onLoggedOut, onBack }) {
	const [tab, setTab] = import_react.useState(initialTab);
	const [customer, setCustomer] = import_react.useState(null);
	const [orders, setOrders] = import_react.useState([]);
	const [tickets, setTickets] = import_react.useState([]);
	const [stats, setStats] = import_react.useState(null);
	const [loading, setLoading] = import_react.useState(true);
	const [loadError, setLoadError] = import_react.useState("");
	const [selectedOrder, setSelectedOrder] = import_react.useState(null);
	const [orderPage, setOrderPage] = import_react.useState(1);
	const ORDERS_PER_PAGE = 6;
	const [msg, setMsg] = import_react.useState("");
	const [pName, setPName] = import_react.useState("");
	const [pPhone, setPPhone] = import_react.useState("");
	const [pCity, setPCity] = import_react.useState("");
	const [newAddr, setNewAddr] = import_react.useState({
		label: "Home",
		province: "Punjab",
		city: "",
		address: "",
		landmark: "",
		postalCode: ""
	});
	const [currPass, setCurrPass] = import_react.useState("");
	const [newPass, setNewPass] = import_react.useState("");
	const [confirmPass, setConfirmPass] = import_react.useState("");
	const [showPass, setShowPass] = import_react.useState(false);
	const [activeTicketId, setActiveTicketId] = import_react.useState(null);
	const [replyText, setReplyText] = import_react.useState("");
	const onCustomerUpdatedRef = import_react.useRef(onCustomerUpdated);
	const onLoggedOutRef = import_react.useRef(onLoggedOut);
	const inFlightRef = import_react.useRef(false);
	const mountedRef = import_react.useRef(true);
	const flashTimerRef = import_react.useRef(null);
	const activeAbortRef = import_react.useRef(null);
	import_react.useEffect(() => {
		onCustomerUpdatedRef.current = onCustomerUpdated;
	}, [onCustomerUpdated]);
	import_react.useEffect(() => {
		onLoggedOutRef.current = onLoggedOut;
	}, [onLoggedOut]);
	import_react.useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			activeAbortRef.current?.abort();
			if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
		};
	}, []);
	const flash = import_react.useCallback((text) => {
		setMsg(text);
		if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
		flashTimerRef.current = window.setTimeout(() => {
			if (mountedRef.current) setMsg("");
		}, 3e3);
	}, []);
	const loadAccount = import_react.useCallback(async (force = false) => {
		if (inFlightRef.current && !force) return;
		activeAbortRef.current?.abort();
		const controller = new AbortController();
		activeAbortRef.current = controller;
		inFlightRef.current = true;
		setLoading(true);
		setLoadError("");
		try {
			const res = await fetchWithTimeout("/api/auth/me", {
				credentials: "include",
				signal: controller.signal
			}, 1e4);
			if (!mountedRef.current) return;
			if (res.status === 401) {
				onLoggedOutRef.current();
				return;
			}
			if (!res.ok) {
				const errJson = await parseApiJson(res).catch(() => ({}));
				throw new Error(errJson.error || "Could not load your account right now.");
			}
			const data = await parseApiJson(res);
			if (!mountedRef.current) return;
			setCustomer(data.customer);
			setOrders(data.orders || []);
			setTickets(data.tickets || []);
			setStats(data.stats || null);
			setPName(data.customer.name || "");
			setPPhone(data.customer.phone || "");
			setPCity(data.customer.city || "");
			onCustomerUpdatedRef.current(data.customer);
		} catch (err) {
			if (!mountedRef.current) return;
			if (err instanceof Error && err.name === "AbortError") return;
			setLoadError(err instanceof Error ? err.message : "Unable to load dashboard. Please try again.");
		} finally {
			inFlightRef.current = false;
			if (mountedRef.current) setLoading(false);
		}
	}, []);
	import_react.useEffect(() => {
		loadAccount();
	}, [loadAccount]);
	import_react.useEffect(() => {
		setTab(initialTab);
	}, [initialTab]);
	async function saveProfile(e) {
		e.preventDefault();
		try {
			const res = await fetch("/api/auth/profile", {
				method: "PUT",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					"X-Requested-With": "ORIFLAME-Store"
				},
				body: JSON.stringify({
					name: pName,
					phone: pPhone,
					city: pCity
				})
			});
			const json = await parseApiJson(res);
			if (!res.ok) {
				flash(json.error || "Could not update profile.");
				return;
			}
			setCustomer(json.customer);
			onCustomerUpdated(json.customer);
			flash("Profile updated successfully.");
		} catch (err) {
			flash(err instanceof Error ? err.message : "Could not update profile.");
		}
	}
	async function saveAddresses(next) {
		try {
			const res = await fetch("/api/auth/profile", {
				method: "PUT",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					"X-Requested-With": "ORIFLAME-Store"
				},
				body: JSON.stringify({ addresses: next })
			});
			const json = await parseApiJson(res);
			if (res.ok) {
				setCustomer(json.customer);
				onCustomerUpdated(json.customer);
				flash("Saved addresses updated.");
			} else flash(json.error || "Could not update addresses.");
		} catch (err) {
			flash(err instanceof Error ? err.message : "Could not update addresses.");
		}
	}
	async function handleCancelOrder(orderId) {
		try {
			const res = await fetch(`/api/auth/orders/${orderId}/cancel`, {
				method: "POST",
				credentials: "include",
				headers: { "X-Requested-With": "ORIFLAME-Store" }
			});
			const json = await parseApiJson(res);
			if (!res.ok) {
				flash(json.error || "Could not cancel order.");
				return;
			}
			flash("Pending order cancelled.");
			setSelectedOrder(json.order);
			await loadAccount();
		} catch (err) {
			flash(err instanceof Error ? err.message : "Could not cancel order.");
		}
	}
	async function handleChangePassword(e) {
		e.preventDefault();
		if (newPass !== confirmPass) {
			flash("New passwords do not match.");
			return;
		}
		try {
			const res = await fetch("/api/auth/change-password", {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					"X-Requested-With": "ORIFLAME-Store"
				},
				body: JSON.stringify({
					currentPassword: currPass,
					newPassword: newPass
				})
			});
			const json = await parseApiJson(res);
			if (!res.ok) {
				flash(json.error || "Could not update password.");
				return;
			}
			setCurrPass("");
			setNewPass("");
			setConfirmPass("");
			flash("Password changed successfully.");
		} catch (err) {
			flash(err instanceof Error ? err.message : "Could not update password.");
		}
	}
	async function handleReplyTicket(ticketId) {
		if (!replyText.trim()) return;
		if ((await fetch(`/api/auth/tickets/${ticketId}/reply`, {
			method: "POST",
			credentials: "include",
			headers: {
				"Content-Type": "application/json",
				"X-Requested-With": "ORIFLAME-Store"
			},
			body: JSON.stringify({ message: replyText.trim() })
		})).ok) {
			setReplyText("");
			await loadAccount();
			flash("Reply sent to Customer Support.");
		}
	}
	async function handleLogout() {
		await fetch("/api/auth/logout", {
			method: "POST",
			credentials: "include",
			headers: { "X-Requested-With": "ORIFLAME-Store" }
		});
		onLoggedOut();
	}
	if (loading) return /* @__PURE__ */ import_jsx_runtime.jsx("section", {
		className: "mx-auto max-w-6xl px-5 py-16 text-center text-sm text-[#8C5B69]",
		children: "Loading your personal dashboard..."
	});
	if (loadError || !customer) return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "mx-auto max-w-md px-5 py-16 text-center space-y-4",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "font-serif text-2xl text-[#4A1525]",
				children: "Dashboard Unavailable"
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "text-sm text-[#8C5B69]",
				children: loadError || "Unable to load your account information."
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex justify-center gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: () => loadAccount(true),
					className: "rounded-lg bg-[#4A1525] px-5 py-2.5 text-xs uppercase tracking-[0.1em] text-white cursor-pointer",
					children: "Try Again"
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onBack,
					className: "rounded-lg border border-[#F0CFD8] px-5 py-2.5 text-xs uppercase tracking-[0.1em] text-[#4A1525] cursor-pointer",
					children: "Back to Store"
				})]
			})
		]
	});
	const wishProducts = products.filter((p) => wishlistIds.includes(p.id) || customer.wishlist?.includes(p.id));
	const nav = [
		{
			id: "overview",
			label: "Dashboard",
			icon: LayoutDashboard
		},
		{
			id: "orders",
			label: "My Orders",
			icon: Package
		},
		{
			id: "profile",
			label: "My Profile",
			icon: User
		},
		{
			id: "addresses",
			label: "Saved Addresses",
			icon: MapPin
		},
		{
			id: "wishlist",
			label: "My Wishlist",
			icon: Heart
		},
		{
			id: "tickets",
			label: "Support Tickets",
			icon: Headphones
		},
		{
			id: "password",
			label: "Change Password",
			icon: Lock
		}
	];
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "mx-auto max-w-6xl px-5 py-8 md:py-12 space-y-6",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-wrap items-center justify-between gap-4",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onBack,
						className: "inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[#8C5B69] hover:text-[#4A1525] cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "h-3.5 w-3.5" }), "Continue Shopping"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("h1", {
						className: "mt-2 font-serif text-3xl text-[#4A1525]",
						children: ["Welcome, ", customer.name]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
						className: "text-xs text-[#8C5B69]",
						children: [
							customer.email,
							" ",
							customer.phone ? `· ${customer.phone}` : ""
						]
					})
				] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onTrackOrder("", ""),
							className: "inline-flex items-center gap-1.5 rounded-lg border border-[#014D40]/30 bg-[#F4FBF8] px-4 py-2 text-xs font-medium text-[#014D40] hover:bg-[#E2F5ED] cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(PackageSearch, { className: "h-3.5 w-3.5" }), "Track My Order"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onOpenSupport(),
							className: "inline-flex items-center gap-1.5 rounded-lg border border-[#F0CFD8] bg-white px-4 py-2 text-xs text-[#4A1525] hover:bg-[#FFF5F7] cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Headphones, { className: "h-3.5 w-3.5 text-[#B76E79]" }), "Customer Support"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: handleLogout,
							className: "inline-flex items-center gap-1.5 rounded-lg bg-[#4A1525] px-4 py-2 text-xs text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(LogOut, { className: "h-3.5 w-3.5" }), "Sign Out"]
						})
					]
				})]
			}),
			msg && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "rounded-xl border border-[#CDE6DC] bg-[#F4FBF8] px-4 py-2.5 text-xs font-medium text-[#014D40]",
				children: msg
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("aside", {
					className: "lg:col-span-3 rounded-2xl border border-[#F0CFD8] bg-white p-3 space-y-1",
					children: nav.map((item) => {
						const Icon = item.icon;
						const active = tab === item.id;
						return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => {
								setTab(item.id);
								setSelectedOrder(null);
							},
							className: `w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${active ? "bg-[#4A1525] text-[#FFF5F7]" : "text-[#4A1525] hover:bg-[#FFF5F7]"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: item.label })]
						}, item.id);
					})
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "lg:col-span-9 space-y-6",
					children: [
						tab === "overview" && stats && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-3.5",
							children: [
								["Total Orders", stats.totalOrders],
								["Pending", stats.pendingOrders],
								["Processing", stats.processingOrders],
								["Shipped", stats.shippedOrders],
								["Delivered", stats.deliveredOrders],
								["Cancelled", stats.cancelledOrders],
								["Total Spending", formatPKR(stats.totalSpending)],
								["Wishlist Items", wishProducts.length]
							].map(([label, val]) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "rounded-xl border border-[#F0CFD8] bg-white p-4",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[10px] uppercase tracking-[0.08em] text-[#8C5B69]",
									children: label
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "mt-1.5 font-serif text-xl tabular-nums text-[#4A1525]",
									children: val
								})]
							}, String(label)))
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "rounded-2xl border border-[#F0CFD8] bg-white p-6",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between mb-4",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "font-serif text-xl text-[#4A1525]",
									children: "Recent Orders"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setTab("orders"),
									className: "text-xs text-[#9E4A5C] hover:underline cursor-pointer",
									children: "View All →"
								})]
							}), orders.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm text-[#8C5B69]",
								children: "No orders yet. Explore our collection and enjoy fast nationwide delivery."
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "divide-y divide-[#F6E4E9]",
								children: orders.slice(0, 5).map((o) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex flex-wrap items-center justify-between gap-2 py-3 text-sm",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "font-mono font-semibold text-[#4A1525]",
										children: o.trackingId || o.orderNumber
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-xs text-[#8C5B69]",
										children: [
											new Date(o.createdAt).toLocaleDateString(),
											" · ",
											o.items.length,
											" item(s)"
										]
									})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-3",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-xs text-[#9E4A5C]",
												children: o.orderStatus
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "font-medium tabular-nums",
												children: formatPKR(o.totalAmount)
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => onTrackOrder(o.trackingId || o.orderNumber, o.trackingToken),
												className: "text-xs text-[#014D40] hover:underline cursor-pointer",
												children: "Track"
											})
										]
									})]
								}, o.id))
							})]
						})] }),
						tab === "orders" && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "space-y-4",
							children: selectedOrder ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-5",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-wrap items-center justify-between gap-2 border-b border-[#F0CFD8] pb-3",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
											className: "font-serif text-xl text-[#4A1525]",
											children: ["Order ", selectedOrder.trackingId || selectedOrder.orderNumber]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-xs text-[#8C5B69]",
											children: ["Placed ", new Date(selectedOrder.createdAt).toLocaleString()]
										})] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setSelectedOrder(null),
											className: "text-xs text-[#8C5B69] hover:text-[#4A1525] cursor-pointer",
											children: "← All Orders"
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx(OrderTimeline, { order: {
										...selectedOrder,
										trackingId: selectedOrder.trackingId || selectedOrder.orderNumber,
										statusHistory: selectedOrder.statusHistory || []
									} }),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-wrap gap-2 border-t border-[#F0CFD8] pt-4",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												onClick: () => onReorder(selectedOrder),
												className: "inline-flex items-center gap-1.5 rounded-lg bg-[#4A1525] px-4 py-2 text-xs text-white cursor-pointer",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "h-3.5 w-3.5" }), " Reorder Items"]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												onClick: () => window.print(),
												className: "inline-flex items-center gap-1.5 rounded-lg border border-[#F0CFD8] px-4 py-2 text-xs text-[#4A1525] cursor-pointer",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(Printer, { className: "h-3.5 w-3.5" }), " Download Invoice"]
											}),
											selectedOrder.orderStatus === "Pending" && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => handleCancelOrder(selectedOrder.id),
												className: "rounded-lg border border-[#B4234E] px-4 py-2 text-xs text-[#B4234E] cursor-pointer",
												children: "Cancel Order"
											})
										]
									})
								]
							}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
									className: "font-serif text-xl text-[#4A1525]",
									children: [
										"My Orders (",
										orders.length,
										")"
									]
								}), orders.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm text-[#8C5B69]",
									children: "You haven't placed any orders yet."
								}) : (() => {
									const totalPages = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));
									const safePage = Math.min(orderPage, totalPages);
									const pageOrders = orders.slice((safePage - 1) * ORDERS_PER_PAGE, safePage * ORDERS_PER_PAGE);
									return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "space-y-3",
										children: pageOrders.map((o) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "rounded-xl border border-[#F0CFD8] bg-[#FFF5F7]/50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "font-mono font-semibold text-[#4A1525]",
												children: o.trackingId || o.orderNumber
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
												className: "text-xs text-[#8C5B69]",
												children: [
													new Date(o.createdAt).toLocaleDateString(),
													" · ",
													o.paymentMethod,
													" (",
													o.paymentStatus,
													")"
												]
											})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-xs text-[#9E4A5C]",
														children: o.orderStatus
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "font-semibold tabular-nums",
														children: formatPKR(o.totalAmount)
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("button", {
														type: "button",
														onClick: () => setSelectedOrder(o),
														className: "rounded-lg border border-[#F0CFD8] bg-white px-3 py-1 text-xs cursor-pointer",
														children: "Details"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
														type: "button",
														onClick: () => onTrackOrder(o.trackingId || o.orderNumber, o.trackingToken),
														className: "inline-flex items-center gap-1 rounded-lg bg-[#014D40] px-3 py-1 text-xs text-white cursor-pointer",
														children: [/* @__PURE__ */ import_jsx_runtime.jsx(PackageSearch, { className: "h-3 w-3" }), " Track"]
													})
												]
											})]
										}, o.id))
									}), totalPages > 1 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center justify-between pt-2 border-t border-[#F6E4E9] text-xs text-[#8C5B69]",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
											"Page ",
											safePage,
											" of ",
											totalPages
										] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex gap-2",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												disabled: safePage <= 1,
												onClick: () => setOrderPage((p) => Math.max(1, p - 1)),
												className: "rounded-lg border border-[#F0CFD8] px-3 py-1 text-[#4A1525] disabled:opacity-40 cursor-pointer",
												children: "Previous"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												disabled: safePage >= totalPages,
												onClick: () => setOrderPage((p) => Math.min(totalPages, p + 1)),
												className: "rounded-lg border border-[#F0CFD8] px-3 py-1 text-[#4A1525] disabled:opacity-40 cursor-pointer",
												children: "Next"
											})]
										})]
									})] });
								})()]
							})
						}),
						tab === "profile" && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							onSubmit: saveProfile,
							className: "rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4 max-w-lg text-sm",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "font-serif text-xl text-[#4A1525]",
									children: "My Profile"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									required: true,
									value: pName,
									onChange: (e) => setPName(e.target.value),
									placeholder: "Full Name",
									className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									disabled: true,
									value: customer.email,
									className: "w-full rounded-lg border border-[#F0CFD8] bg-[#FFF5F7] px-3.5 py-2.5 text-[#8C5B69]"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									value: pPhone,
									onChange: (e) => setPPhone(e.target.value),
									placeholder: "Mobile Number",
									className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									value: pCity,
									onChange: (e) => setPCity(e.target.value),
									placeholder: "City",
									className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "submit",
									className: "rounded-lg bg-[#4A1525] px-6 py-2.5 text-xs uppercase tracking-[0.1em] text-white cursor-pointer",
									children: "Save Profile"
								})
							]
						}),
						tab === "addresses" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-5 text-sm",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "font-serif text-xl text-[#4A1525]",
									children: "Saved Delivery Addresses"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-1 md:grid-cols-2 gap-3",
									children: (customer.addresses || []).map((a) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "rounded-xl border border-[#F0CFD8] bg-[#FFF5F7]/60 p-4 space-y-1",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex justify-between",
												children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "font-medium text-[#4A1525]",
													children: [
														a.label,
														" ",
														a.isDefault ? "· Default" : ""
													]
												}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
													type: "button",
													onClick: () => saveAddresses(customer.addresses.filter((x) => x.id !== a.id)),
													className: "text-[#B4234E] cursor-pointer",
													"aria-label": "Remove address",
													children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "h-3.5 w-3.5" })
												})]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "text-xs text-[#6B3C49]",
												children: a.address
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
												className: "text-xs text-[#8C5B69]",
												children: [
													a.city,
													", ",
													a.province
												]
											})
										]
									}, a.id))
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
									onSubmit: (e) => {
										e.preventDefault();
										if (!newAddr.city || !newAddr.address) return;
										const entry = {
											id: `addr-${Date.now()}`,
											label: newAddr.label || "Home",
											province: newAddr.province || "Punjab",
											city: newAddr.city,
											address: newAddr.address,
											landmark: newAddr.landmark,
											postalCode: newAddr.postalCode,
											isDefault: (customer.addresses || []).length === 0
										};
										saveAddresses([...customer.addresses || [], entry]);
										setNewAddr({
											label: "Home",
											province: "Punjab",
											city: "",
											address: "",
											landmark: "",
											postalCode: ""
										});
									},
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#F0CFD8] pt-4",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											value: newAddr.label || "",
											onChange: (e) => setNewAddr({
												...newAddr,
												label: e.target.value
											}),
											placeholder: "Label (Home / Office)",
											className: "rounded-lg border border-[#F0CFD8] px-3 py-2"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("select", {
											value: newAddr.province || "Punjab",
											onChange: (e) => setNewAddr({
												...newAddr,
												province: e.target.value
											}),
											className: "rounded-lg border border-[#F0CFD8] px-3 py-2",
											children: PAKISTAN_PROVINCES.map((p) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
												value: p,
												children: p
											}, p))
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											required: true,
											value: newAddr.city || "",
											onChange: (e) => setNewAddr({
												...newAddr,
												city: e.target.value
											}),
											placeholder: "City *",
											className: "rounded-lg border border-[#F0CFD8] px-3 py-2"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											required: true,
											value: newAddr.address || "",
											onChange: (e) => setNewAddr({
												...newAddr,
												address: e.target.value
											}),
											placeholder: "Street Address *",
											className: "rounded-lg border border-[#F0CFD8] px-3 py-2"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "submit",
											className: "sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#9E4A5C] py-2.5 text-xs uppercase text-white cursor-pointer",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "h-3.5 w-3.5" }), " Add Delivery Address"]
										})
									]
								})
							]
						}),
						tab === "wishlist" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
								className: "font-serif text-xl text-[#4A1525]",
								children: [
									"My Wishlist (",
									wishProducts.length,
									")"
								]
							}), wishProducts.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm text-[#8C5B69]",
								children: "No saved products yet."
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4",
								children: wishProducts.map((p) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-[#F0CFD8] p-3 flex flex-col gap-2",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("img", {
											src: p.image || "/src/assets/images/product_lumen_serum_1798095319655.jpg",
											alt: p.name,
											loading: "lazy",
											decoding: "async",
											className: "aspect-square w-full rounded-lg object-cover bg-[#FFF5F7]"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-sm font-medium text-[#4A1525] truncate",
											children: p.name
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs font-semibold text-[#9E4A5C]",
											children: formatPKR(getEffectivePrice(p))
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex gap-2 mt-auto",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												onClick: () => onAddToBag(p),
												className: "flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#4A1525] py-1.5 text-[11px] text-white cursor-pointer",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(ShoppingBag, { className: "h-3 w-3" }), " Add"]
											}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => onToggleWishlist(p.id),
												className: "rounded-lg border border-[#F0CFD8] px-2.5 text-[#B4234E] cursor-pointer",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "h-3.5 w-3.5" })
											})]
										})
									]
								}, p.id))
							})]
						}),
						tab === "tickets" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
									className: "font-serif text-xl text-[#4A1525]",
									children: [
										"My Support Tickets (",
										tickets.length,
										")"
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => onOpenSupport(),
									className: "rounded-lg bg-[#4A1525] px-4 py-2 text-xs text-white cursor-pointer",
									children: "New Ticket"
								})]
							}), tickets.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm text-[#8C5B69]",
								children: "No support requests yet."
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "space-y-3",
								children: tickets.map((t) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-xl border border-[#F0CFD8] p-4 space-y-2 text-sm",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-wrap justify-between gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => setActiveTicketId(activeTicketId === t.id ? null : t.id),
											className: "text-left font-medium text-[#4A1525] cursor-pointer",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "font-mono text-xs text-[#9E4A5C] mr-2",
												children: t.ticketNumber
											}), t.subject]
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-xs text-[#9E4A5C]",
											children: t.status
										})]
									}), activeTicketId === t.id && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-2 pt-2 border-t border-[#F6E4E9] text-xs",
										children: [t.messages.map((m) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: `rounded-lg p-2.5 ${m.senderRole === "admin" ? "bg-[#F4FBF8] border border-[#CDE6DC]" : "bg-[#FFF5F7]"}`,
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "font-semibold text-[#4A1525]",
												children: m.senderName
											}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "mt-0.5 text-[#6B3C49]",
												children: m.body
											})]
										}, m.id)), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex gap-2",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												value: replyText,
												onChange: (e) => setReplyText(e.target.value),
												placeholder: "Write a reply...",
												className: "flex-1 rounded-lg border border-[#F0CFD8] px-3 py-1.5"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => handleReplyTicket(t.id),
												className: "rounded-lg bg-[#4A1525] px-3 text-white cursor-pointer",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Send, { className: "h-3.5 w-3.5" })
											})]
										})]
									})]
								}, t.id))
							})]
						}),
						tab === "password" && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							onSubmit: handleChangePassword,
							className: "rounded-2xl border border-[#F0CFD8] bg-white p-6 space-y-4 max-w-md text-sm",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "font-serif text-xl text-[#4A1525]",
									children: "Change Password"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "relative",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										required: true,
										type: showPass ? "text" : "password",
										value: currPass,
										onChange: (e) => setCurrPass(e.target.value),
										placeholder: "Current password",
										className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5 pr-10"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setShowPass((s) => !s),
										className: "absolute right-3 top-2.5 text-[#8C5B69] cursor-pointer",
										children: showPass ? /* @__PURE__ */ import_jsx_runtime.jsx(EyeOff, { className: "h-4 w-4" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Eye, { className: "h-4 w-4" })
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									required: true,
									type: showPass ? "text" : "password",
									value: newPass,
									onChange: (e) => setNewPass(e.target.value),
									placeholder: "New password (min. 8 characters)",
									className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									required: true,
									type: showPass ? "text" : "password",
									value: confirmPass,
									onChange: (e) => setConfirmPass(e.target.value),
									placeholder: "Confirm new password",
									className: "w-full rounded-lg border border-[#F0CFD8] px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "submit",
									className: "rounded-lg bg-[#4A1525] px-6 py-2.5 text-xs uppercase text-white cursor-pointer",
									children: "Update Password"
								})
							]
						})
					]
				})]
			})
		]
	});
}
export { CustomerAuthPage, CustomerDashboardPage };
