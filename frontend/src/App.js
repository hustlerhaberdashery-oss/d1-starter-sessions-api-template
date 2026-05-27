import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import ModulePage from "@/pages/ModulePage";
import CastDetail from "@/pages/CastDetail";
import Transparency from "@/pages/Transparency";
import Help from "@/pages/Help";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import Trial from "@/pages/Trial";
import Live from "@/pages/Live";
import AdminDispatch from "@/pages/AdminDispatch";
import AdminBroadcast from "@/pages/AdminBroadcast";
import AdminMagicLinks from "@/pages/AdminMagicLinks";
import AdminQR from "@/pages/AdminQR";
import AdminFunnel from "@/pages/AdminFunnel";
import AdminAnorakDebug from "@/pages/AdminAnorakDebug";
import AdminTreasury from "@/pages/AdminTreasury";
import EffectProtocol from "@/pages/EffectProtocol";
import EarnEngine from "@/pages/EarnEngine";
import MuurUniversity from "@/pages/MuurUniversity";
import SovereignKindle from "@/pages/SovereignKindle";
import AdminEstateArchive from "@/pages/AdminEstateArchive";
import Assets from "@/pages/Assets";
import TvGuide from "@/pages/TvGuide";
import Cinema from "@/pages/Cinema";
import Manifesto from "@/pages/Manifesto";
import Cerebro from "@/pages/Cerebro";
import CouncilArena from "@/pages/CouncilArena";
import AwakeningProtocol from "@/pages/AwakeningProtocol";
import Passages from "@/pages/Passages";
import ProtectedRoute from "@/components/ProtectedRoute";
import ScrollToHash from "@/components/ScrollToHash";
import SznxRadioPlayer from "@/components/SznxRadioPlayer";
import { Toaster } from "@/components/ui/sonner";

export default function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <ScrollToHash />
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
            <Route path="/assets" element={<Assets />} />
          </Routes>
          <SznxRadioPlayer />
          <Toaster />
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}
