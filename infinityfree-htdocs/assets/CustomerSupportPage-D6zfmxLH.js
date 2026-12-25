import { O as Headphones, j as require_react, p as parseApiJson, r as require_jsx_runtime } from "./index-DqCrDXjC.js";
import { t as ArrowLeft } from "./arrow-left-N1OpTqnJ.js";
import { n as CircleCheck, t as Copy } from "./copy-B4LAJbI7.js";
import { t as Send } from "./send-_GqZwytT.js";
// src/components/CustomerSupportPage.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function CustomerSupportPage({ currentCustomer, initialSubject = "", onBack, onOpenPortalTickets }) {
	const [name, setName] = import_react.useState(currentCustomer?.name || "");
	const [email, setEmail] = import_react.useState(currentCustomer?.email || "");
	const [phone, setPhone] = import_react.useState(currentCustomer?.phone || "");
	const [orderRef, setOrderRef] = import_react.useState("");
	const [subject, setSubject] = import_react.useState(initialSubject);
	const [message, setMessage] = import_react.useState("");
	const [busy, setBusy] = import_react.useState(false);
	const [error, setError] = import_react.useState("");
	const [createdTicket, setCreatedTicket] = import_react.useState(null);
	const [copied, setCopied] = import_react.useState("");
	const [lookupNumber, setLookupNumber] = import_react.useState("");
	const [lookupToken, setLookupToken] = import_react.useState("");
	const [lookupBusy, setLookupBusy] = import_react.useState(false);
	const [lookupError, setLookupError] = import_react.useState("");
	const [foundTicket, setFoundTicket] = import_react.useState(null);
	const [replyText, setReplyText] = import_react.useState("");
	async function handleSubmitTicket(e) {
		e.preventDefault();
		setError("");
		setBusy(true);
		try {
			const res = await fetch("/api/support/tickets", {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					"X-Requested-With": "ORIFLAME-Store"
				},
				body: JSON.stringify({
					name,
					email,
					phone,
					orderRef,
					subject: subject || "General Support",
					message
				})
			});
			const json = await parseApiJson(res);
			if (!res.ok) throw new Error(json.error || "Could not submit request.");
			setCreatedTicket(json.ticket);
			setMessage("");
			setSubject("");
			setOrderRef("");
		} catch (err) {
			setError(err instanceof Error ? err.message : "Submission error.");
		} finally {
			setBusy(false);
		}
	}
	async function handleLookup(e) {
		e.preventDefault();
		setLookupError("");
		setFoundTicket(null);
		setLookupBusy(true);
		try {
			const qs = new URLSearchParams({
				ticketNumber: lookupNumber.trim(),
				token: lookupToken.trim()
			});
			const res = await fetch(`/api/support/tickets/lookup?${qs.toString()}`);
			const json = await parseApiJson(res);
			if (!res.ok) throw new Error(json.error || "Ticket not found.");
			setFoundTicket(json.ticket);
		} catch (err) {
			setLookupError(err instanceof Error ? err.message : "Lookup failed.");
		} finally {
			setLookupBusy(false);
		}
	}
	async function handleGuestReply(e) {
		e.preventDefault();
		if (!foundTicket || !replyText.trim()) return;
		try {
			const res = await fetch("/api/support/tickets/reply", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					ticketNumber: foundTicket.ticketNumber,
					token: lookupToken.trim(),
					message: replyText.trim()
				})
			});
			const json = await parseApiJson(res);
			if (res.ok && json.ticket) {
				setFoundTicket(json.ticket);
				setReplyText("");
			} else setLookupError(json.error || "Could not send reply.");
		} catch (err) {
			setLookupError(err instanceof Error ? err.message : "Could not send reply.");
		}
	}
	const copy = (text, label) => {
		navigator.clipboard?.writeText(text).then(() => {
			setCopied(label);
			setTimeout(() => setCopied(""), 2e3);
		}).catch(() => {});
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		className: "mx-auto max-w-5xl px-5 py-10 md:py-14 space-y-8",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
			type: "button",
			onClick: onBack,
			className: "inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[#8C5B69] hover:text-[#4A1525] cursor-pointer",
			children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "h-3.5 w-3.5" }), "Back to Storefront"]
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "lg:col-span-7 rounded-2xl border border-[#F0CFD8] bg-white p-6 md:p-8 shadow-sm",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-3 mb-5",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "flex h-10 w-10 items-center justify-center rounded-full bg-[#FAE8EE] text-[#9E4A5C]",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Headphones, { className: "h-5 w-5" })
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
						className: "font-serif text-2xl text-[#4A1525]",
						children: "Customer Support"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs text-[#8C5B69]",
						children: "Submit an enquiry anytime — no login required. Replies appear inside your ticket."
					})] })]
				}), createdTicket ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "space-y-4 rounded-xl border border-[#CDE6DC] bg-[#F4FBF8] p-5 text-sm",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-2 text-[#014D40]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleCheck, { className: "h-5 w-5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "font-semibold",
								children: "Support Ticket Created!"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#4A5E56]",
							children: "Save both references below to view our team's reply securely anytime."
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "rounded-lg bg-white border border-[#CDE6DC] p-3 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "block text-[#8C5B69] uppercase",
									children: "Ticket ID"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-mono font-semibold text-[#4A1525]",
									children: createdTicket.ticketNumber
								})] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => copy(createdTicket.ticketNumber, "Ticket ID copied"),
									className: "text-[#014D40] cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Copy, { className: "h-4 w-4" })
								})]
							}), createdTicket.accessToken && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "rounded-lg bg-white border border-[#CDE6DC] p-3 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "block text-[#8C5B69] uppercase",
										children: "Access Token"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "font-mono text-[11px] truncate block text-[#4A1525]",
										children: createdTicket.accessToken
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => copy(createdTicket.accessToken, "Access token copied"),
									className: "text-[#014D40] shrink-0 cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Copy, { className: "h-4 w-4" })
								})]
							})]
						}),
						copied && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#014D40] font-medium",
							children: copied
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex flex-wrap gap-2 pt-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => {
										setLookupNumber(createdTicket.ticketNumber);
										setLookupToken(createdTicket.accessToken || "");
										setCreatedTicket(null);
									},
									className: "rounded-lg bg-[#014D40] px-4 py-2 text-xs uppercase text-white cursor-pointer",
									children: "Open Ticket"
								}),
								currentCustomer && onOpenPortalTickets && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: onOpenPortalTickets,
									className: "rounded-lg border border-[#014D40] px-4 py-2 text-xs uppercase text-[#014D40] cursor-pointer",
									children: "View My Tickets"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setCreatedTicket(null),
									className: "rounded-lg border border-[#F0CFD8] px-4 py-2 text-xs text-[#4A1525] cursor-pointer",
									children: "New Enquiry"
								})
							]
						})
					]
				}) : /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleSubmitTicket,
					className: "space-y-3.5 text-sm",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									required: true,
									value: name,
									onChange: (e) => setName(e.target.value),
									placeholder: "Full Name *",
									className: "rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "email",
									value: email,
									onChange: (e) => setEmail(e.target.value),
									placeholder: "Email Address *",
									className: "rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									value: phone,
									onChange: (e) => setPhone(e.target.value),
									placeholder: "Phone Number",
									className: "rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									value: orderRef,
									onChange: (e) => setOrderRef(e.target.value),
									placeholder: "Order / Tracking ID (Optional)",
									className: "rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 font-mono uppercase"
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							required: true,
							value: subject,
							onChange: (e) => setSubject(e.target.value),
							placeholder: "Subject *",
							className: "w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
							required: true,
							rows: 4,
							value: message,
							onChange: (e) => setMessage(e.target.value),
							placeholder: "How can we help you today?",
							className: "w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5"
						}),
						error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#B4234E]",
							children: error
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "submit",
							disabled: busy,
							className: "w-full rounded-lg bg-[#4A1525] py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer disabled:opacity-60",
							children: busy ? "Submitting..." : "Submit Support Request"
						})
					]
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "lg:col-span-5 rounded-2xl border border-[#F0CFD8] bg-[#FFF5F7] p-6 space-y-4",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "font-serif text-xl text-[#4A1525]",
						children: "Check Existing Ticket"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs text-[#8C5B69] mt-0.5",
						children: "Guest customers can securely check replies using their Ticket ID and Access Token."
					})] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
						onSubmit: handleLookup,
						className: "space-y-3 text-sm",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								required: true,
								value: lookupNumber,
								onChange: (e) => setLookupNumber(e.target.value),
								placeholder: "Ticket ID (e.g. SUP-2026-AB12C)",
								className: "w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 font-mono uppercase"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								required: true,
								value: lookupToken,
								onChange: (e) => setLookupToken(e.target.value),
								placeholder: "Private Access Token",
								className: "w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 font-mono text-xs"
							}),
							lookupError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#B4234E]",
								children: lookupError
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "submit",
								disabled: lookupBusy,
								className: "w-full rounded-lg border border-[#9E4A5C] bg-white py-2.5 text-xs font-medium uppercase tracking-[0.1em] text-[#9E4A5C] hover:bg-[#FAE8EE] cursor-pointer",
								children: lookupBusy ? "Checking..." : "View Ticket"
							})
						]
					}),
					currentCustomer && onOpenPortalTickets && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onOpenPortalTickets,
						className: "w-full text-center text-xs text-[#014D40] hover:underline cursor-pointer",
						children: "Signed in? View all my tickets in Customer Dashboard →"
					}),
					foundTicket && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "rounded-xl border border-[#F0CFD8] bg-white p-4 space-y-3 text-xs",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-mono font-semibold text-[#4A1525]",
									children: foundTicket.ticketNumber
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-[#9E4A5C] font-medium",
									children: foundTicket.status
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "font-medium text-[#4A1525]",
								children: foundTicket.subject
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "space-y-2 max-h-60 overflow-y-auto",
								children: foundTicket.messages.map((m) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: `rounded-lg p-2.5 ${m.senderRole === "admin" ? "bg-[#F4FBF8] border border-[#CDE6DC]" : "bg-[#FFF5F7]"}`,
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "font-semibold text-[#4A1525]",
											children: [
												m.senderName,
												" (",
												m.senderRole === "admin" ? "Support Team" : "You",
												")"
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "mt-1 text-[#6B3C49]",
											children: m.body
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "mt-1 text-[10px] text-[#8C5B69]",
											children: new Date(m.createdAt).toLocaleString()
										})
									]
								}, m.id))
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
								onSubmit: handleGuestReply,
								className: "flex gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									value: replyText,
									onChange: (e) => setReplyText(e.target.value),
									placeholder: "Write a reply...",
									className: "flex-1 rounded-lg border border-[#F0CFD8] px-3 py-2 text-xs"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "submit",
									className: "inline-flex items-center justify-center rounded-lg bg-[#4A1525] px-3 text-white cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Send, { className: "h-3.5 w-3.5" })
								})]
							})
						]
					})
				]
			})]
		})]
	});
}
export { CustomerSupportPage };
