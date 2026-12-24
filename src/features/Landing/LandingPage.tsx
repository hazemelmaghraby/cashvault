import { Navigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import Loading from "../../components/Loading";

import { usePlatform } from "./platform/usePlatform";

import WebLanding from "./components/Web/WebLanding";
import DesktopLanding from "./components/Desktop/DesktopLanding";
import AndroidLanding from "./components/Android/AndroidLanding";

const LandingPage = () => {
  const { user, loading } = useAuth();
  const platform = usePlatform();

  if (loading) {
    return <Loading />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  switch (platform.runtime) {
    case "electron":
      return <DesktopLanding />;

    case "capacitor":
      if (platform.nativePlatform === "android") {
        return <AndroidLanding />;
      }

      return <div>Unsupported native platform.</div>;

    default:
      return (
        <WebLanding
          device={platform.webDevice}
          platform={platform.webPlatform}
        />
      );
  }
};

export default LandingPage;