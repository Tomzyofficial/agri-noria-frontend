"use client";

import { useEffect, useState } from "react";
import { Shield, Building2, Key, Save, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";

export default function InsuranceSettingsPage() {
  const [activeTab, setActiveTab] = useState("underwriting");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [underwriting, setUnderwriting] = useState({
    baseRate: "1.8",
    maxCoverage: "500000000",
    coverFlood: true,
    coverDrought: true,
    coverPestilence: true,
    coverTransitLoss: true,
    coverFireTheft: true,
  });

  const [firmProfile, setFirmProfile] = useState({
    companyName: "",
    licenseNo: "",
    headquarters: "",
    leadUnderwriter: "",
    claimsSlaDays: "3",
  });

  const [integrations, setIntegrations] = useState({
    weatherApiKey: "",
    satelliteWebhook: "",
    telemetrySource: "Copernicus Sentinel-2 & Storage IoT Sensors",
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/proxy/vendor/commodity-operations/insurance/settings", {
          cache: "no-store",
        });
        const data = await res.json();
        if (res.ok && data.success && data.data) {
          if (data.data.underwriting) setUnderwriting(data.data.underwriting);
          if (data.data.firmProfile) setFirmProfile(data.data.firmProfile);
          if (data.data.integrations) setIntegrations(data.data.integrations);
        }
      } catch (err) {
        console.error("Failed to fetch insurance settings:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/proxy/vendor/commodity-operations/insurance/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ underwriting, firmProfile, integrations }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Insurance underwriting settings saved!");
      } else {
        toast.error(data.error || "Failed to save settings");
      }
    } catch {
      toast.error("Network error saving settings");
    } finally {
      setSaving(false);
    }
  };

  const navItems = [
    { id: "underwriting", label: "Underwriting & Perils", icon: <Shield className="w-4 h-4" /> },
    { id: "profile", label: "Firm Accreditation", icon: <Building2 className="w-4 h-4" /> },
    { id: "integrations", label: "Risk Oracles & API", icon: <Key className="w-4 h-4" /> },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[360px]">
        <RefreshCw className="w-7 h-7 animate-spin text-teal-500" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Insurance Settings
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm font-medium">
          Configure e-NWR underwriting parameters, NAICOM firm credentials, and risk oracles.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer ${
                activeTab === item.id
                  ? "bg-teal-600 text-white shadow-md shadow-teal-600/20"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>

        <div className="md:col-span-8">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            {activeTab === "underwriting" && (
              <form onSubmit={handleSave} className="space-y-5">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Underwriting Rules &amp; Perils
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Default premium rates and peril coverage defaults for e-NWR commodity quotes.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-black uppercase text-slate-500 mb-1">
                      Base Premium Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={underwriting.baseRate || ""}
                      onChange={(e) => setUnderwriting({ ...underwriting, baseRate: e.target.value })}
                      className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-black uppercase text-slate-500 mb-1">
                      Max Coverage per e-NWR (₦)
                    </label>
                    <input
                      type="text"
                      value={underwriting.maxCoverage || ""}
                      onChange={(e) => setUnderwriting({ ...underwriting, maxCoverage: e.target.value })}
                      className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-black uppercase text-slate-500 mb-3">
                    Covered Perils &amp; Risks
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[
                      { key: "coverFireTheft", label: "Fire, Explosion & Theft" },
                      { key: "coverFlood", label: "Flood & Water Ingress" },
                      { key: "coverDrought", label: "Moisture & Spoilage Loss" },
                      { key: "coverPestilence", label: "Pest & Infestation" },
                      { key: "coverTransitLoss", label: "Haulage & Transit Cover" },
                    ].map((p) => (
                      <label
                        key={p.key}
                        className="flex items-center gap-2.5 p-3 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(underwriting[p.key])}
                          onChange={(e) =>
                            setUnderwriting({ ...underwriting, [p.key]: e.target.checked })
                          }
                          className="w-4 h-4 accent-teal-600 rounded"
                        />
                        <span className="font-bold text-slate-700 dark:text-slate-200">{p.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Saving..." : "Save Underwriting Rules"}</span>
                  </button>
                </div>
              </form>
            )}

            {activeTab === "profile" && (
              <form onSubmit={handleSave} className="space-y-4 text-xs">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Firm Profile &amp; NAICOM Accreditation
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Official underwriting firm credentials displayed on issued e-NWR policy certificates.
                  </p>
                </div>

                <div>
                  <label className="block font-black uppercase text-slate-500 mb-1">
                    Underwriting Firm Name
                  </label>
                  <input
                    type="text"
                    value={firmProfile.companyName || ""}
                    onChange={(e) => setFirmProfile({ ...firmProfile, companyName: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-black uppercase text-slate-500 mb-1">
                      NAICOM Regulatory License
                    </label>
                    <input
                      type="text"
                      value={firmProfile.licenseNo || ""}
                      onChange={(e) => setFirmProfile({ ...firmProfile, licenseNo: e.target.value })}
                      className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-black uppercase text-slate-500 mb-1">
                      Claims Settlement SLA (Days)
                    </label>
                    <input
                      type="number"
                      value={firmProfile.claimsSlaDays || "3"}
                      onChange={(e) => setFirmProfile({ ...firmProfile, claimsSlaDays: e.target.value })}
                      className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-black uppercase text-slate-500 mb-1">
                    Principal Underwriting Lead
                  </label>
                  <input
                    type="text"
                    value={firmProfile.leadUnderwriter || ""}
                    onChange={(e) => setFirmProfile({ ...firmProfile, leadUnderwriter: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Saving..." : "Save Firm Profile"}</span>
                  </button>
                </div>
              </form>
            )}

            {activeTab === "integrations" && (
              <form onSubmit={handleSave} className="space-y-4 text-xs">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Risk Oracles &amp; Storage Telemetry Feeds
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Connect weather index keys and satellite/storage webhook feeds.
                  </p>
                </div>

                <div>
                  <label className="block font-black uppercase text-slate-500 mb-1">
                    Actuarial Weather Telemetry Key
                  </label>
                  <input
                    type="password"
                    value={integrations.weatherApiKey || ""}
                    onChange={(e) => setIntegrations({ ...integrations, weatherApiKey: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-mono text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-black uppercase text-slate-500 mb-1">
                    Satellite &amp; Storage Telemetry Webhook
                  </label>
                  <input
                    type="url"
                    value={integrations.satelliteWebhook || ""}
                    onChange={(e) => setIntegrations({ ...integrations, satelliteWebhook: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-black uppercase text-slate-500 mb-1">
                    Primary Environmental Oracle
                  </label>
                  <input
                    type="text"
                    value={integrations.telemetrySource || ""}
                    onChange={(e) => setIntegrations({ ...integrations, telemetrySource: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Saving..." : "Save API Integrations"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
