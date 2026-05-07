import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { HelmetProvider } from "react-helmet-async";
import "@fontsource-variable/inter";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/lora";
import "./index.css";
import App from "./App.jsx";

if (typeof document !== "undefined") {
	document.documentElement.setAttribute("lang", "es");
}

// Register Service Worker for PWA / offline support
if ("serviceWorker" in navigator) {
	window.addEventListener("load", () => {
		navigator.serviceWorker.register("/sw.js").catch(() => {});
	});
}

createRoot(document.getElementById("root")).render(
	<StrictMode>
		<SWRConfig
			value={{
				revalidateOnFocus: false,
				shouldRetryOnError: true,
				errorRetryCount: 3,
				dedupingInterval: 30000,
				errorRetryInterval: 1500,
				onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
					const status = error?.status || error?.response?.status;
					const retriable = status === 503 || status === 508 || !status;

					if (!retriable || retryCount >= 3) {
						return;
					}

					const timeout = Math.min(10000, 1200 * 2 ** retryCount);
					setTimeout(() => revalidate({ retryCount }), timeout);
				},
			}}
		>
			<BrowserRouter>
				<HelmetProvider>
					<App />
				</HelmetProvider>
			</BrowserRouter>
		</SWRConfig>
	</StrictMode>
);
