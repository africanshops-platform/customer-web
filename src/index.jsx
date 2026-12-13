import "./i18n";
import "./styles/app-base.css";
import "./styles/app-components.css";
import "./styles/app-utilities.css";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import { captureReferralFromSearch } from "./app/shared-components/referral/referralStore";
// import * as serviceWorker from './serviceWorker';
// import reportWebVitals from './reportWebVitals';
/**
 * The root element of the application.
 */
// reg-220: keep a referral code from whatever page the link opened, before anything else runs.
captureReferralFromSearch(window.location.search);

const container = document.getElementById("root");

if (!container) {
  throw new Error("Failed to find the root element");
}

/**
 * The root component of the application.
 */
const root = createRoot(container);
root.render(<App />);
// reportWebVitals();
// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: http://bit.ly/CRA-PWA
// serviceWorker.unregister();
