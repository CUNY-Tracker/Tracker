
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "react-oidc-context";
import "./index.css";
import App from "./App.jsx";

// AWS Cognito configuration
const cognitoAuthConfig = {
  authority:
    "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_0pRCSPATd",
  client_id: "1oebpjnmm9vbk0ieni45fk11fu",
  redirect_uri: window.location.origin + "/",
  response_type: "code",
  scope: "openid email profile",

  // After Cognito finishes logging in, enter Trackers
  onSigninCallback: () => {
    window.history.replaceState({}, document.title, "/");
    window.dispatchEvent(new Event("trackers-login-complete"));
  },
};

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider {...cognitoAuthConfig}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
