import React, { Suspense, lazy } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import ScrollToHash from "@/components/ScrollToHash";
import SznxRadioPlayer from "@/components/SznxRadioPlayer";
import { Toaster } from "@/components/ui/sonner";

// Landing is the hero — kept eager so the first paint is instant.
import Landing from "@/pages/Landing";

// Lazy-loaded routes — code-split per chunk so the 30+ surfaces never
// land in the same bundle. Each chunk only ships when its route mounts.
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const ModulePage = lazy(() => import("@/pages/ModulePage"));
const CastDetail = lazy(() => import("@/pages/CastDetail"));
const Transparency = lazy(() => import("@/pages/Transparency"));
const Help = lazy(() => import("@/pages/Help"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Trial = lazy(() => import("@/pages/Trial"));
const Live = lazy(() => import("@/pages/Live"));
const AdminDispatch = lazy(() => import("@/pages/AdminDispatch"));
const AdminBroadcast = lazy(() => import("@/pages/AdminBroadcast"));
const AdminMagicLinks = lazy(() => import("@/pages/AdminMagicLinks"));
const AdminQR = lazy(() => import("@/pages/AdminQR"));
const AdminFunnel = lazy(() => import("@/pages/AdminFunnel"));
const AdminAnorakDebug = lazy(() => import("@/pages/AdminAnorakDebug"));
const AdminTreasury = lazy(() => import("@/pages/AdminTreasury"));
const EffectProtocol = lazy(() => import("@/pages/EffectProtocol"));
const EarnEngine = lazy(() => import("@/pages/EarnEngine"));
const MuurUniversity = lazy(() => import("@/pages/MuurUniversity"));
const SovereignKindle = lazy(() => import("@/pages/SovereignKindle"));
const ShugWhiteMasterclass = lazy(() => import("@/pages/ShugWhiteMasterclass"));
const ApiPricing = lazy(() => import("@/pages/ApiPricing"));
const SovereignIp = lazy(() => import("@/pages/SovereignIp"));
const SuzerainFeed = lazy(() => import("@/pages/SuzerainFeed"));
const AdminEstateArchive = lazy(() => import("@/pages/AdminEstateArchive"));
const Assets = lazy(() => import("@/pages/Assets"));
const TvGuide = lazy(() => import("@/pages/TvGuide"));
const Cinema = lazy(() => import("@/pages/Cinema"));
const Manifesto = lazy(() => import("@/pages/Manifesto"));
const Cerebro = lazy(() => import("@/pages/Cerebro"));
const CouncilArena = lazy(() => import("@/pages/CouncilArena"));
const AwakeningProtocol = lazy(() => import("@/pages/AwakeningProtocol"));
const Passages = lazy(() => import("@/pages/Passages"));
const HerculesOS = lazy(() => import("@/pages/HerculesOS"));
const Broadcast = lazy(() => import("@/pages/Broadcast"));
const AdmiralsBridge = lazy(() => import("@/pages/AdmiralsBridge"));
const Web6 = lazy(() => import("@/pages/Web6"));

function RouteFallback() {
  return (
    <div
      data-testid="route-fallback"
      className="min-h-screen bg-black text-[#F5C518] flex items-center justify-center"
    >
      <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-[0.3em]">
        <span className="w-2 h-2 rounded-full bg-[#F5C518] animate-pulse" />
        SUMMONING SURFACE...
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <ScrollToHash />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/trial" element={<Trial />} />
              <Route path="/live" element={<Live />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/cast/:id" element={<CastDetail />} />
              <Route path="/transparency" element={<Transparency />} />
              <Route path="/help" element={<Help />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/module/:moduleKey" element={<ModulePage />} />
                <Route path="/admin/dispatch" element={<AdminDispatch />} />
                <Route path="/admin/broadcast" element={<AdminBroadcast />} />
                <Route path="/admin/magic-links" element={<AdminMagicLinks />} />
                <Route path="/admin/qr" element={<AdminQR />} />
                <Route path="/admin/funnel" element={<AdminFunnel />} />
                <Route path="/admin/anorak-debug" element={<AdminAnorakDebug />} />
                <Route path="/admin/treasury" element={<AdminTreasury />} />
                <Route path="/admin/estate-archive" element={<AdminEstateArchive />} />
              </Route>
              <Route path="/tv-guide" element={<TvGuide />} />
              <Route path="/cinema" element={<Cinema />} />
              <Route path="/manifesto" element={<Manifesto />} />
              <Route path="/cerebro" element={<Cerebro />} />
              <Route path="/council-arena" element={<CouncilArena />} />
              <Route path="/awakening-protocol" element={<AwakeningProtocol />} />
              <Route path="/passages" element={<Passages />} />
              <Route path="/effect-protocol" element={<EffectProtocol />} />
              <Route path="/earn-engine" element={<EarnEngine />} />
              <Route path="/muur-university" element={<MuurUniversity />} />
              <Route path="/sovereign-kindle" element={<SovereignKindle />} />
              <Route path="/shug-white-masterclass" element={<ShugWhiteMasterclass />} />
              <Route path="/masterclass" element={<ShugWhiteMasterclass />} />
              <Route path="/api-pricing" element={<ApiPricing />} />
              <Route path="/pricing" element={<ApiPricing />} />
              <Route path="/sovereign-ip" element={<SovereignIp />} />
              <Route path="/ip" element={<SovereignIp />} />
              <Route path="/suzerain-feed" element={<SuzerainFeed />} />
              <Route path="/feed" element={<SuzerainFeed />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/hercules-os" element={<HerculesOS />} />
              <Route path="/broadcast" element={<Broadcast />} />
              <Route path="/admirals-bridge" element={<AdmiralsBridge />} />
              <Route path="/bridge" element={<AdmiralsBridge />} />
              <Route path="/web6" element={<Web6 />} />
              <Route path="/investors" element={<Web6 />} />
            </Routes>
          </Suspense>
          <SznxRadioPlayer />
          <Toaster />
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}
